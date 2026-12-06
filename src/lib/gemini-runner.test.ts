import { beforeEach, describe, expect, it, vi } from "vitest";

const generateContentMock = vi.fn();

vi.mock("@/lib/gemini", () => ({
  GEMINI_MODEL: "gemini-3.5-flash",
  GEMINI_FALLBACK_MODEL: "gemini-3.5-flash-lite",
  getGeminiClient: () => ({
    models: {
      generateContent: generateContentMock,
    },
  }),
}));

import { generateContentWithFallback } from "./gemini-runner";

describe("generateContentWithFallback", () => {
  beforeEach(() => {
    generateContentMock.mockReset();
  });

  it("falls back to gemini-3.5-flash-lite when primary model returns 503 or 404", async () => {
    generateContentMock
      .mockRejectedValueOnce({ status: 404, message: "not found" })
      .mockResolvedValueOnce({ text: '{"reply":"ok"}' });

    const res = await generateContentWithFallback({ contents: "hello" });
    expect(res.text).toBe('{"reply":"ok"}');
    expect(generateContentMock).toHaveBeenCalledTimes(2);
    expect(generateContentMock.mock.calls[0][0].model).toBe("gemini-3.5-flash");
    expect(generateContentMock.mock.calls[0][0].config).toMatchObject({
      thinkingConfig: { thinkingBudget: 0 },
    });
    expect(generateContentMock.mock.calls[1][0].model).toBe(
      "gemini-3.5-flash-lite"
    );
  });

  it("does not retry on 400 bad request errors", async () => {
    generateContentMock.mockRejectedValueOnce({
      status: 400,
      message: "bad request",
    });

    await expect(
      generateContentWithFallback({ contents: "hello" })
    ).rejects.toMatchObject({ status: 400 });
    expect(generateContentMock).toHaveBeenCalledTimes(1);
  });
});
