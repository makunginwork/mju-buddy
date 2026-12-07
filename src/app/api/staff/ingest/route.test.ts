import { beforeEach, describe, expect, it, vi } from "vitest";

const generateContentMock = vi.fn();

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

import { GeminiTimeoutError } from "@/lib/gemini-runner";
import { maxDuration, POST } from "./route";

describe("POST /api/staff/ingest", () => {
  beforeEach(() => {
    generateContentMock.mockReset();
  });

  it("exports maxDuration = 30", () => {
    expect(maxDuration).toBe(30);
  });

  it("returns 400 when both rawText and imageBase64 are empty", async () => {
    const req = new Request("http://localhost/api/staff/ingest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("extracts a structured KnowledgeEntry draft from raw announcement text using vision model route", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        title: "เปิดรับสมัครทุนช่วยเหลือฉุกเฉิน ภาค 2",
        category: "scholarship",
        roles: ["student"],
        content:
          "นักศึกษาสามารถยื่นขอทุนช่วยเหลือฉุกเฉินได้ที่กองพัฒนานักศึกษา อาคารอำนวย ยศสุข",
        source: "กองพัฒนานักศึกษา ม.แม่โจ้",
        sourceUrl: "https://www.mju.ac.th",
        keywords: ["ทุนฉุกเฉิน", "กองพัฒนานักศึกษา"],
        expiresAt: "2026-12-25",
      }),
    });

    const req = new Request("http://localhost/api/staff/ingest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rawText:
          "ประกาศรับสมัครทุนช่วยเหลือฉุกเฉิน ภาค 2 ถึง 25 ธ.ค. 2569 ที่อาคารอำนวย ยศสุข",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.draft.title).toContain("ทุนช่วยเหลือฉุกเฉิน");
    expect(data.draft.category).toBe("scholarship");
    expect(data.draft.expiresAt).toBe("2026-12-25");
    expect(generateContentMock.mock.calls[0][0].model).toBe(
      "gemini-3.5-flash-lite"
    );
  });

  it("normalizes non-http(s) or malformed sourceUrl to https://www.mju.ac.th", async () => {
    for (const badUrl of [
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "www.mju.ac.th",
      "",
    ]) {
      generateContentMock.mockResolvedValueOnce({
        text: JSON.stringify({
          title: "ประกาศทดสอบลิงก์",
          category: "academic",
          roles: ["student"],
          content: "รายละเอียดประกาศทดสอบ",
          source: "งานทะเบียน ม.แม่โจ้",
          sourceUrl: badUrl,
          keywords: ["ทดสอบ"],
          expiresAt: null,
        }),
      });

      const req = new Request("http://localhost/api/staff/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: "ประกาศทดสอบลิงก์" }),
      });

      const res = await POST(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.draft.sourceUrl).toBe("https://www.mju.ac.th");
    }
  });

  it("returns 504 when Gemini vision extraction times out across models", async () => {
    generateContentMock.mockRejectedValue(
      new GeminiTimeoutError("gemini-3.5-flash", 12_000)
    );

    const req = new Request("http://localhost/api/staff/ingest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rawText: "ประกาศทดสอบ timeout จากบริการ AI",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(504);
  });
});
