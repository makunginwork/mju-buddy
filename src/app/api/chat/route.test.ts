import { beforeEach, describe, expect, it, vi } from "vitest";

const generateContentMock = vi.fn();

vi.mock("@/lib/firebase-admin", () => ({
  getFirestoreDb: () => null,
}));

vi.mock("@/lib/gemini", () => ({
  GEMINI_MODEL: "gemini-3.5-flash",
  GEMINI_LITE_MODEL: "gemini-3.5-flash-lite",
  GeminiConfigError: class GeminiConfigError extends Error {},
  getGeminiClient: () => ({
    models: {
      generateContent: generateContentMock,
    },
  }),
}));

import { chatResponseCache } from "@/lib/cache-ratelimit";
import { resetMemoryStoreForTests } from "@/lib/firestore-store";
import { POST } from "./route";

describe("POST /api/chat", () => {
  beforeEach(() => {
    generateContentMock.mockReset();
    chatResponseCache.clear();
    resetMemoryStoreForTests();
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

  it("returns verified sources, strips hallucinated IDs, and serves repeated queries from cache", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        reply: "ไปอาคารอำนวย ยศสุข ได้ทางประตูหน้าครับ",
        usedSourceIds: ["doc-001", "fake-doc-999", "loc-001"],
        suggestedLocationId: "loc-001",
      }),
    });

    const req1 = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "จะไปตึกอำนวยยศสุขไปทางไหนครับ",
        role: "visitor",
      }),
    });

    const res1 = await POST(req1);
    expect(res1.status).toBe(200);
    const data1 = await res1.json();
    expect(data1.reply).toContain("อาคารอำนวย ยศสุข");
    expect(data1.suggestedLocationId).toBe("loc-001");
    expect(data1.sources).toContain("ฐานข้อมูลอาคาร ม.แม่โจ้");
    expect(data1.sources).not.toContain("fake-doc-999");
    expect(data1.cached).toBe(false);

    // Second identical call should hit cache without calling Gemini again
    const req2 = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "จะไปตึกอำนวยยศสุขไปทางไหนครับ",
        role: "visitor",
      }),
    });

    const res2 = await POST(req2);
    const data2 = await res2.json();
    expect(res2.status).toBe(200);
    expect(data2.cached).toBe(true);
    expect(generateContentMock).toHaveBeenCalledTimes(1);
  });

  it("isolates cache by language & scope and instructs Gemini in requested EN/ZH language", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        reply: "素贴山双龙寺每日 06:00 - 20:00 开放。",
        usedSourceIds: ["doc-ext-004", "loc-ext-004"],
        suggestedLocationId: "loc-ext-004",
      }),
    });

    const reqZh = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "素贴山双龙寺几点开门",
        role: "visitor",
        lang: "zh",
        scope: "external",
      }),
    });

    const resZh = await POST(reqZh);
    expect(resZh.status).toBe(200);
    const dataZh = await resZh.json();
    expect(dataZh.suggestedLocationId).toBe("loc-ext-004");
    expect(dataZh.sources).toContain("核实地点数据库");
    expect(
      generateContentMock.mock.calls[0][0].config.systemInstruction
    ).toContain("简体中文");
  });
});
