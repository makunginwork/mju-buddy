import { NextResponse } from "next/server";
import { Type } from "@google/genai";
import {
  aiRateLimiter,
  chatResponseCache,
  getClientIp,
} from "@/lib/cache-ratelimit";
import {
  getLocationsWithOverrides,
  getVerifiedDocs,
  logQuery,
} from "@/lib/firestore-store";
import { GeminiConfigError } from "@/lib/gemini";
import { generateContentWithFallback } from "@/lib/gemini-runner";
import { buildLiveEnvironmentContext } from "@/lib/open-data";
import {
  buildChatSystemPrompt,
  getFallbackNoDataMessage,
  isFallbackNoDataReply,
} from "@/lib/prompts";
import { retrieveContext } from "@/lib/rag";
import { resolveWorkspaceId } from "@/lib/workspaces";
import type {
  AppLanguage,
  ChatApiRequest,
  ChatHistoryItem,
  ScopeZone,
  UserRole,
  WorkspaceId,
} from "@/types";

const VALID_ROLES = new Set<UserRole>(["student", "staff", "visitor"]);
const VALID_LANGS = new Set<AppLanguage>(["th", "en", "zh"]);
const VALID_SCOPES = new Set<ScopeZone>(["all", "campus", "external"]);
const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_ITEMS = 10;

interface GeminiChatPayload {
  reply: string;
  usedSourceIds?: string[];
  suggestedLocationId?: string | null;
}

function isValidRole(value: unknown): value is UserRole {
  return typeof value === "string" && VALID_ROLES.has(value as UserRole);
}

function sanitizeHistory(history: unknown): ChatHistoryItem[] {
  if (!Array.isArray(history)) return [];
  return history
    .filter(
      (item): item is ChatHistoryItem =>
        Boolean(item) &&
        typeof item === "object" &&
        ((item as ChatHistoryItem).sender === "user" ||
          (item as ChatHistoryItem).sender === "ai") &&
        typeof (item as ChatHistoryItem).text === "string" &&
        (item as ChatHistoryItem).text.trim().length > 0
    )
    .slice(-MAX_HISTORY_ITEMS)
    .map((item) => ({
      sender: item.sender,
      text: item.text.trim().slice(0, MAX_MESSAGE_LENGTH),
    }));
}

