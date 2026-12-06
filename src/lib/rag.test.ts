import { describe, expect, it } from "vitest";
import { normalizeAndExpandQuery, retrieveContext } from "./rag";

describe("RAG retrieval & Kam Mueang normalization", () => {
  it("expands Northern Thai directional phrases and matches อาคารอำนวย ยศสุข", () => {
    const expanded = normalizeAndExpandQuery("จะไปตึกอำนวยยศสุขไปตางใดเจ้า");
    expect(expanded.expandedText).toContain("ทางไป");
    expect(expanded.expandedText).toContain("อาคารอำนวย ยศสุข");

    const result = retrieveContext("จะไปตึกอำนวยยศสุขไปตางใดเจ้า", "visitor");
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

  it("returns empty context marker on blank or unmatched gibberish query", () => {
    const blank = retrieveContext("   ", "student");
    expect(blank.knowledge).toHaveLength(0);
    expect(blank.contextText).toContain("CONTEXT_EMPTY");

    const unknown = retrieveContext("xyzqwerty123456", "visitor");
    expect(unknown.knowledge).toHaveLength(0);
    expect(unknown.locations).toHaveLength(0);
    expect(unknown.contextText).toContain("CONTEXT_EMPTY");

    const englishWeather = retrieveContext("what is the weather today", "student");
    expect(englishWeather.knowledge).toHaveLength(0);
  });
});
