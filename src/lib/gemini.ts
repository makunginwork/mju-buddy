import "server-only";
import { GoogleGenAI } from "@google/genai";

export const GEMINI_MODEL =
  process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash";

export const GEMINI_FALLBACK_MODEL = "gemini-3.5-flash-lite";

export class GeminiConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiConfigError";
  }
}

/**
 * Creates a server-only GoogleGenAI client using GEMINI_API_KEY from server env.
 */
export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    throw new GeminiConfigError(
      "ระบบยังไม่ได้ตั้งค่า GEMINI_API_KEY กรุณาเพิ่มคีย์ในไฟล์ .env.local หรือ Environment Variables"
    );
  }

  return new GoogleGenAI({ apiKey });
}
