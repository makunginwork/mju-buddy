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

describe("POST /api/snap", () => {
  beforeEach(() => {
    generateContentMock.mockReset();
  });

  it("returns 400 when imageBase64 is missing", async () => {
    const req = new Request("http://localhost/api/snap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "student" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 for unsupported MIME types", async () => {
    const req = new Request("http://localhost/api/snap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageBase64: "data:application/pdf;base64,JVBERi0xLjQ=",
        mimeType: "application/pdf",
        role: "student",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 413 when decoded payload exceeds 4 MB", async () => {
    const oversizedBytes = Buffer.alloc(4 * 1024 * 1024 + 512, 1);
    const base64 = `data:image/jpeg;base64,${oversizedBytes.toString("base64")}`;

    const req = new Request("http://localhost/api/snap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageBase64: base64,
        mimeType: "image/jpeg",
        role: "student",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(413);
  });

  it("maps valid Gemini Vision response to Section 6.2 API contract", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        whatToDo: "กรอกคำร้อง มจ.16 พร้อมแนบบัตรนักศึกษา",
        whereToSubmit: "เคาน์เตอร์บริการ อาคารอำนวย ยศสุข",
        deadline: "ภายในวันที่ 20 เวลา 16:30 น.",
        rawExplanation: "รีบส่งเอกสารก่อนวันที่ 20 นะครับ",
        googleMapsQuery: "อาคารอำนวย ยศสุข มหาวิทยาลัยแม่โจ้",
      }),
    });

    const tinyImage = Buffer.from("fake-jpeg-bytes").toString("base64");
    const req = new Request("http://localhost/api/snap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageBase64: `data:image/jpeg;base64,${tinyImage}`,
        mimeType: "image/jpeg",
        role: "student",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.summary).toEqual({
      whatToDo: "กรอกคำร้อง มจ.16 พร้อมแนบบัตรนักศึกษา",
      whereToSubmit: "เคาน์เตอร์บริการ อาคารอำนวย ยศสุข",
      deadline: "ภายในวันที่ 20 เวลา 16:30 น.",
    });
    expect(data.rawExplanation).toBe("รีบส่งเอกสารก่อนวันที่ 20 นะครับ");
    expect(data.googleMapsQuery).toBe("อาคารอำนวย ยศสุข มหาวิทยาลัยแม่โจ้");
  });
});
