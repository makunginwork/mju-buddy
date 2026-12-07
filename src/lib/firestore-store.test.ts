import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { getFirestoreDbMock } = vi.hoisted(() => ({
  getFirestoreDbMock: vi.fn<() => unknown>(() => null),
}));

vi.mock("@/lib/firebase-admin", () => ({
  getFirestoreDb: () => getFirestoreDbMock(),
}));

import {
  addActivityRecord,
  addStudentTask,
  deleteStudentTask,
  getActivityRecords,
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

interface FakeDocRef {
  _colPath: string;
  _id: string;
  collection(subName: string): FakeCollectionRef;
  get(): Promise<{
    exists: boolean;
    id: string;
    data: () => Record<string, unknown> | undefined;
  }>;
  set(data: Record<string, unknown>, opts?: { merge?: boolean }): Promise<void>;
  update(partial: Record<string, unknown>): Promise<void>;
  delete(): Promise<void>;
}

interface FakeCollectionRef {
  _path: string;
  doc(id: string): FakeDocRef;
  limit(n: number): { get(): Promise<unknown> };
  orderBy(
    field: string,
    dir?: "asc" | "desc"
  ): { limit(n: number): { get(): Promise<unknown> } };
  get(): Promise<unknown>;
}

function createFakeFirestore() {
  const collections = new Map<string, Map<string, Record<string, unknown>>>();

  function getColStore(path: string) {
    let map = collections.get(path);
    if (!map) {
      map = new Map();
      collections.set(path, map);
    }
    return map;
  }

  function makeSnap(entries: Array<[string, Record<string, unknown>]>) {
    return {
      empty: entries.length === 0,
      docs: entries.map(([id, data]) => ({
        id,
        data: () => structuredClone(data),
      })),
    };
  }

  function makeCollectionRef(path: string): FakeCollectionRef {
    const colRef = {
      _path: path,
      doc(id: string) {
        return makeDocRef(`${path}/${id}`, path, id);
      },
      limit(n: number) {
        return {
          async get() {
            const entries = Array.from(getColStore(path).entries()).slice(0, n);
            return makeSnap(entries);
          },
        };
      },
      orderBy(field: string, dir: "asc" | "desc" = "asc") {
        return {
          limit(n: number) {
            return {
              async get() {
                const entries = Array.from(getColStore(path).entries())
                  .sort((a, b) => {
                    const av = String(a[1][field] ?? "");
                    const bv = String(b[1][field] ?? "");
                    return dir === "desc"
                      ? bv.localeCompare(av)
                      : av.localeCompare(bv);
                  })
                  .slice(0, n);
                return makeSnap(entries);
              },
            };
          },
        };
      },
      async get() {
        getCalls.push(path);
        return makeSnap(Array.from(getColStore(path).entries()));
      },
    };
    return colRef;
  }

  function makeDocRef(fullPath: string, colPath: string, id: string): FakeDocRef {
    return {
      _colPath: colPath,
      _id: id,
      collection(subName: string) {
        return makeCollectionRef(`${fullPath}/${subName}`);
      },
      async get() {
        const data = getColStore(colPath).get(id);
        return {
          exists: Boolean(data),
          id,
          data: () => (data ? structuredClone(data) : undefined),
        };
      },
      async set(data: Record<string, unknown>, opts?: { merge?: boolean }) {
        const store = getColStore(colPath);
        if (opts?.merge && store.has(id)) {
          store.set(id, { ...store.get(id), ...structuredClone(data) });
        } else {
          store.set(id, structuredClone(data));
        }
      },
      async update(partial: Record<string, unknown>) {
        const store = getColStore(colPath);
        const existing = store.get(id) ?? {};
        store.set(id, { ...existing, ...structuredClone(partial) });
      },
      async delete() {
        getColStore(colPath).delete(id);
      },
    };
  }

  const getCalls: string[] = [];

  const db = {
    collection(name: string) {
      return makeCollectionRef(name);
    },
    batch() {
      const ops: Array<() => Promise<void>> = [];
      return {
        set(
          ref: ReturnType<typeof makeDocRef>,
          data: Record<string, unknown>,
          opts?: { merge?: boolean }
        ) {
          ops.push(() => ref.set(data, opts));
        },
        async commit() {
          for (const op of ops) {
            await op();
          }
        },
      };
    },
  };

  return { db, getCalls, collections };
}

describe("Campus Firestore/Fallback Store", () => {
  beforeEach(() => {
    getFirestoreDbMock.mockReturnValue(null);
    resetMemoryStoreForTests();
  });

  afterEach(() => {
    vi.useRealTimers();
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
    expect(
      analytics.unansweredQueries.some((q) => q.query === "เช็กเวลาตึกสอบย่อย")
    ).toBe(true);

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

  it("isolates studentTasks & activities per sessionId and checks existence in deleteStudentTask", async () => {
    const tasksA1 = await getStudentTasks("session-a");
    const tasksB1 = await getStudentTasks("session-b");
    expect(tasksA1).toHaveLength(1);
    expect(tasksB1).toHaveLength(1);
    expect(tasksA1[0].id).toBe("task-seed-1");

    const addedA = await addStudentTask(
      { title: "งานเฉพาะ session-a" },
      "session-a"
    );
    await toggleStudentTask("task-seed-1", "session-a");

    const tasksA2 = await getStudentTasks("session-a");
    const tasksB2 = await getStudentTasks("session-b");
    expect(tasksA2.some((t) => t.id === addedA.id)).toBe(true);
    expect(tasksA2.find((t) => t.id === "task-seed-1")?.completed).toBe(true);
    expect(tasksB2.some((t) => t.id === addedA.id)).toBe(false);
    expect(tasksB2.find((t) => t.id === "task-seed-1")?.completed).toBe(false);

    // Cross-session delete must return false and leave session-a intact
    expect(await deleteStudentTask(addedA.id, "session-b")).toBe(false);
    expect(await deleteStudentTask("does-not-exist", "session-a")).toBe(false);

    // Deleting all tasks in session-a must not re-clone sample seed tasks
    expect(await deleteStudentTask(addedA.id, "session-a")).toBe(true);
    expect(await deleteStudentTask("task-seed-1", "session-a")).toBe(true);
    expect(await getStudentTasks("session-a")).toEqual([]);
    expect(await getStudentTasks("session-b")).toHaveLength(1);

    // Activities are also scoped per session
    await addActivityRecord(
      {
        title: "กิจกรรมของ A",
        category: "จิตอาสา",
        hours: 5,
        date: "2026-12-07",
      },
      "session-a"
    );
    const actsA = await getActivityRecords("session-a");
    const actsB = await getActivityRecords("session-b");
    expect(actsA.some((a) => a.title === "กิจกรรมของ A")).toBe(true);
    expect(actsB.some((a) => a.title === "กิจกรรมของ A")).toBe(false);
  });

  it("caps in-memory queryLogs to 100 entries on logQuery()", async () => {
    for (let i = 0; i < 125; i++) {
      await logQuery({
        query: `คำถามที่ ${i}`,
        role: "student",
        answered: true,
        cached: false,
      });
    }

    const analytics = await getQueryAnalytics();
    expect(analytics.totalQueries).toBe(100);
  });

  it("caches getLocationsWithOverrides (15s TTL, invalidated on updateBuildingOverride) and getVerifiedDocs (10s TTL)", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T10:00:00Z"));

    const fake = createFakeFirestore();
    getFirestoreDbMock.mockReturnValue(fake.db);

    // Locations cache: 15_000ms TTL
    await getLocationsWithOverrides();
    await getLocationsWithOverrides();
    expect(
      fake.getCalls.filter((p) => p === "location_overrides")
    ).toHaveLength(1);

    vi.advanceTimersByTime(14_999);
    await getLocationsWithOverrides();
    expect(
      fake.getCalls.filter((p) => p === "location_overrides")
    ).toHaveLength(1);

    vi.advanceTimersByTime(2);
    await getLocationsWithOverrides();
    expect(
      fake.getCalls.filter((p) => p === "location_overrides")
    ).toHaveLength(2);

    // updateBuildingOverride immediately invalidates locations cache
    await updateBuildingOverride("loc-001", {
      temporaryNotice: "ปิดปรับปรุงชั่วคราว",
    });
    const refreshedLocs = await getLocationsWithOverrides();
    expect(
      fake.getCalls.filter((p) => p === "location_overrides")
    ).toHaveLength(3);
    expect(
      refreshedLocs.buildings.find((b) => b.id === "loc-001")?.temporaryNotice
    ).toBe("ปิดปรับปรุงชั่วคราว");

    // Docs cache: 10_000ms TTL
    await getVerifiedDocs(new Date());
    const initialDocReads = fake.getCalls.filter(
      (p) => p === "knowledge_docs"
    ).length;

    vi.advanceTimersByTime(9_999);
    await getVerifiedDocs(new Date());
    expect(
      fake.getCalls.filter((p) => p === "knowledge_docs")
    ).toHaveLength(initialDocReads);

    vi.advanceTimersByTime(2);
    await getVerifiedDocs(new Date());
    expect(
      fake.getCalls.filter((p) => p === "knowledge_docs")
    ).toHaveLength(initialDocReads + 1);
  });

  it("isolates student sessions in Firestore subcollections without composite indexes", async () => {
    const fake = createFakeFirestore();
    getFirestoreDbMock.mockReturnValue(fake.db);

    const tasks1 = await getStudentTasks("fs-sess-1");
    expect(tasks1).toHaveLength(1);

    const added = await addStudentTask(
      { title: "Firestore Session 1 Task" },
      "fs-sess-1"
    );
    const tasks2 = await getStudentTasks("fs-sess-2");
    expect(tasks2.some((t) => t.id === added.id)).toBe(false);

    // Delete all tasks in fs-sess-1 and confirm samples are NOT re-cloned
    expect(await deleteStudentTask(added.id, "fs-sess-1")).toBe(true);
    expect(await deleteStudentTask("task-seed-1", "fs-sess-1")).toBe(true);
    expect(await getStudentTasks("fs-sess-1")).toEqual([]);
  });

  it("uses merge:true on cold updateBuildingOverride and caps in-memory sessions at 500", async () => {
    // 1. Verify updateBuildingOverride merges in Firestore on cold instances
    const fake = createFakeFirestore();
    await fake.db
      .collection("location_overrides")
      .doc("loc-001")
      .set({ openHours: "07:00 - 18:00 น." });
    getFirestoreDbMock.mockReturnValue(fake.db);

    await updateBuildingOverride("loc-001", {
      temporaryNotice: "ย้ายจุดบริการชั่วคราว",
    });
    const refreshed = await getLocationsWithOverrides();
    const loc1 = refreshed.buildings.find((b) => b.id === "loc-001");
    expect(loc1?.openHours).toBe("07:00 - 18:00 น.");
    expect(loc1?.temporaryNotice).toBe("ย้ายจุดบริการชั่วคราว");

    // 2. Verify in-memory student session maps evict oldest non-default sessions above 500
    getFirestoreDbMock.mockReturnValue(null);
    resetMemoryStoreForTests();

    const firstTask = await addStudentTask({ title: "Oldest Session Task" }, "sess-0");
    for (let i = 1; i <= 500; i++) {
      await getStudentTasks(`sess-${i}`);
    }
    const recentTask = await addStudentTask({ title: "Recent Session Task" }, "sess-500");

    // sess-0 should have been evicted so only freshly cloned seed tasks remain
    const sess0Tasks = await getStudentTasks("sess-0");
    expect(sess0Tasks.some((t) => t.id === firstTask.id)).toBe(false);

    // sess-500 was recently used and retains its custom task
    const sess500Tasks = await getStudentTasks("sess-500");
    expect(sess500Tasks.some((t) => t.id === recentTask.id)).toBe(true);
  });
});