function formatBangkokNow(): string {
  try {
    return new Intl.DateTimeFormat("th-TH", {
      timeZone: "Asia/Bangkok",
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString();
  }
}

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const limit = aiRateLimiter.check(`chat:${clientIp}`);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `มีคำขอใช้งานจำนวนมาก กรุณารออีก ${limit.retryAfterSeconds} วินาทีแล้วลองใหม่อีกครั้ง`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  let body: Partial<ChatApiRequest>;
  try {
    body = (await request.json()) as Partial<ChatApiRequest>;
  } catch {
    return NextResponse.json(
      { error: "รูปแบบข้อมูล JSON ไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const message =
    typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return NextResponse.json(
      { error: "กรุณาระบุข้อความคำถาม" },
      { status: 400 }
    );
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      { error: "ข้อความยาวเกินกำหนด (สูงสุด 2,000 ตัวอักษร)" },
      { status: 400 }
    );
  }

  if (!isValidRole(body.role)) {
    return NextResponse.json(
      { error: "บทบาทผู้ใช้งานไม่ถูกต้อง (ต้องเป็น student, staff หรือ visitor)" },
      { status: 400 }
    );
  }

  const role = body.role;
  const lang: AppLanguage =
    typeof body.lang === "string" && VALID_LANGS.has(body.lang as AppLanguage)
      ? (body.lang as AppLanguage)
      : "th";
  const scope: ScopeZone =
    typeof body.scope === "string" && VALID_SCOPES.has(body.scope as ScopeZone)
      ? (body.scope as ScopeZone)
      : "all";
  const workspaceId: WorkspaceId = resolveWorkspaceId(
    body.workspaceId,
    "mju_campus"
  );
  const history = sanitizeHistory(body.history);
  const fallbackMessage = getFallbackNoDataMessage(lang, workspaceId);

  const [verifiedDocs, locationsData, liveEnvNote] = await Promise.all([
    getVerifiedDocs(new Date(), workspaceId),
    getLocationsWithOverrides(workspaceId),
    buildLiveEnvironmentContext(workspaceId).catch(() => ""),
  ]);

  const cacheKey = `${workspaceId}::${role}::${lang}::${scope}::${message.toLowerCase()}::${verifiedDocs.length}`;
  if (history.length === 0) {
    const cached = chatResponseCache.get(cacheKey);
    if (cached) {
      await logQuery({
        query: message,
        role,
        answered: !isFallbackNoDataReply(cached.reply),
        cached: true,
      });
      return NextResponse.json({ ...cached, cached: true });
    }
  }

  const retrieved = retrieveContext(message, role, {
    docsOverride: verifiedDocs,
    buildingsOverride: locationsData.buildings,
    scope,
    workspaceId,
  });

  const systemInstruction = buildChatSystemPrompt(
    role,
    retrieved.contextText,
    formatBangkokNow(),
    lang,
    scope,
    workspaceId,
    liveEnvNote
  );

  try {
    const contents = [
      ...history.map((item) => ({
        role: item.sender === "user" ? ("user" as const) : ("model" as const),
        parts: [{ text: item.text }],
      })),
      {
        role: "user" as const,
        parts: [{ text: message }],
      },
    ];

    const response = await generateContentWithFallback(
      {
        contents,
        config: {
          systemInstruction,
          temperature: 0.3,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: "คำตอบภาษากลางสำหรับผู้ใช้ตาม CONTEXT เท่านั้น",
              },
              usedSourceIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  "รหัส doc-xxx หรือ loc-xxx จาก CONTEXT ที่ถูกนำมาใช้ตอบจริง",
              },
              suggestedLocationId: {
                type: Type.STRING,
                nullable: true,
                description:
                  "รหัส loc-xxx ของอาคารที่เกี่ยวข้องที่สุด 1 แห่ง หรือ null หากไม่เกี่ยวข้อง",
              },
            },
            required: ["reply", "usedSourceIds"],
          },
        },
      },
      "chat"
    );

    const rawText = response.text ?? "{}";
    let parsed: GeminiChatPayload;
    try {
      parsed = JSON.parse(rawText) as GeminiChatPayload;
    } catch {
      parsed = { reply: rawText || fallbackMessage, usedSourceIds: [] };
    }

    const reply =
      typeof parsed.reply === "string" && parsed.reply.trim()
        ? parsed.reply.trim()
        : fallbackMessage;

    const sourceLabels = new Set<string>();
    const rawIds = Array.isArray(parsed.usedSourceIds)
      ? parsed.usedSourceIds
      : [];

    const locSourceBadge =
      lang === "en"
        ? "Verified Location Directory"
        : lang === "zh"
          ? "核实地点数据库"
          : "ฐานข้อมูลอาคาร ม.แม่โจ้";

    for (const id of rawIds) {
      const doc = retrieved.validDocMap.get(id);
      if (doc) {
        sourceLabels.add(doc.source);
        continue;
      }
      if (retrieved.validLocMap.has(id)) {
        sourceLabels.add(locSourceBadge);
      }
    }

    if (
      sourceLabels.size === 0 &&
      retrieved.knowledge.length > 0 &&
      !isFallbackNoDataReply(reply)
    ) {
      sourceLabels.add(retrieved.knowledge[0].source);
    }

    const validBuildingIds = new Set(locationsData.buildings.map((b) => b.id));
    let suggestedLocationId: string | null = null;
    if (
      typeof parsed.suggestedLocationId === "string" &&
      (retrieved.validLocMap.has(parsed.suggestedLocationId) ||
        validBuildingIds.has(parsed.suggestedLocationId))
    ) {
      suggestedLocationId = parsed.suggestedLocationId;
    } else if (
      retrieved.locations.length > 0 &&
      !isFallbackNoDataReply(reply)
    ) {
      suggestedLocationId = retrieved.locations[0].id;
    }

    const resultPayload = {
      reply,
      sources: Array.from(sourceLabels),
      suggestedLocationId,
    };

    const isAnswered =
      !isFallbackNoDataReply(reply) &&
      !reply.includes("เฉพาะเรื่องที่เกี่ยวข้องกับมหาวิทยาลัยแม่โจ้");

    if (history.length === 0 && isAnswered) {
      chatResponseCache.set(cacheKey, resultPayload);
    }

    await logQuery({
      query: message,
      role,
      answered: isAnswered,
      cached: false,
    });

    return NextResponse.json({ ...resultPayload, cached: false });
  } catch (error) {
    if (error instanceof GeminiConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[/api/chat] Gemini request failed:", error);
    return NextResponse.json(
      { error: "ระบบ AI ขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้ง" },
      { status: 500 }
    );
  }
}
