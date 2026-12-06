import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase-admin", () => ({
  getFirestoreDb: () => null,
}));

import {
  addActivityRecord,
  addStudentTask,
  getAllPortalDocs,
  getLocationsWithOverrides,
  getQueryAnalytics,
  getStudentTasks,
  getVerifiedDocs,
  logQuery,
  resetMemoryStoreForTests,
  reviewSubmission,
  submitPendingNotice,
  toggleStudentTask,
  updateBuildingOverride,
  updateDocStatus,
  upsertKnowledgeDoc,
} from "./firestore-store";

describe("Campus Firestore/Fallback Store", () => {
  beforeEach(() => {
    resetMemoryStoreForTests();
  });

  it("seeds base docs, hides expired/pending docs from getVerifiedDocs, and publishes staff docs", async () => {
    const now = new Date("2026-12-06T12:00:00+07:00");
    const initial = await getVerifiedDocs(now);
    expect(initial.length).toBeGreaterThanOrEqual(10);

    await upsertKnowledgeDoc({
      id: "doc-staff-1",
      category: "academic",
      roles: ["student"],
      title: "ประกาศทดสอบใหม่",
      content: "รายละเอียดทดสอบ",
      source: "ฝ่ายทะเบียน",
      sourceUrl: "https://www.mju.ac.th",
      keywords: ["ทดสอบใหม่"],
      status: "verified",
      expiresAt: "2026-12-20T23:59:59+07:00",
    });

    const afterPublish = await getVerifiedDocs(now);
    expect(afterPublish.some((d) => d.id === "doc-staff-1")).toBe(true);

    await updateDocStatus("doc-staff-1", "expired");
    const afterExpire = await getVerifiedDocs(now);
    expect(afterExpire.some((d) => d.id === "doc-staff-1")).toBe(false);

    const allDocs = await getAllPortalDocs();
    expect(allDocs.some((d) => d.id === "doc-staff-1")).toBe(true);
  });

  it("promotes approved student club submissions directly into verified knowledge docs", async () => {
    const sub = await submitPendingNotice({
      title: "กิจกรรมจิตอาสาปลูกป่า",
      category: "activity",
      content: "รับชั่วโมงกิจกรรม 4 ชั่วโมง วันเสาร์ที่สนามอินทนิล",
      submitterName: "สโมสรนักศึกษา",
      submitterRole: "student",
      expiresAt: "2026-12-30",
    });

    expect(sub.status).toBe("pending");
    await reviewSubmission(sub.id, "approved");

    const verified = await getVerifiedDocs(new Date("2026-12-06T12:00:00+07:00"));
    expect(verified.some((d) => d.title === "กิจกรรมจิตอาสาปลูกป่า")).toBe(true);
  });

  it("tracks building hour overrides, query analytics, student tasks, and activity hours", async () => {
    await updateBuildingOverride("loc-002", {
      openHours: "จ-อา 08:00 - 22:00 น. (ขยายเวลาช่วงสอบ)",
      temporaryNotice: "ขยายเวลาช่วงสอบถึง 4 ทุ่ม",
    });

    const locs = await getLocationsWithOverrides();
    const lib = locs.buildings.find((b) => b.id === "loc-002");
    expect(lib?.openHours).toContain("22:00");

    await logQuery({
      query: "เช็กเวลาตึกสอบย่อย",
      role: "student",
      answered: false,
      cached: false,
    });

    const analytics = await getQueryAnalytics();
    expect(analytics.unansweredQueries.some((q) => q.query === "เช็กเวลาตึกสอบย่อย")).toBe(true);

    const task = await addStudentTask({
      title: "ส่งคำร้อง มจ.16",
      whereToSubmit: "อาคารอำนวย ยศสุข",
      deadlineText: "20 ธ.ค.",
      deadlineIso: "2026-12-20",
      checklist: ["กรอกแบบฟอร์ม", "ให้อาจารย์เซ็น"],
    });
    expect(task.completed).toBe(false);
    await toggleStudentTask(task.id);
    const tasks = await getStudentTasks();
    expect(tasks.find((t) => t.id === task.id)?.completed).toBe(true);

    const act = await addActivityRecord({
      title: "อบรม AI Campus",
      category: "ด้านวิชาการ",
      hours: 3,
      date: "2026-12-06",
    });
    expect(act.hours).toBe(3);
  });
});
