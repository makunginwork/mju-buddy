import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase-admin", () => ({
  getFirestoreDb: () => null,
}));

import { GET as studentGet } from "@/app/api/portal/student/route";
import { resetMemoryStoreForTests } from "@/lib/firestore-store";
import { UI_COPY } from "@/lib/i18n";
import { getWorkspaceConfig, WORKSPACE_LIST } from "@/lib/workspaces";

describe("Phase 1: Plain-Language Copy & Workspace Context Isolation", () => {
  beforeEach(() => {
    resetMemoryStoreForTests();
  });

  it("provides workspace-specific heroTitle, heroSubtitle, and inputPlaceholder across TH/EN/ZH with zero MJU leaks in public modes", () => {
    for (const ws of WORKSPACE_LIST) {
      for (const lang of ["th", "en", "zh"] as const) {
        expect(ws.heroTitle[lang].trim().length).toBeGreaterThan(0);
        expect(ws.heroSubtitle[lang].trim().length).toBeGreaterThan(0);
        expect(ws.inputPlaceholder[lang].trim().length).toBeGreaterThan(0);
      }

      if (ws.id !== "mju_campus") {
        const joined = [
          ws.heroTitle.th,
          ws.heroSubtitle.th,
          ws.inputPlaceholder.th,
          ...ws.starterTasks.map((t) => `${t.title} ${t.whereToSubmit ?? ""}`),
        ].join(" ");
        expect(joined).not.toContain("มจ.16");
        expect(joined).not.toContain("ในมอ");
        expect(joined).not.toContain("Student Portal");
        expect(joined).not.toContain("กิจกรรมจบ");
        expect(joined).not.toContain("053-873000");
        expect(joined).not.toContain("->");
      }
    }
  });

  it("replaces developer jargon in Thai consumer UI_COPY with plain human Thai", () => {
    const th = UI_COPY.th;
    expect(th.navLabels.portal).not.toBe("หลังบ้าน");
    expect(th.snap.pdpaNotice).not.toContain("RAM");
    expect(th.snap.savePortal).not.toContain("Student Portal");
    expect(th.chat.workspace.studentScanBtn).not.toContain("->");
    expect(th.chat.workspace.visitorSnapSignBtn).not.toContain("->");
  });

  it("seeds workspace-appropriate starter tasks from GET /api/portal/student?workspace=...", async () => {
    const thRes = await studentGet(
      new Request("http://localhost/api/portal/student?workspace=thailand_public")
    );
    expect(thRes.status).toBe(200);
    const thBody = await thRes.json();
    expect(thBody.tasks.length).toBeGreaterThan(0);
    expect(thBody.tasks[0].title).not.toContain("มจ.16");

    const mjuRes = await studentGet(
      new Request("http://localhost/api/portal/student?workspace=mju_campus")
    );
    expect(mjuRes.status).toBe(200);
    const mjuBody = await mjuRes.json();
    expect(mjuBody.tasks[0].title).toContain("มจ.16");

    const publicWs = getWorkspaceConfig("thailand_public");
    expect(thBody.tasks[0].title).toBe(publicWs.starterTasks[0].title);
  });
});
