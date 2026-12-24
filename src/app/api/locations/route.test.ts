import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase-admin", () => ({
  getFirestoreDb: () => null,
}));

import { GET as getLocations } from "@/app/api/locations/route";
import { resetMemoryStoreForTests } from "@/lib/firestore-store";
import nextConfig from "../../../../next.config";

describe("Phase 2: /api/locations workspace routing & Next.js security headers", () => {
  beforeEach(() => {
    resetMemoryStoreForTests();
  });

  it("returns isolated buildings per workspace query param", async () => {
    const thRes = await getLocations(
      new Request("http://localhost/api/locations?workspace=thailand_public")
    );
    expect(thRes.status).toBe(200);
    const thData = await thRes.json();
    expect(thData.workspaceId).toBe("thailand_public");
    expect(thData.buildings.some((b: { id: string }) => b.id === "loc-th-001")).toBe(true);
    expect(thData.tramRoute).toEqual([]);

    const cmRes = await getLocations(
      new Request("http://localhost/api/locations?workspace=chiangmai_city")
    );
    const cmData = await cmRes.json();
    expect(cmData.workspaceId).toBe("chiangmai_city");
    expect(cmData.buildings.some((b: { id: string }) => b.id === "loc-cm-001")).toBe(true);

    const mjuRes = await getLocations(
      new Request("http://localhost/api/locations?workspace=mju_campus")
    );
    const mjuData = await mjuRes.json();
    expect(mjuData.workspaceId).toBe("mju_campus");
    expect(mjuData.buildings.some((b: { id: string }) => b.id === "loc-001")).toBe(true);
    expect(mjuData.tramRoute.length).toBeGreaterThan(0);
  });

  it("configures standard security headers in next.config.ts", async () => {
    expect(typeof nextConfig.headers).toBe("function");
    const rules = await nextConfig.headers!();
    expect(rules.length).toBeGreaterThan(0);
    const headerKeys = rules[0].headers.map((h) => h.key);
    expect(headerKeys).toContain("X-Content-Type-Options");
    expect(headerKeys).toContain("X-Frame-Options");
    expect(headerKeys).toContain("Referrer-Policy");
    expect(headerKeys).toContain("Permissions-Policy");
  });
});
