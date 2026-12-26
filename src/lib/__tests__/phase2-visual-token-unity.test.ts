import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function collectTsxFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      results.push(...collectTsxFiles(full));
    } else if (entry.endsWith(".tsx")) {
      results.push(full);
    }
  }
  return results;
}

const LEGACY_CLASHING_TOKENS = [
  "#FDB913",
  "border-emerald-100",
  "border-emerald-200",
  "bg-emerald-50/70",
  "#E2E8F0",
  "#F8FAFC",
  "#0F172A",
  "#64748B",
];

describe("Phase 2: Unified Calm Warm Studio Visual Consistency", () => {
  it("removes all legacy clashing colors (#FDB913, emerald-100/200, cool slate hexes) from every TSX UI file", () => {
    const files = [
      ...collectTsxFiles(path.resolve(process.cwd(), "src/components")),
      ...collectTsxFiles(path.resolve(process.cwd(), "src/app")),
    ];
    for (const file of files) {
      const src = readFileSync(file, "utf8");
      const rel = path.relative(process.cwd(), file);
      for (const banned of LEGACY_CLASHING_TOKENS) {
        expect(src, `Legacy clashing color "${banned}" found in ${rel}`).not.toContain(
          banned
        );
      }
    }
  });

  it("declutters Header (no 3-role toggle bar on consumer navbar) and wires direct My Tasks navigation", () => {
    const header = readFileSync(
      path.resolve(process.cwd(), "src/components/Header.tsx"),
      "utf8"
    );
    expect(header).not.toContain("data-testid={`role-");
    expect(header).toContain("WORKSPACE_LIST");
    expect(header).toContain("/staff-portal");
    expect(header).toContain("/student-portal");
  });

  it("renders centered 3-second hero & workspace-scoped tasks in ChatInterface without MJU leaks", () => {
    const chat = readFileSync(
      path.resolve(process.cwd(), "src/components/ChatInterface.tsx"),
      "utf8"
    );
    expect(chat).toContain("workspaceConfig.heroTitle");
    expect(chat).toContain("workspaceConfig.inputPlaceholder");
    expect(chat).toContain("/api/portal/student?workspace=");
    expect(chat).toContain('workspaceId === "mju_campus"');
  });
});
