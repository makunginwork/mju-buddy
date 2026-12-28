import { NextResponse } from "next/server";
import { Type } from "@google/genai";
import { aiRateLimiter, getClientIp } from "@/lib/cache-ratelimit";
import { getLocationsWithOverrides } from "@/lib/firestore-store";
import { GeminiConfigError } from "@/lib/gemini";
import {
  GeminiTimeoutError,
  generateContentWithFallback,
} from "@/lib/gemini-runner";
import { parseAndValidateImageBase64 } from "@/lib/image-upload";
import {
  buildSnapSystemPrompt,
  getSnapNotSpecifiedLabel,
} from "@/lib/prompts";
import type { AppLanguage, SnapApiRequest, UserRole } from "@/types";

export const maxDuration = 30;

const VALID_ROLES = new Set<UserRole>(["student", "staff", "visitor"]);
const VALID_LANGS = new Set<AppLanguage>(["th", "en", "zh"]);

interface GeminiSnapPayload {
  whatToDo?: string;
  whereToSubmit?: string;
  deadline?: string;
  deadlineIso?: string | null;
  checklist?: string[];
  rawExplanation?: string;
  googleMapsQuery?: string;
}

function isValidRole(value: unknown): value is UserRole {
  return typeof value === "string" && VALID_ROLES.has(value as UserRole);
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  const clientIp = getClientIp(request);
  const limit = aiRateLimiter.check(`snap:${clientIp}`);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `มีคำขอสแกนภาพจำนวนมาก กรุณารออีก ${limit.retryAfterSeconds} วินาที`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  let body: Partial<SnapApiRequest>;
  try {
    body = (await request.json()) as Partial<SnapApiRequest>;
  } catch {
    return NextResponse.json(
      { error: "รูปแบบข้อมูล JSON ไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const parsedImg = parseAndValidateImageBase64(body.imageBase64, body.mimeType);
  if (!parsedImg.ok) {
    return NextResponse.json(
      { error: parsedImg.error },
      { status: parsedImg.status }
    );
  }

  const role: UserRole = isValidRole(body.role) ? body.role : "student";
  const lang: AppLanguage =
    typeof body.lang === "string" && VALID_LANGS.has(body.lang as AppLanguage)
      ? (body.lang as AppLanguage)
      : "th";
  const notSpecified = getSnapNotSpecifiedLabel(lang);
  const promptInstruction =
    lang === "en"
      ? "Read and extract key actions, location, deadline, and checklist from this image into clear English."
      : lang === "zh"
        ? "请识别图片中的公告、表单或路牌内容，并使用简体中文总结需要办理的事项、地点、截止日期与准备清单。"
        : "กรุณาอ่านและสรุปสาระสำคัญจากเอกสารหรือป้ายประกาศในภาพนี้เป็นภาษากลางที่เข้าใจง่าย พร้อมรายการสิ่งที่ต้องเตรียม";

  try {
    const systemInstruction = buildSnapSystemPrompt(role, lang);
    const [response, locationsData] = await Promise.all([
      generateContentWithFallback(
        {
          contents: [
            {
              text: promptInstruction,
            },
            {
              inlineData: {
                mimeType: parsedImg.mimeType,
                data: parsedImg.base64Data,
              },
            },
          ],
          config: {
            systemInstruction,
            temperature: 0.2,
            abortSignal: request.signal,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                whatToDo: { type: Type.STRING },
                whereToSubmit: { type: Type.STRING },
                deadline: { type: Type.STRING },
                deadlineIso: { type: Type.STRING, nullable: true },
                checklist: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                rawExplanation: { type: Type.STRING },
                googleMapsQuery: { type: Type.STRING },
              },
              required: [
                "whatToDo",
                "whereToSubmit",
                "deadline",
                "rawExplanation",
                "googleMapsQuery",
              ],
            },
          },
        },
        "vision",
        { timeoutMs: 22_000 }
      ),
      getLocationsWithOverrides(),
    ]);

    const parsed = JSON.parse(response.text ?? "{}") as GeminiSnapPayload;
    const whereToSubmit =
      parsed.whereToSubmit?.trim() || notSpecified;
    const googleMapsQuery =
      parsed.googleMapsQuery?.trim() || "มหาวิทยาลัยแม่โจ้ เชียงใหม่";

    const searchTarget = `${whereToSubmit} ${googleMapsQuery}`.toLowerCase();
    const matchedLoc = locationsData.buildings.find(
      (b) =>
        searchTarget.includes(b.name.toLowerCase()) ||
        b.aliases.some((alias) => searchTarget.includes(alias.toLowerCase()))
    );

    const isoMatch =
      typeof parsed.deadlineIso === "string"
        ? /^\d{4}-\d{2}-\d{2}/.exec(parsed.deadlineIso.trim())
        : null;
    const deadlineIso = isoMatch ? isoMatch[0] : null;

    const checklist = Array.isArray(parsed.checklist)
      ? parsed.checklist
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 6)
      : [];

    const fallbackWhatToDo =
      lang === "en"
        ? "Could not clearly read action instructions from this image."
        : lang === "zh"
          ? "未能从图片中识别出明确的操作说明。"
          : "ไม่พบข้อความคำแนะนำที่ชัดเจนในภาพ";
    const fallbackExplanation =
      lang === "en"
        ? "Summary extracted. Review the key actions and details above."
        : lang === "zh"
          ? "已完成图片要点提取，请查看上方事项说明。"
          : "สรุปจากเอกสารเรียบร้อยแล้ว สามารถดูรายละเอียดตาม 3 หัวข้อด้านบนได้เลยครับ";

    return NextResponse.json({
      summary: {
        whatToDo: parsed.whatToDo?.trim() || fallbackWhatToDo,
        whereToSubmit,
        deadline: parsed.deadline?.trim() || notSpecified,
      },
      rawExplanation: parsed.rawExplanation?.trim() || fallbackExplanation,
      googleMapsQuery,
      deadlineIso,
      checklist,
      matchedLocationId: matchedLoc?.id ?? null,
      latencyMs: Math.max(0, Date.now() - startedAt),
    });
  } catch (error) {
    if (error instanceof GeminiConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof GeminiTimeoutError) {
      const timeoutError =
        lang === "en"
          ? "Image analysis timed out. Please try again."
          : lang === "zh"
            ? "图片分析超时，请重试。"
            : "การวิเคราะห์ภาพใช้เวลานานเกินกำหนด กรุณาลองใหม่อีกครั้ง";
      return NextResponse.json({ error: timeoutError }, { status: 504 });
    }
    console.error("[/api/snap] Gemini Vision request failed:", error);
    return NextResponse.json(
      { error: "ไม่สามารถวิเคราะห์ภาพได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง" },
      { status: 500 }
    );
  }
}
