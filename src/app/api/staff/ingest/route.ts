import { NextResponse } from "next/server";
import { Type } from "@google/genai";
import { aiRateLimiter, getClientIp } from "@/lib/cache-ratelimit";
import { GeminiConfigError } from "@/lib/gemini";
import {
  GeminiTimeoutError,
  generateContentWithFallback,
} from "@/lib/gemini-runner";
import { parseAndValidateImageBase64 } from "@/lib/image-upload";
import { buildStaffIngestSystemPrompt } from "@/lib/prompts";
import type {
  KnowledgeCategory,
  StaffIngestDraft,
  StaffIngestRequest,
  UserRole,
} from "@/types";

export const maxDuration = 30;

const DEFAULT_SOURCE_URL = "https://www.mju.ac.th";

function normalizeSourceUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== "string") return DEFAULT_SOURCE_URL;
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed) || trimmed.length > 500) {
    return DEFAULT_SOURCE_URL;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? trimmed
      : DEFAULT_SOURCE_URL;
  } catch {
    return DEFAULT_SOURCE_URL;
  }
}

const VALID_CATEGORIES = new Set<KnowledgeCategory>([
  "academic",
  "activity",
  "scholarship",
  "transport",
  "campus",
  "staff",
  "visitor",
  "health",
  "shop",
  "tourism",
]);
const VALID_ROLES = new Set<UserRole>(["student", "staff", "visitor"]);

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const limit = aiRateLimiter.check(`ingest:${clientIp}`);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `มีคำขอจำนวนมาก กรุณารออีก ${limit.retryAfterSeconds} วินาที`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  let body: StaffIngestRequest;
  try {
    body = (await request.json()) as StaffIngestRequest;
  } catch {
    return NextResponse.json(
      { error: "รูปแบบข้อมูล JSON ไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const rawText = typeof body.rawText === "string" ? body.rawText.trim() : "";
  const hasImage =
    typeof body.imageBase64 === "string" && body.imageBase64.trim().length > 0;

  if (!rawText && !hasImage) {
    return NextResponse.json(
      { error: "กรุณาอัปโหลดรูปประกาศหรือวางข้อความประกาศที่ต้องการสกัดข้อมูล" },
      { status: 400 }
    );
  }

  const contents: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (hasImage) {
    const parsedImg = parseAndValidateImageBase64(body.imageBase64, body.mimeType);
    if (!parsedImg.ok) {
      return NextResponse.json(
        { error: parsedImg.error },
        { status: parsedImg.status }
      );
    }
    contents.push({
      text: rawText
        ? `สกัดข้อมูลประกาศจากภาพนี้และข้อความเพิ่มเติม: ${rawText}`
        : "สกัดข้อมูลประกาศจากภาพนี้เป็นโครงสร้างฐานความรู้",
    });
    contents.push({
      inlineData: {
        mimeType: parsedImg.mimeType,
        data: parsedImg.base64Data,
      },
    });
  } else {
    contents.push({
      text: `สกัดข้อมูลประกาศต่อไปนี้เป็นโครงสร้างฐานความรู้:\n\n${rawText.slice(0, 6000)}`,
    });
  }

  try {
    const response = await generateContentWithFallback(
      {
        contents,
        config: {
          systemInstruction: buildStaffIngestSystemPrompt(),
          temperature: 0.2,
          abortSignal: request.signal,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              zone: { type: Type.STRING },
              title: { type: Type.STRING },
              category: { type: Type.STRING },
              roles: { type: Type.ARRAY, items: { type: Type.STRING } },
              content: { type: Type.STRING },
              source: { type: Type.STRING },
              sourceUrl: { type: Type.STRING },
              keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
              expiresAt: { type: Type.STRING, nullable: true },
            },
            required: [
              "title",
              "category",
              "roles",
              "content",
              "source",
              "keywords",
            ],
          },
        },
      },
      "vision"
    );

    const parsed = JSON.parse(response.text ?? "{}") as Partial<StaffIngestDraft>;
    const category = VALID_CATEGORIES.has(parsed.category as KnowledgeCategory)
      ? (parsed.category as KnowledgeCategory)
      : "academic";

    const roles = Array.isArray(parsed.roles)
      ? parsed.roles.filter((r): r is UserRole => VALID_ROLES.has(r as UserRole))
      : [];

    const isoMatch =
      typeof parsed.expiresAt === "string"
        ? /^\d{4}-\d{2}-\d{2}/.exec(parsed.expiresAt.trim())
        : null;

    const draft: StaffIngestDraft = {
      zone: parsed.zone === "external" ? "external" : "campus",
      title: (parsed.title?.trim() || "ประกาศมหาวิทยาลัยแม่โจ้").slice(0, 140),
      category,
      roles: roles.length > 0 ? roles : ["student"],
      content: (parsed.content?.trim() || rawText).slice(0, 2500),
      source: (parsed.source?.trim() || "ประกาศมหาวิทยาลัยแม่โจ้").slice(
        0,
        120
      ),
      sourceUrl: normalizeSourceUrl(parsed.sourceUrl),
      keywords: Array.isArray(parsed.keywords)
        ? parsed.keywords
            .filter((k): k is string => typeof k === "string")
            .map((k) => k.trim().slice(0, 60))
            .filter(Boolean)
            .slice(0, 8)
        : [],
      expiresAt: isoMatch ? isoMatch[0] : null,
    };

    return NextResponse.json({ draft });
  } catch (error) {
    if (error instanceof GeminiConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof GeminiTimeoutError) {
      return NextResponse.json(
        { error: "การสกัดข้อมูลประกาศใช้เวลานานเกินกำหนด กรุณาลองใหม่อีกครั้ง" },
        { status: 504 }
      );
    }
    console.error("[/api/staff/ingest] Failed:", error);
    return NextResponse.json(
      { error: "ไม่สามารถสกัดข้อมูลประกาศได้ในขณะนี้" },
      { status: 500 }
    );
  }
}
