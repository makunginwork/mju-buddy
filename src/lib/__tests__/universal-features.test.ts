import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase-admin", () => ({
  getFirestoreDb: () => null,
}));

import { buildIcsContent } from "@/lib/calendar";
import {
  addCustomLocation,
  getAllPortalDocs,
  getLocationsWithOverrides,
  resetMemoryStoreForTests,
} from "@/lib/firestore-store";
import {
  buildChatSystemPrompt,
  getFallbackNoDataMessage,
} from "@/lib/prompts";
import { retrieveContext } from "@/lib/rag";
import { POST as staffPost } from "@/app/api/portal/staff/route";
import { GET as healthGet } from "@/app/api/health/route";

describe("Universal Multi-Workspace Features (ICS, RAG, Custom Pins, Health)", () => {
  beforeEach(() => {
    resetMemoryStoreForTests();
  });

  it("generates RFC 5545 .ics calendar file content with escaped fields", () => {
    const ics = buildIcsContent({
      title: "ต่อใบขับขี่, กรมการขนส่ง",
      dateIso: "2026-12-28",
      location: "กรมการขนส่งทางบก จตุจักร",
      details: "เตรียมบัตรประชาชน\nใบรับรองแพทย์",
    });

    expect(ics).not.toBeNull();
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261228");
    expect(ics).toContain("DTEND;VALUE=DATE:20261229");
    expect(ics).toContain("SUMMARY:ต่อใบขับขี่\\, กรมการขนส่ง");
    expect(ics).toContain("DESCRIPTION:เตรียมบัตรประชาชน\\nใบรับรองแพทย์");
    expect(ics).toContain("END:VCALENDAR");

    expect(buildIcsContent({ title: "No Date", dateIso: "invalid" })).toBeNull();
  });

  it("retrieves workspace-isolated Thailand public & Chiang Mai knowledge across TH/EN/ZH", () => {
    const passportRes = retrieveContext("ทำหนังสือเดินทางด่วนที่ไหน", "student", {
      workspaceId: "thailand_public",
    });
    expect(passportRes.knowledge.some((d) => d.id === "doc-th-001")).toBe(true);
    expect(passportRes.knowledge.every((d) => d.workspaceId === "thailand_public")).toBe(
      true
    );

    const visaEn = retrieveContext("90 day report immigration bangkok", "visitor", {
      workspaceId: "thailand_public",
    });
    expect(visaEn.knowledge.some((d) => d.id === "doc-th-007")).toBe(true);

    const palaceZh = retrieveContext("曼谷大皇宫几点开放", "visitor", {
      workspaceId: "thailand_public",
    });
    expect(palaceZh.knowledge.some((d) => d.id === "doc-th-008")).toBe(true);

    const cmRes = retrieveContext("กาดหลวงซื้อไส้อั่วเปิดกี่โมง", "visitor", {
      workspaceId: "chiangmai_city",
    });
    expect(cmRes.knowledge.some((d) => d.id === "doc-cm-005")).toBe(true);
  });

  it("adapts system prompt and fallback helpline to active workspace without leaking MJU phone to general public", () => {
    const thFallback = getFallbackNoDataMessage("th", "thailand_public");
    expect(thFallback).toContain("1111");
    expect(thFallback).not.toContain("053-873000");

    const prompt = buildChatSystemPrompt(
      "visitor",
      "CONTEXT_EMPTY",
      "2026-12-14 10:00",
      "en",
      "all",
      "thailand_public"
    );
    expect(prompt).toContain("Thailand Public & Everyday Life");
    expect(prompt).toContain("1111");
    expect(prompt).not.toContain("053-873000");
  });

  it("isolates docs & locations by workspaceId and allows adding custom map pins via store and POST /api/portal/staff", async () => {
    const thDocs = await getAllPortalDocs("thailand_public");
    const mjuDocs = await getAllPortalDocs("mju_campus");
    expect(thDocs.some((d) => d.id === "doc-th-001")).toBe(true);
    expect(thDocs.some((d) => d.id === "doc-001")).toBe(false);
    expect(mjuDocs.some((d) => d.id === "doc-001")).toBe(true);

    const created = await addCustomLocation(
      {
        name: "ร้านกาแฟชุมชนอารีย์",
        nameEn: "Ari Community Specialty Cafe",
        nameZh: "阿里社区精品咖啡",
        category: "food",
        zone: "external",
        lat: 13.7796,
        lng: 100.5447,
        openHours: "08:00 - 18:00 น. (ทุกวัน)",
        phone: "02-111-2233",
        description: "คาเฟ่และ Co-working ย่านอารีย์",
      },
      "thailand_public"
    );
    expect(created.id).toMatch(/^loc-custom-/);

    const thLocs = await getLocationsWithOverrides("thailand_public");
    const mjuLocs = await getLocationsWithOverrides("mju_campus");
    expect(thLocs.buildings.some((b) => b.id === created.id)).toBe(true);
    expect(mjuLocs.buildings.some((b) => b.id === created.id)).toBe(false);

    const validReq = new Request("http://localhost/api/portal/staff", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "10.20.30.40",
      },
      body: JSON.stringify({
        action: "add_location",
        workspaceId: "chiangmai_city",
        location: {
          name: "คาเฟ่ริมปิง เชียงใหม่",
          nameEn: "Ping River Craft Cafe",
          category: "food",
          zone: "external",
          lat: 18.795,
          lng: 99.003,
          openHours: "09:00 - 19:00 น. (ทุกวัน)",
          phone: "053-000111",
        },
      }),
    });
    const res = await staffPost(validReq);
    expect(res.status).toBe(201);

    const invalidCoordsReq = new Request("http://localhost/api/portal/staff", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "10.20.30.40",
      },
      body: JSON.stringify({
        action: "add_location",
        workspaceId: "thailand_public",
        location: {
          name: "พิกัดผิด",
          category: "shop",
          lat: 250,
          lng: 100,
          openHours: "09:00 - 17:00",
        },
      }),
    });
    const badRes = await staffPost(invalidCoordsReq);
    expect(badRes.status).toBe(400);
  });

  it("exposes /api/health diagnostics without leaking secret values", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(Array.isArray(body.workspaces)).toBe(true);
    expect(body.workspaces).toContain("thailand_public");
    expect(typeof body.geminiConfigured).toBe("boolean");
    expect(JSON.stringify(body)).not.toContain("PRIVATE KEY");
  });
});
