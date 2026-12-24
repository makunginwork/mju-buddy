import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  getWorkspaceInitialDocs,
  getWorkspaceInitialLocations,
  WORKSPACE_LIST,
} from "@/lib/workspaces";

const EMOJI_PATTERN = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const ALLOWED_ICON_KEYS = new Set(["globe", "mountain", "graduation-cap"]);

describe("Phase 1: Multi-Workspace Data & Git Hygiene", () => {
  it("blocks large presentation slide decks in .gitignore", () => {
    const gitignorePath = path.resolve(process.cwd(), ".gitignore");
    const content = readFileSync(gitignorePath, "utf8");
    expect(content).toContain("*.pptx");
    expect(content).toContain("LocalOps_AI_Canva_Deck.pdf");
  });

  it("uses clean SVG icon keys (zero emoji UI slop) across all workspace configs", () => {
    for (const ws of WORKSPACE_LIST) {
      expect(ALLOWED_ICON_KEYS.has(ws.icon)).toBe(true);
      expect(EMOJI_PATTERN.test(ws.icon)).toBe(false);
      for (const lang of ["th", "en", "zh"] as const) {
        expect(EMOJI_PATTERN.test(ws.name[lang])).toBe(false);
        expect(EMOJI_PATTERN.test(ws.shortName[lang])).toBe(false);
        expect(ws.name[lang].trim().length).toBeGreaterThan(0);
        expect(ws.subtitle[lang].trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("ensures every workspace dataset has Thailand-bounded coordinates, trilingual labels, and isolated fallback contacts", () => {
    for (const ws of WORKSPACE_LIST) {
      const docs = getWorkspaceInitialDocs(ws.id);
      const locs = getWorkspaceInitialLocations(ws.id);

      expect(docs.length).toBeGreaterThanOrEqual(8);
      expect(locs.buildings.length).toBeGreaterThanOrEqual(8);

      for (const doc of docs) {
        expect(doc.workspaceId).toBe(ws.id);
        expect(doc.status).toBe("verified");
        expect(doc.sourceUrl).toMatch(/^https?:\/\//i);
      }

      for (const b of locs.buildings) {
        expect(b.workspaceId).toBe(ws.id);
        expect(b.lat).toBeGreaterThan(5);
        expect(b.lat).toBeLessThan(21);
        expect(b.lng).toBeGreaterThan(97);
        expect(b.lng).toBeLessThan(106);
        expect(b.nameEn?.trim().length).toBeGreaterThan(0);
        expect(b.nameZh?.trim().length).toBeGreaterThan(0);
        expect(b.openHoursEn?.trim().length).toBeGreaterThan(0);
        expect(b.openHoursZh?.trim().length).toBeGreaterThan(0);
      }

      if (ws.id !== "mju_campus") {
        expect(ws.fallbackContact.th).not.toContain("053-873000");
        expect(ws.fallbackContact.en).not.toContain("053-873000");
        expect(ws.fallbackContact.zh).not.toContain("053-873000");
      }
    }
  });
});
