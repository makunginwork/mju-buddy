import { beforeEach, describe, expect, it, vi } from "vitest";

const generateContentMock = vi.fn();

vi.mock("@/lib/gemini", () => ({
  GEMINI_MODEL: "gemini-3.5-flash",
  GEMINI_FALLBACK_MODEL: "gemini-3.5-flash-lite",
  GeminiConfigError: class GeminiConfigError extends Error {},
  getGeminiClient: () => ({
    models: {
      generateContent: generateContentMock,
    },
  }),
}));

import { POST } from "./route";

describe("POST /api/chat", () => {
  beforeEach(() => {
    generateContentMock.mockReset();
  });

  it("returns 400 when message is empty", async () => {
    const req = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "   ", role: "student" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 when role is invalid", async () => {
    const req = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "สวัสดี", role: "admin" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns verified sources and suggestedLocationId and strips hallucinated IDs", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        reply: "ไปตึกอำนวย ยศสุข ได้ทางประตูหน้าครับ",
        usedSourceIds: ["doc-001", "fake-doc-999", "loc-001"],
        suggestedLocationId: "loc-001",
      }),
    });

    const req = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "จะไปตึกอำนวยยศสุขไปตางใดเจ้า",
        role: "visitor",
        history: [{ sender: "user", text: "สวัสดี" }],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.reply).toContain("ตึกอำนวย ยศสุข");
    expect(data.suggestedLocationId).toBe("loc-001");
    expect(data.sources).toContain("ฐานข้อมูลอาคาร ม.แม่โจ้");
    expect(data.sources).not.toContain("fake-doc-999");
  });
});
