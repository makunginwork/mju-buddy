import type { GoogleGenAI } from "@google/genai";
import {
  GEMINI_FALLBACK_MODEL,
  GEMINI_MODEL,
  getGeminiClient,
} from "@/lib/gemini";

type GenerateContentParams = Omit<
  Parameters<GoogleGenAI["models"]["generateContent"]>[0],
  "model"
>;

function isRetryableModelError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const status = (error as { status?: number }).status;
  return status === 404 || status === 429 || status === 503;
}

/**
 * Calls Gemini generateContent with automatic fallback to GEMINI_FALLBACK_MODEL
 * when the primary model is unavailable (404), rate-limited (429), or overloaded (503).
 */
export async function generateContentWithFallback(
  params: GenerateContentParams
) {
  const ai = getGeminiClient();
  const candidates = Array.from(
    new Set([GEMINI_MODEL, GEMINI_FALLBACK_MODEL])
  );

  let lastError: unknown;
  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    try {
      return await ai.models.generateContent({
        ...params,
        model,
        config: {
          thinkingConfig: { thinkingBudget: 0 },
          ...params.config,
        },
      });
    } catch (error) {
      lastError = error;
      const hasMore = i < candidates.length - 1;
      if (hasMore && isRetryableModelError(error)) {
        continue;
      }
      throw error;
    }
  }

  throw lastError;
}
