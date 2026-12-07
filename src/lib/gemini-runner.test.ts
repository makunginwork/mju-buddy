import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const generateContentMock = vi.fn();

vi.mock("@/lib/gemini", () => ({
  GEMINI_MODEL: "gemini-3.5-flash",
  GEMINI_LITE_MODEL: "gemini-3.5-flash-lite",
  getGeminiClient: () => ({
    models: {
      generateContent: generateContentMock,
    },
  }),
}));

import {
  DEFAULT_GEMINI_TIMEOUT_MS,
  GeminiTimeoutError,
  generateContentWithFallback,
} from "./gemini-runner";

describe("generateContentWithFallback (Model Routing & Timeouts)", () => {
  beforeEach(() => {
    generateContentMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("exposes a 12_000ms default per-attempt timeout", () => {
    expect(DEFAULT_GEMINI_TIMEOUT_MS).toBe(12_000);
  });

  it("routes chat tasks to gemini-3.5-flash-lite first and falls back on 503/404", async () => {
    generateContentMock
      .mockRejectedValueOnce({ status: 404, message: "not found" })
      .mockResolvedValueOnce({ text: '{"reply":"ok"}' });

    const res = await generateContentWithFallback({ contents: "hello" }, "chat");
    expect(res.text).toBe('{"reply":"ok"}');
    expect(generateContentMock).toHaveBeenCalledTimes(2);
    expect(generateContentMock.mock.calls[0][0].model).toBe(
      "gemini-3.5-flash-lite"
    );
    expect(generateContentMock.mock.calls[0][0].config).not.toHaveProperty(
      "thinkingConfig"
    );
    expect(generateContentMock.mock.calls[1][0].model).toBe("gemini-3.5-flash");
    expect(generateContentMock.mock.calls[1][0].config).toMatchObject({
      thinkingConfig: { thinkingBudget: 0 },
    });
  });

  it("routes vision tasks to gemini-3.5-flash-lite first and falls back to gemini-3.5-flash on 429", async () => {
    generateContentMock
      .mockRejectedValueOnce({ status: 429, message: "quota exceeded" })
      .mockResolvedValueOnce({ text: '{"whatToDo":"ok"}' });

    const res = await generateContentWithFallback(
      { contents: "vision" },
      "vision"
    );
    expect(res.text).toBe('{"whatToDo":"ok"}');
    expect(generateContentMock).toHaveBeenCalledTimes(2);
    expect(generateContentMock.mock.calls[0][0].model).toBe(
      "gemini-3.5-flash-lite"
    );
    expect(generateContentMock.mock.calls[0][0].config).not.toHaveProperty(
      "thinkingConfig"
    );
    expect(generateContentMock.mock.calls[1][0].model).toBe("gemini-3.5-flash");
  });

  it("fails over quickly when the first attempt stalls past the per-attempt timeout", async () => {
    vi.useFakeTimers();

    generateContentMock
      .mockImplementationOnce(
        () =>
          new Promise(() => {
            // Never resolves to simulate stalled Gemini endpoint
          })
      )
      .mockResolvedValueOnce({ text: '{"whatToDo":"recovered"}' });

    const promise = generateContentWithFallback(
      { contents: "stalled-vision" },
      "vision"
    );

    await vi.advanceTimersByTimeAsync(12_000);

    const res = await promise;
    expect(res.text).toBe('{"whatToDo":"recovered"}');
    expect(generateContentMock).toHaveBeenCalledTimes(2);
    expect(generateContentMock.mock.calls[0][0].model).toBe(
      "gemini-3.5-flash-lite"
    );
    expect(
      generateContentMock.mock.calls[0][0].config?.abortSignal?.aborted
    ).toBe(true);
    expect(generateContentMock.mock.calls[1][0].model).toBe("gemini-3.5-flash");
  });

  it("throws GeminiTimeoutError when all fallback attempts stall", async () => {
    vi.useFakeTimers();

    generateContentMock.mockImplementation(() => new Promise(() => {}));

    const promise = generateContentWithFallback(
      { contents: "stalled-both" },
      "vision",
      { timeoutMs: 5_000 }
    );
    const assertion = expect(promise).rejects.toBeInstanceOf(GeminiTimeoutError);

    await vi.advanceTimersByTimeAsync(10_000);
    await assertion;
    expect(generateContentMock).toHaveBeenCalledTimes(2);
  });

  it("does not retry when caller abortSignal is aborted", async () => {
    const controller = new AbortController();
    generateContentMock.mockImplementationOnce(() => {
      controller.abort();
      return Promise.reject(new DOMException("Aborted", "AbortError"));
    });

    await expect(
      generateContentWithFallback(
        {
          contents: "hello",
          config: { abortSignal: controller.signal },
        },
        "vision"
      )
    ).rejects.toThrow();
    expect(generateContentMock).toHaveBeenCalledTimes(1);
  });

  it("does not retry on 400 bad request errors", async () => {
    generateContentMock.mockRejectedValueOnce({
      status: 400,
      message: "bad request",
    });

    await expect(
      generateContentWithFallback({ contents: "hello" }, "chat")
    ).rejects.toMatchObject({ status: 400 });
    expect(generateContentMock).toHaveBeenCalledTimes(1);
  });
});
