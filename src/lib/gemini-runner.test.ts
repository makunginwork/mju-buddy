import { beforeEach, describe, expect, it, vi } from "vitest";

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

import { generateContentWithFallback } from "./gemini-runner";

describe("generateContentWithFallback (Model Routing)", () => {
  beforeEach(() => {
    generateContentMock.mockReset();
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

  it("routes vision tasks to gemini-3.5-flash first", async () => {
    generateContentMock.mockResolvedValueOnce({ text: '{"whatToDo":"ok"}' });

    const res = await generateContentWithFallback(
      { contents: "vision" },
      "vision"
    );
    expect(res.text).toBe('{"whatToDo":"ok"}');
    expect(generateContentMock.mock.calls[0][0].model).toBe("gemini-3.5-flash");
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
