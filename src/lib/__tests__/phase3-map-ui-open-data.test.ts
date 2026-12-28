import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const MAP_PATH = path.join(ROOT, "src", "components", "CampusMap.tsx");
const CHAT_PATH = path.join(ROOT, "src", "components", "ChatInterface.tsx");

describe("Phase 3: Dual Tram Map UI & Live Open-Data Controls (Playbook Compliant)", () => {
  it("CampusMap renders Red & Blue tram line switcher, real timetable status, and interchange markers", () => {
    const src = fs.readFileSync(MAP_PATH, "utf8");

    // Must use multi-line tram engine
    expect(src).toContain("getMultiLineTramStates");
    expect(src).toContain("tramLines");

    // Line filter testids & semantic Red/Blue colors
    expect(src).toContain('data-testid="tram-filter-all"');
    expect(src).toContain('data-testid="tram-filter-red"');
    expect(src).toContain('data-testid="tram-filter-blue"');
    expect(src).toContain("#DC2626");
    expect(src).toContain("#2563EB");

    // Interchange indicator for Wutthakat & Chutiwat
    expect(src).toContain("interchangeWith");
  });

  it("CampusMap integrates live Open-Meteo weather/PM2.5 bar and OpenStreetMap nearby POI toggles", () => {
    const src = fs.readFileSync(MAP_PATH, "utf8");

    expect(src).toContain("/api/open-data");
    expect(src).toContain('data-testid="open-data-weather-bar"');
    expect(src).toContain("data-testid={`osm-nearby-${id}`}");
    expect(src).toContain('id: "convenience"');
    expect(src).toContain('id: "pharmacy"');
    expect(src).toContain('id: "atm"');
    expect(src).toContain('id: "cafe"');
    expect(src).toContain("PM2.5");
  });

  it("ChatInterface displays compact live Open-Meteo weather & PM2.5 pill without breaking warm studio tokens", () => {
    const src = fs.readFileSync(CHAT_PATH, "utf8");

    expect(src).toContain("/api/open-data");
    expect(src).toContain('data-testid="home-live-weather-pill"');
    expect(src).toContain("PM2.5");
    expect(src).toContain("font-numeric");
  });

  it("CampusMap has no legacy double text color classes or banned cool slate hexes", () => {
    const src = fs.readFileSync(MAP_PATH, "utf8");
    expect(src).not.toContain("text-white px-2.5 py-1 text-xs font-bold text-[var(--ink)]");
    expect(src).not.toContain("#FDB913");
    expect(src).not.toContain("#64748B");
    expect(src).not.toContain("#0F172A");
    expect(src).not.toContain("#E2E8F0");
  });
});
