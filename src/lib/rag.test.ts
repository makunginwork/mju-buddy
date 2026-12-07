import { describe, expect, it } from "vitest";
import { normalizeAndExpandQuery, retrieveContext, tokenizeText } from "./rag";
import type { KnowledgeEntry } from "@/types";

describe("Standard Thai RAG retrieval & TTL filtering", () => {
  it("expands standard campus abbreviations and matches อาคารอำนวย ยศสุข", () => {
    const expanded = normalizeAndExpandQuery("ตึกอำนวยยศสุขไปทางไหนครับ");
    expect(expanded.expandedText).toContain("อาคารอำนวย ยศสุข");

    const result = retrieveContext("ตึกอำนวยยศสุขไปทางไหนครับ", "visitor");
    expect(result.locations.length).toBeGreaterThan(0);
    expect(result.locations[0].id).toBe("loc-001");
  });

  it("prioritizes student registration & มจ.16 knowledge for student role", () => {
    const result = retrieveContext("ดรอปวิชา มจ.16 ยื่นที่ไหน", "student");
    expect(result.knowledge.length).toBeGreaterThan(0);
    expect(result.knowledge[0].id).toBe("doc-001");
    expect(result.contextText).toContain("[DOC: doc-001]");
  });

  it("retrieves staff ERP / finance docs for staff role", () => {
    const result = retrieveContext("ระบบเบิกจ่ายกองคลัง MJU ERP", "staff");
    expect(result.knowledge.some((doc) => doc.id === "doc-008")).toBe(true);
  });

  it("excludes expired and non-verified docs while including newly published extraDocs", () => {
    const now = new Date("2026-12-06T12:00:00+07:00");
    const extraDocs: KnowledgeEntry[] = [
      {
        id: "doc-expired",
        category: "academic",
        roles: ["student"],
        title: "ประกาศเก่าหมดเขตแล้ว",
        content: "คำร้องพิเศษปิดรับไปแล้ว",
        source: "สำนักทะเบียน",
        sourceUrl: "https://www.mju.ac.th",
        keywords: ["คำร้องพิเศษ"],
        status: "verified",
        expiresAt: "2026-12-01T23:59:59+07:00",
      },
      {
        id: "doc-pending",
        category: "academic",
        roles: ["student"],
        title: "คำร้องพิเศษรออนุมัติ",
        content: "ยังไม่ได้ตรวจอนุมัติ",
        source: "ชมรมนักศึกษา",
        sourceUrl: "https://www.mju.ac.th",
        keywords: ["คำร้องพิเศษ"],
        status: "pending",
        expiresAt: null,
      },
      {
        id: "doc-live-new",
        category: "academic",
        roles: ["student"],
        title: "ประกาศทุนวิจัยด่วนรอบใหม่",
        content: "ยื่นขอทุนวิจัยด่วนได้ที่อาคารอำนวย ยศสุข",
        source: "ฝ่ายวิจัย ม.แม่โจ้",
        sourceUrl: "https://www.mju.ac.th",
        keywords: ["ทุนวิจัยด่วน"],
        status: "verified",
        expiresAt: "2026-12-30T23:59:59+07:00",
      },
    ];

    const expiredRes = retrieveContext("คำร้องพิเศษ", "student", {
      extraDocs,
      now,
    });
    expect(expiredRes.knowledge.some((d) => d.id === "doc-expired")).toBe(false);
    expect(expiredRes.knowledge.some((d) => d.id === "doc-pending")).toBe(false);

    const activeRes = retrieveContext("ทุนวิจัยด่วน", "student", {
      extraDocs,
      now,
    });
    expect(activeRes.knowledge.some((d) => d.id === "doc-live-new")).toBe(true);
  });

  it("returns empty context marker on blank, out-of-kb generic, or unmatched gibberish query", () => {
    const blank = retrieveContext("   ", "student");
    expect(blank.knowledge).toHaveLength(0);
    expect(blank.contextText).toContain("CONTEXT_EMPTY");

    const englishWeather = retrieveContext("what is the weather today", "student");
    expect(englishWeather.knowledge).toHaveLength(0);

    const emailResetGap = retrieveContext("ขอรีเซ็ตรหัสผ่านอีเมลนักศึกษามหาวิทยาลัย", "staff");
    expect(emailResetGap.knowledge).toHaveLength(0);
    expect(emailResetGap.contextText).toContain("CONTEXT_EMPTY");
  });

  it("retrieves across TH/EN/ZH queries and filters accurately by scope zone (campus vs external)", () => {
    const zhCampus = retrieveContext("图书馆几点开门", "student", { scope: "campus" });
    expect(zhCampus.knowledge.some((d) => d.id === "doc-005")).toBe(true);
    expect(zhCampus.locations.some((l) => l.id === "loc-002")).toBe(true);

    const zhTourism = retrieveContext("素贴山双龙寺开放时间", "visitor", { scope: "external" });
    expect(zhTourism.knowledge.some((d) => d.id === "doc-ext-004")).toBe(true);
    expect(zhTourism.locations.some((l) => l.id === "loc-ext-004")).toBe(true);

    const campusScopedTourism = retrieveContext("วัดพระธาตุดอยสุเทพ", "visitor", {
      scope: "campus",
    });
    expect(campusScopedTourism.knowledge.some((d) => d.id === "doc-ext-004")).toBe(false);
    expect(campusScopedTourism.locations.some((l) => l.id === "loc-ext-004")).toBe(false);
  });

  it("segments long unspaced Thai queries cleanly via Intl.Segmenter and supports safe fallback", () => {
    const longUnspaced =
      "อยากสอบถามเรื่องการลงทะเบียนเรียนเพิ่มถอนรายวิชาที่อาคารอำนวยยศสุขครับ";
    const segmented = tokenizeText(longUnspaced);
    expect(segmented.length).toBeGreaterThan(3);
    expect(segmented).toContain("ทะเบียน");
    expect(segmented).toContain("รายวิชา");

    const fallbackTokens = tokenizeText("มจ.16 registration/add-drop", false);
    expect(fallbackTokens).toContain("มจ.16");
    expect(fallbackTokens).toContain("registration");
    expect(fallbackTokens).toContain("add-drop");

    const res = retrieveContext(longUnspaced, "student");
    expect(res.knowledge.some((d) => d.id === "doc-001")).toBe(true);
    expect(res.locations.some((l) => l.id === "loc-001")).toBe(true);
  });

  it("retrieves new common campus synonyms (transcript, lost student ID, motorcycle parking, on-campus dorm)", () => {
    const gradeRes = retrieveContext("ขอใบเกรดกับทรานสคริปต์ติดต่อที่ไหน", "student");
    expect(gradeRes.locations.some((l) => l.id === "loc-001")).toBe(true);
    expect(gradeRes.knowledge.some((d) => d.id === "doc-001")).toBe(true);

    const lostCardRes = retrieveContext("ทำบัตรนักศึกษาหายต้องไปทำใหม่ที่ไหน", "student");
    expect(lostCardRes.locations.some((l) => l.id === "loc-001")).toBe(true);

    const motoRes = retrieveContext("ที่จอดรถมอเตอร์ไซค์จอดตรงไหนได้บ้าง", "visitor");
    expect(
      motoRes.knowledge.some((d) => d.id === "doc-010") ||
        motoRes.locations.some((l) => l.id === "loc-011")
    ).toBe(true);

    const dormRes = retrieveContext("หอพักในมหาวิทยาลัยแม่โจ้ติดต่อยังไง", "student");
    expect(dormRes.knowledge.some((d) => d.id === "doc-011")).toBe(true);
  });
});
