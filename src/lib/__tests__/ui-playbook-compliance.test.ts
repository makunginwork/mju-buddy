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

const BANNED_UI_EMOJI_PATTERN =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

describe("Phase 3: Universal Web UI Playbook Compliance", () => {
  it("defines all Semantic CSS Design Tokens, Thai line-height, tabular-nums, and reduced-motion in globals.css", () => {
    const css = readFileSync(
      path.resolve(process.cwd(), "src/app/globals.css"),
      "utf8"
    );
    for (const token of [
      "--paper:",
      "--sheet:",
      "--paper-subtle:",
      "--ink:",
      "--ink-muted:",
      "--ink-faint:",
      "--rule:",
      "--rule-strong:",
      "--cta-brand:",
      "--cta-brand-hover:",
      "--radius-btn:",
      "--radius-card:",
      "--radius-panel:",
      ".font-display",
      ".font-numeric",
      "tabular-nums",
      "line-height: 1.75",
      "prefers-reduced-motion: reduce",
    ]) {
      expect(css, `Missing token/rule ${token} in globals.css`).toContain(token);
    }
  });

  it("loads Anuphan + JetBrains_Mono fonts and uses a responsive desktop+mobile container in layout.tsx", () => {
    const layout = readFileSync(
      path.resolve(process.cwd(), "src/app/layout.tsx"),
      "utf8"
    );
    expect(layout).toContain("Anuphan");
    expect(layout).toContain("JetBrains_Mono");
    expect(layout).toContain("--font-sans");
    expect(layout).toContain("--font-mono");
    expect(layout).not.toContain("max-w-md flex-col");
  });

  it("enforces Zero AI-Slop and Zero Decorative Emoji Icons across all TSX components and pages", () => {
    const files = [
      ...collectTsxFiles(path.resolve(process.cwd(), "src/components")),
      ...collectTsxFiles(path.resolve(process.cwd(), "src/app")),
    ];
    expect(files.length).toBeGreaterThanOrEqual(8);

    for (const file of files) {
      const source = readFileSync(file, "utf8");
      const rel = path.relative(process.cwd(), file);
      expect(source, `AI-slop blur-3xl found in ${rel}`).not.toContain("blur-3xl");
      expect(source, `AI-slop rainbow gradient text found in ${rel}`).not.toContain(
        "bg-clip-text text-transparent"
      );
      expect(source, `Bouncy animation found in ${rel}`).not.toContain(
        "animate-bounce"
      );
      expect(
        BANNED_UI_EMOJI_PATTERN.test(source),
        `Decorative emoji found in UI source ${rel}`
      ).toBe(false);
    }
  });

  it("implements Sticky Clean Navbar, Workspace Switcher, Non-Overlapping Snap Lightbox, .ics Export, and Single-Focus Portal Tabs", () => {
    const header = readFileSync(
      path.resolve(process.cwd(), "src/components/Header.tsx"),
      "utf8"
    );
    expect(header).toContain("h-16");
    expect(header).toContain("var(--sheet)");
    expect(header).toContain("var(--rule)");
    expect(header).toContain("WORKSPACE_LIST");

    const snap = readFileSync(
      path.resolve(process.cwd(), "src/components/SnapUploader.tsx"),
      "utf8"
    );
    expect(snap).toContain("buildIcsDataUri");
    expect(snap).toContain("bg-[#1C1C1F]");
    expect(snap).toContain("h-14");

    const staffPortal = readFileSync(
      path.resolve(process.cwd(), "src/app/staff-portal/page.tsx"),
      "utf8"
    );
    expect(staffPortal).toContain("add_location");
    expect(staffPortal).toContain("activeTab");

    const studentPortal = readFileSync(
      path.resolve(process.cwd(), "src/app/student-portal/page.tsx"),
      "utf8"
    );
    expect(studentPortal).toContain("buildIcsDataUri");
    expect(studentPortal).toContain("activeTab");

    const map = readFileSync(
      path.resolve(process.cwd(), "src/components/CampusMap.tsx"),
      "utf8"
    );
    expect(map).toContain("workspaceId");
    expect(map).not.toContain("📍");
    expect(map).not.toContain("🚋");
  });
});
