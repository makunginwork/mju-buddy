import type { GoogleGenAI } from "@google/genai";
import {
  GEMINI_LITE_MODEL,
  GEMINI_MODEL,
  getGeminiClient,
} from "@/lib/gemini";

type GenerateContentParams = Omit<
  Parameters<GoogleGenAI["models"]["generateContent"]>[0],
  "model"
>;

export type ModelRouteTask = "chat" | "vision";

function isRetryableModelError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const status = (error as { status?: number }).status;
  return status === 404 || status === 429 || status === 503;
}

/**
 * Calls Gemini generateContent with task-based Model Routing:
 * - "chat": prefers fast/low-cost gemini-3.5-flash-lite, falls back to gemini-3.5-flash
 * - "vision": prefers gemini-3.5-flash for complex OCR/document ingestion, falls back to lite
 */
export async function generateContentWithFallback(
  params: GenerateContentParams,
  task: ModelRouteTask = "vision"
) {
  const ai = getGeminiClient();
  const ordered =
    task === "chat"
      ? [GEMINI_LITE_MODEL, GEMINI_MODEL]
      : [GEMINI_MODEL, GEMINI_LITE_MODEL];

  const candidates = Array.from(new Set(ordered.filter(Boolean)));

  let lastError: unknown;
  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    const isLite = model.includes("lite");
    const requestConfig = isLite
      ? { ...params.config }
      : { thinkingConfig: { thinkingBudget: 0 }, ...params.config };

    try {
      return await ai.models.generateContent({
        ...params,
        model,
        config: requestConfig,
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
