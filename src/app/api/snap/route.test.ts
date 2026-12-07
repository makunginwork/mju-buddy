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

import { GeminiTimeoutError } from "@/lib/gemini-runner";
import { maxDuration, POST } from "./route";

describe("POST /api/snap", () => {
  beforeEach(() => {
    generateContentMock.mockReset();
  });

  it("exports maxDuration = 30", () => {
    expect(maxDuration).toBe(30);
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

  it("maps valid Gemini Vision response with Action-First checklist, deadlineIso, and matched location", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        whatToDo: "กรอกคำร้อง มจ.16 พร้อมแนบบัตรนักศึกษา",
        whereToSubmit: "เคาน์เตอร์บริการ อาคารอำนวย ยศสุข",
        deadline: "ภายในวันที่ 20 ธันวาคม 2569 เวลา 16:30 น.",
        deadlineIso: "2026-12-20",
        checklist: ["กรอกแบบฟอร์ม มจ.16", "ให้อาจารย์ที่ปรึกษาลงนาม"],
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
      deadline: "ภายในวันที่ 20 ธันวาคม 2569 เวลา 16:30 น.",
    });
    expect(data.deadlineIso).toBe("2026-12-20");
    expect(data.checklist).toHaveLength(2);
    expect(data.matchedLocationId).toBe("loc-001");
    expect(typeof data.latencyMs).toBe("number");
    expect(data.latencyMs).toBeGreaterThanOrEqual(0);
    expect(generateContentMock.mock.calls[0][0].model).toBe(
      "gemini-3.5-flash-lite"
    );
  });

  it("supports lang=en and uses English 'Not specified in document' fallback when fields are missing", async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({
        whatToDo: "Visit Doi Suthep Temple between 06:00 and 20:00",
        whereToSubmit: "",
        deadline: "",
        deadlineIso: null,
        checklist: ["Dress modestly (cover shoulders and knees)"],
        rawExplanation: "Foreign visitor entry fee is 30 THB.",
        googleMapsQuery: "Wat Phra That Doi Suthep Chiang Mai",
      }),
    });

    const tinyImage = Buffer.from("fake-jpeg-bytes").toString("base64");
    const req = new Request("http://localhost/api/snap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageBase64: `data:image/jpeg;base64,${tinyImage}`,
        mimeType: "image/jpeg",
        role: "visitor",
        lang: "en",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.summary.whereToSubmit).toBe("Not specified in document");
    expect(data.summary.deadline).toBe("Not specified in document");
    expect(data.matchedLocationId).toBe("loc-ext-004");
    expect(typeof data.latencyMs).toBe("number");
  });

  it("returns 504 when Gemini Vision times out", async () => {
    generateContentMock.mockRejectedValue(
      new GeminiTimeoutError("gemini-3.5-flash", 12_000)
    );

    const tinyImage = Buffer.from("fake-jpeg-bytes").toString("base64");
    const req = new Request("http://localhost/api/snap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageBase64: `data:image/jpeg;base64,${tinyImage}`,
        mimeType: "image/jpeg",
        role: "visitor",
        lang: "en",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(504);
    const data = await res.json();
    expect(data.error).toContain("timed out");
  });
});
