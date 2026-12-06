import { NextResponse } from "next/server";
import { Type } from "@google/genai";
import { GeminiConfigError } from "@/lib/gemini";
import { generateContentWithFallback } from "@/lib/gemini-runner";
import { buildSnapSystemPrompt } from "@/lib/prompts";
import type { SnapApiRequest, UserRole } from "@/types";

const VALID_ROLES = new Set<UserRole>(["student", "staff", "visitor"]);
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
]);
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

interface GeminiSnapPayload {
  whatToDo?: string;
  whereToSubmit?: string;
  deadline?: string;
  rawExplanation?: string;
  googleMapsQuery?: string;
}

function isValidRole(value: unknown): value is UserRole {
  return typeof value === "string" && VALID_ROLES.has(value as UserRole);
}

function extractBase64Payload(
  rawInput: string,
  declaredMime?: string
): { base64Data: string; mimeType: string } | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const dataUrlMatch = /^data:([^;]+);base64,(.+)$/i.exec(trimmed);
  if (dataUrlMatch) {
    return {
      mimeType: dataUrlMatch[1].toLowerCase(),
      base64Data: dataUrlMatch[2].replace(/\s+/g, ""),
    };
  }

  return {
    mimeType: (declaredMime || "image/jpeg").toLowerCase(),
    base64Data: trimmed.replace(/\s+/g, ""),
  };
}

export async function POST(request: Request) {
  let body: Partial<SnapApiRequest>;
  try {
    body = (await request.json()) as Partial<SnapApiRequest>;
  } catch {
    return NextResponse.json(
      { error: "รูปแบบข้อมูล JSON ไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  if (typeof body.imageBase64 !== "string" || !body.imageBase64.trim()) {
    return NextResponse.json(
      { error: "กรุณาอัปโหลดรูปภาพเอกสารก่อนส่งวิเคราะห์" },
      { status: 400 }
    );
  }

  const role: UserRole = isValidRole(body.role) ? body.role : "student";
  const extracted = extractBase64Payload(body.imageBase64, body.mimeType);

  if (!extracted || !extracted.base64Data) {
    return NextResponse.json(
      { error: "ข้อมูลรูปภาพ Base64 ไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const normalizedMime =
    extracted.mimeType === "image/jpg" ? "image/jpeg" : extracted.mimeType;

  if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
    return NextResponse.json(
      { error: "รองรับเฉพาะไฟล์รูปภาพ JPEG, PNG, WEBP หรือ HEIC เท่านั้น" },
      { status: 400 }
    );
  }

  const byteLength = Buffer.byteLength(extracted.base64Data, "base64");
  if (byteLength === 0) {
    return NextResponse.json(
      { error: "ไฟล์รูปภาพว่างเปล่าหรือไม่ถูกต้อง" },
      { status: 400 }
    );
  }
  if (byteLength > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { error: "ขนาดรูปภาพเกิน 4 MB กรุณาย่อขนาดภาพก่อนส่งอีกครั้ง" },
      { status: 413 }
    );
  }

  try {
    const systemInstruction = buildSnapSystemPrompt(role);

    const response = await generateContentWithFallback({
      contents: [
        {
          text: "กรุณาอ่านและสรุปสาระสำคัญจากเอกสารหรือป้ายประกาศในภาพนี้เป็นภาษาไทยที่เข้าใจง่าย",
        },
        {
          inlineData: {
            mimeType: normalizedMime,
            data: extracted.base64Data,
          },
        },
      ],
      config: {
        systemInstruction,
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            whatToDo: { type: Type.STRING },
            whereToSubmit: { type: Type.STRING },
            deadline: { type: Type.STRING },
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
    });

    const parsed = JSON.parse(response.text ?? "{}") as GeminiSnapPayload;

    return NextResponse.json({
      summary: {
        whatToDo:
          parsed.whatToDo?.trim() || "ไม่พบข้อความคำแนะนำที่ชัดเจนในภาพ",
        whereToSubmit: parsed.whereToSubmit?.trim() || "ไม่ระบุในเอกสาร",
        deadline: parsed.deadline?.trim() || "ไม่ระบุในเอกสาร",
      },
      rawExplanation:
        parsed.rawExplanation?.trim() ||
        "สรุปจากเอกสารเรียบร้อยแล้ว สามารถดูรายละเอียดตาม 3 หัวข้อด้านบนได้เลยครับ",
      googleMapsQuery:
        parsed.googleMapsQuery?.trim() || "มหาวิทยาลัยแม่โจ้ เชียงใหม่",
    });
  } catch (error) {
    if (error instanceof GeminiConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[/api/snap] Gemini Vision request failed:", error);
    return NextResponse.json(
      { error: "ไม่สามารถวิเคราะห์ภาพได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง" },
      { status: 500 }
    );
  }
}
