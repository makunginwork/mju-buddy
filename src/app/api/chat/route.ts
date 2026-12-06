import { NextResponse } from "next/server";
import { Type } from "@google/genai";
import { GeminiConfigError } from "@/lib/gemini";
import { generateContentWithFallback } from "@/lib/gemini-runner";
import { buildChatSystemPrompt, FALLBACK_NO_DATA_MESSAGE } from "@/lib/prompts";
import { getBuildingById, retrieveContext } from "@/lib/rag";
import type { ChatApiRequest, ChatHistoryItem, UserRole } from "@/types";

const VALID_ROLES = new Set<UserRole>(["student", "staff", "visitor"]);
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

export async function POST(request: Request) {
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
  const history = sanitizeHistory(body.history);
  const retrieved = retrieveContext(message, role);
  const systemInstruction = buildChatSystemPrompt(role, retrieved.contextText);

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

    const response = await generateContentWithFallback({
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
              description: "คำตอบภาษาไทยสำหรับผู้ใช้ตาม CONTEXT เท่านั้น",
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
    });

    const rawText = response.text ?? "{}";
    let parsed: GeminiChatPayload;
    try {
      parsed = JSON.parse(rawText) as GeminiChatPayload;
    } catch {
      parsed = { reply: rawText || FALLBACK_NO_DATA_MESSAGE, usedSourceIds: [] };
    }

    const reply =
      typeof parsed.reply === "string" && parsed.reply.trim()
        ? parsed.reply.trim()
        : FALLBACK_NO_DATA_MESSAGE;

    // Server-side grounding check: never allow hallucinated sources or building IDs
    const sourceLabels = new Set<string>();
    const rawIds = Array.isArray(parsed.usedSourceIds)
      ? parsed.usedSourceIds
      : [];

    for (const id of rawIds) {
      const doc = retrieved.validDocMap.get(id);
      if (doc) {
        sourceLabels.add(doc.source);
        continue;
      }
      if (retrieved.validLocMap.has(id)) {
        sourceLabels.add("ฐานข้อมูลอาคาร ม.แม่โจ้");
      }
    }

    if (sourceLabels.size === 0 && retrieved.knowledge.length > 0 && reply !== FALLBACK_NO_DATA_MESSAGE) {
      // Only attach retrieved source if reply did not fall back to missing-data notice
      if (!reply.includes("ยังไม่พบข้อมูลนี้ในระบบ")) {
        sourceLabels.add(retrieved.knowledge[0].source);
      }
    }

    let suggestedLocationId: string | null = null;
    if (
      typeof parsed.suggestedLocationId === "string" &&
      (retrieved.validLocMap.has(parsed.suggestedLocationId) ||
        getBuildingById(parsed.suggestedLocationId))
    ) {
      suggestedLocationId = parsed.suggestedLocationId;
    } else if (
      retrieved.locations.length > 0 &&
      !reply.includes("ยังไม่พบข้อมูลนี้ในระบบ")
    ) {
      suggestedLocationId = retrieved.locations[0].id;
    }

    return NextResponse.json({
      reply,
      sources: Array.from(sourceLabels),
      suggestedLocationId,
    });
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
