import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function extractRelativeLinks(markdown: string): string[] {
  const matches = markdown.matchAll(/\]\((\.\/[^)#\s]+)\)/g);
  return Array.from(matches, (m) => m[1]);
}

describe("Phase 5: GitHub Actions CI & Portfolio Documentation Readiness", () => {
  it("defines .github/workflows/ci.yml running typecheck, lint, test, eval-benchmark, and build on main & v2", () => {
    const ciPath = path.resolve(process.cwd(), ".github/workflows/ci.yml");
    expect(existsSync(ciPath)).toBe(true);
    const yaml = readFileSync(ciPath, "utf8");

    expect(yaml).toContain("branches: [main, v2]");
    expect(yaml).toContain("npm ci");
    expect(yaml).toContain("npm run typecheck");
    expect(yaml).toContain("npm run lint");
    expect(yaml).toContain("npm test");
    expect(yaml).toContain("node scripts/eval-benchmark.mjs");
    expect(yaml).toContain("npm run build");
  });

  it("includes CI badge, /api/health link, Mermaid diagram, and zero broken local file:/// links in README.md and PROJECT_SUMMARY_TH.md", () => {
    for (const filename of ["README.md", "PROJECT_SUMMARY_TH.md"]) {
      const content = readFileSync(path.resolve(process.cwd(), filename), "utf8");
      expect(content, `${filename} must not contain local file:/// paths`).not.toContain(
        "file:///"
      );
      expect(content, `${filename} must contain /api/health`).toContain("/api/health");
      expect(content, `${filename} must contain Mermaid diagram`).toContain("```mermaid");

      const relLinks = extractRelativeLinks(content);
      expect(relLinks.length, `${filename} should contain relative repo links`).toBeGreaterThan(0);
      for (const rel of relLinks) {
        const target = path.resolve(process.cwd(), rel);
        expect(existsSync(target), `Broken relative link ${rel} in ${filename}`).toBe(true);
      }
    }

    const readme = readFileSync(path.resolve(process.cwd(), "README.md"), "utf8");
    expect(readme).toContain("actions/workflows/ci.yml/badge.svg");
  });

  it("documents GEMINI_API_KEY, FIREBASE_*, and optional STAFF_ADMIN_SECRET in .env.example", () => {
    const envExample = readFileSync(
      path.resolve(process.cwd(), ".env.example"),
      "utf8"
    );
    expect(envExample).toContain("GEMINI_API_KEY");
    expect(envExample).toContain("STAFF_ADMIN_SECRET");
    expect(envExample).toContain("FIREBASE_PROJECT_ID");
  });
});
