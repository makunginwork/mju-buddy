import { describe, expect, it } from "vitest";
import {
  DEFAULT_WORKSPACE_ID,
  getWorkspaceConfig,
  getWorkspaceInitialDocs,
  getWorkspaceInitialLocations,
  isValidWorkspaceId,
  WORKSPACE_LIST,
} from "@/lib/workspaces";

describe("Multi-Workspace Registry & Datasets", () => {
  it("defaults to thailand_public so general public users can use the app out of the box", () => {
    expect(DEFAULT_WORKSPACE_ID).toBe("thailand_public");
    expect(WORKSPACE_LIST.map((w) => w.id)).toEqual([
      "thailand_public",
      "chiangmai_city",
      "mju_campus",
    ]);
  });

  it("validates workspace IDs strictly", () => {
    expect(isValidWorkspaceId("thailand_public")).toBe(true);
    expect(isValidWorkspaceId("chiangmai_city")).toBe(true);
    expect(isValidWorkspaceId("mju_campus")).toBe(true);
    expect(isValidWorkspaceId("unknown_area")).toBe(false);
    expect(isValidWorkspaceId(null)).toBe(false);
  });

  it("provides localized metadata, map center, and fallback helpline per workspace", () => {
    const publicWs = getWorkspaceConfig("thailand_public");
    expect(publicWs.name.th).toContain("ทั่วไทย");
    expect(publicWs.name.en).toContain("Thailand");
    expect(publicWs.fallbackContact.th).toContain("1111");
    expect(publicWs.fallbackContact.th).not.toContain("053-873000");
    expect(publicWs.hasShuttleSimulation).toBe(false);

    const cmWs = getWorkspaceConfig("chiangmai_city");
    expect(cmWs.name.en).toContain("Chiang Mai");
    expect(cmWs.fallbackContact.en).toContain("1672");

    const mjuWs = getWorkspaceConfig("mju_campus");
    expect(mjuWs.fallbackContact.th).toContain("053-873000");
    expect(mjuWs.hasShuttleSimulation).toBe(true);
  });

  it("loads non-empty verified docs and bilingual/trilingual locations for all 3 workspaces", () => {
    for (const id of ["thailand_public", "chiangmai_city", "mju_campus"] as const) {
      const docs = getWorkspaceInitialDocs(id);
      const locs = getWorkspaceInitialLocations(id);

      expect(docs.length).toBeGreaterThanOrEqual(8);
      expect(locs.buildings.length).toBeGreaterThanOrEqual(6);

      for (const b of locs.buildings) {
        expect(b.name.length).toBeGreaterThan(0);
        expect(b.nameEn?.length).toBeGreaterThan(0);
        expect(b.nameZh?.length).toBeGreaterThan(0);
        expect(b.lat).toBeGreaterThan(5);
        expect(b.lat).toBeLessThan(21);
      }
    }
  });
});
