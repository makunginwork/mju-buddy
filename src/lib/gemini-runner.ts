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

export const DEFAULT_GEMINI_TIMEOUT_MS = 12_000;

const MODEL_ROUTES: Record<ModelRouteTask, readonly string[]> = {
  chat: [GEMINI_LITE_MODEL, GEMINI_MODEL],
  vision: [GEMINI_LITE_MODEL, GEMINI_MODEL],
};

export class GeminiTimeoutError extends Error {
  readonly status = 504;
  readonly model: string;
  readonly timeoutMs: number;

  constructor(model: string, timeoutMs: number) {
    super(`Gemini request to ${model} timed out after ${timeoutMs}ms`);
    this.name = "GeminiTimeoutError";
    this.model = model;
    this.timeoutMs = timeoutMs;
  }
}

export interface GenerateWithFallbackOptions {
  timeoutMs?: number;
}

function isRetryableModelError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  if (
    error instanceof GeminiTimeoutError ||
    (error as { name?: string }).name === "GeminiTimeoutError"
  ) {
    return true;
  }
  const status = (error as { status?: number }).status;
  return (
    status === 404 ||
    status === 408 ||
    status === 429 ||
    status === 503 ||
    status === 504
  );
}

async function generateAttemptWithTimeout(
  ai: ReturnType<typeof getGeminiClient>,
  params: GenerateContentParams,
  model: string,
  requestConfig: NonNullable<GenerateContentParams["config"]>,
  timeoutMs: number
) {
  const callerSignal = params.config?.abortSignal;
  if (callerSignal?.aborted) {
    throw callerSignal.reason ?? new DOMException("Aborted", "AbortError");
  }

  const controller = new AbortController();
  const onCallerAbort = () => {
    controller.abort(callerSignal?.reason);
  };
  callerSignal?.addEventListener("abort", onCallerAbort, { once: true });

  const configWithSignal: NonNullable<GenerateContentParams["config"]> = {
    ...requestConfig,
    abortSignal: controller.signal,
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  const requestPromise = ai.models.generateContent({
    ...params,
    model,
    config: configWithSignal,
  });
  // Attach no-op catch so a late rejection after timeout does not trigger unhandledRejection
  requestPromise.catch(() => {});

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new GeminiTimeoutError(model, timeoutMs));
      controller.abort();
    }, timeoutMs);
  });

  try {
    return await Promise.race([requestPromise, timeoutPromise]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
    callerSignal?.removeEventListener("abort", onCallerAbort);
  }
}

/**
 * Calls Gemini generateContent with task-based Model Routing and per-attempt timeout:
 * - "chat" & "vision": prefer gemini-3.5-flash-lite (high RPD quota, avoids 20 RPD hangs),
 *   failing over within 12_000ms per attempt to gemini-3.5-flash.
 */
export async function generateContentWithFallback(
  params: GenerateContentParams,
  task: ModelRouteTask = "vision",
  options?: GenerateWithFallbackOptions
) {
  const ai = getGeminiClient();
  const ordered = MODEL_ROUTES[task] ?? [GEMINI_LITE_MODEL, GEMINI_MODEL];

  const candidates = Array.from(new Set(ordered.filter(Boolean)));
  const timeoutMs =
    typeof options?.timeoutMs === "number" && options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_GEMINI_TIMEOUT_MS;

  let lastError: unknown;
  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    const isLite = model.includes("lite");
    const requestConfig = isLite
      ? { ...params.config }
      : { thinkingConfig: { thinkingBudget: 0 }, ...params.config };

    try {
      return await generateAttemptWithTimeout(
        ai,
        params,
        model,
        requestConfig,
        timeoutMs
      );
    } catch (error) {
      lastError = error;
      if (params.config?.abortSignal?.aborted) {
        throw error;
      }
      const hasMore = i < candidates.length - 1;
      if (hasMore && isRetryableModelError(error)) {
        continue;
      }
      throw error;
    }
  }

  throw lastError;
}
