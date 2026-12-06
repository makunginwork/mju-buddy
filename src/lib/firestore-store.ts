import baseKnowledgeJson from "@/data/mju_knowledge.json";
import baseLocationsJson from "@/data/mju_locations.json";
import { getFirestoreDb } from "@/lib/firebase-admin";
import type {
  ActivityRecord,
  BuildingLocation,
  KnowledgeCategory,
  KnowledgeEntry,
  KnowledgeStatus,
  LocationsData,
  PendingSubmission,
  QueryLogItem,
  StudentTask,
  UserRole,
} from "@/types";

const BASE_KNOWLEDGE = (baseKnowledgeJson as KnowledgeEntry[]).map((doc) => ({
  ...doc,
  status: doc.status ?? ("verified" as KnowledgeStatus),
  sourceType: doc.sourceType ?? ("official" as const),
  expiresAt: doc.expiresAt ?? null,
}));

const BASE_LOCATIONS = baseLocationsJson as LocationsData;

const INITIAL_QUERY_LOGS: QueryLogItem[] = [
  {
    id: "qlog-1",
    query: "ปฏิทินลงทะเบียน และเพิ่ม-ถอน มจ.16 ทำยังไง?",
    role: "student",
    answered: true,
    cached: false,
    createdAt: "2026-12-06T09:15:00+07:00",
  },
  {
    id: "qlog-2",
    query: "ระบบ MJU ERP และเบิกจ่ายกองคลังเข้าที่ไหน?",
    role: "staff",
    answered: true,
    cached: true,
    createdAt: "2026-12-06T10:30:00+07:00",
  },
  {
    id: "qlog-3",
    query: "ตารางสอบปลายภาคคณะวิทยาศาสตร์ออกวันไหน",
    role: "student",
    answered: false,
    cached: false,
    createdAt: "2026-12-06T11:20:00+07:00",
  },
  {
    id: "qlog-4",
    query: "จุดจอดรถงานเกษตรแม่โจ้ปีนี้จอดตรงไหนได้บ้าง",
    role: "visitor",
    answered: true,
    cached: false,
    createdAt: "2026-12-06T13:45:00+07:00",
  },
  {
    id: "qlog-5",
    query: "ขั้นตอนขอหนังสือรับรองจบการศึกษาออนไลน์ใช้เวลากี่วัน",
    role: "student",
    answered: false,
    cached: false,
    createdAt: "2026-12-06T14:10:00+07:00",
  },
];

const INITIAL_STUDENT_TASKS: StudentTask[] = [
  {
    id: "task-seed-1",
    title: "ยื่นคำร้องขอเพิ่ม-ถอนรายวิชา (มจ.16)",
    whereToSubmit: "เคาน์เตอร์บริการ อาคารอำนวย ยศสุข",
    deadlineText: "ภายใน 20 ธ.ค. 2569 เวลา 16:30 น.",
    deadlineIso: "2026-12-20",
    checklist: [
      "กรอกแบบฟอร์ม มจ.16 ให้ครบถ้วน",
      "ขออาจารย์ที่ปรึกษาลงนามรับรอง",
      "แนบสำเนาบัตรนักศึกษาแล้วยื่นที่อาคารอำนวย ยศสุข",
    ],
    completed: false,
    createdAt: "2026-12-06T08:00:00+07:00",
  },
];

const INITIAL_ACTIVITIES: ActivityRecord[] = [
  {
    id: "act-seed-1",
    title: "ปฐมนิเทศนักศึกษาใหม่ ม.แม่โจ้",
    category: "ด้านพัฒนาบุคลิกภาพ",
    hours: 6,
    date: "2026-06-15",
    createdAt: "2026-06-15T09:00:00+07:00",
  },
  {
    id: "act-seed-2",
    title: "อบรม AI Literacy & Gemini Workshop",
    category: "ด้านวิชาการและทักษะอาชีพ",
    hours: 4,
    date: "2026-11-20",
    createdAt: "2026-11-20T13:00:00+07:00",
  },
];

const INITIAL_PENDING_SUBMISSIONS: PendingSubmission[] = [
  {
    id: "sub-seed-1",
    title: "กิจกรรมจิตอาสาทำความสะอาดสวนเกษตรแม่โจ้",
    category: "activity",
    content:
      "ชมรมอนุรักษ์สิ่งแวดล้อมรับสมัครนักศึกษาร่วมกิจกรรมบำเพ็ญประโยชน์ วันเสาร์ เวลา 08:30 - 12:00 น. รับชั่วโมงกิจกรรม 4 ชั่วโมง ลงทะเบียนหน้าลานอาคารเรียนรวม 80 ปี",
    submitterName: "ตัวแทนชมรมอนุรักษ์ ม.แม่โจ้",
    submitterRole: "student",
    expiresAt: "2026-12-28",
    status: "pending",
    createdAt: "2026-12-06T12:00:00+07:00",
  },
];

interface MemoryState {
  docs: Map<string, KnowledgeEntry>;
  buildingOverrides: Map<string, Partial<BuildingLocation>>;
  queryLogs: QueryLogItem[];
  pendingSubmissions: Map<string, PendingSubmission>;
  studentTasks: Map<string, StudentTask>;
  activities: Map<string, ActivityRecord>;
  firestoreUnavailable: boolean;
  seededFirestore: boolean;
  lastDocsSyncMs: number;
}

const state: MemoryState = {
  docs: new Map(),
  buildingOverrides: new Map(),
  queryLogs: [],
  pendingSubmissions: new Map(),
  studentTasks: new Map(),
  activities: new Map(),
  firestoreUnavailable: false,
  seededFirestore: false,
  lastDocsSyncMs: 0,
};

function initMemoryDefaults() {
  if (state.docs.size === 0) {
    for (const d of BASE_KNOWLEDGE) {
      state.docs.set(d.id, { ...d });
    }
  }
  if (state.queryLogs.length === 0) {
    state.queryLogs = [...INITIAL_QUERY_LOGS];
  }
  if (state.studentTasks.size === 0) {
    for (const t of INITIAL_STUDENT_TASKS) {
      state.studentTasks.set(t.id, { ...t });
    }
  }
  if (state.activities.size === 0) {
    for (const a of INITIAL_ACTIVITIES) {
      state.activities.set(a.id, { ...a });
    }
  }
  if (state.pendingSubmissions.size === 0) {
    for (const s of INITIAL_PENDING_SUBMISSIONS) {
      state.pendingSubmissions.set(s.id, { ...s });
    }
  }
}

initMemoryDefaults();

export function resetMemoryStoreForTests(): void {
  state.docs.clear();
  state.buildingOverrides.clear();
  state.queryLogs = [];
  state.pendingSubmissions.clear();
  state.studentTasks.clear();
  state.activities.clear();
  state.firestoreUnavailable = false;
  state.seededFirestore = false;
  state.lastDocsSyncMs = 0;
  initMemoryDefaults();
}

function getActiveFirestore() {
  if (state.firestoreUnavailable) return null;
  return getFirestoreDb();
}

function markFirestoreError(err: unknown) {
  console.warn("[firestore-store] Falling back to in-memory store:", err);
  state.firestoreUnavailable = true;
}

async function ensureFirestoreSeeded(): Promise<ReturnType<typeof getFirestoreDb>> {
  const db = getActiveFirestore();
  if (!db) return null;
  if (state.seededFirestore) return db;

  try {
    const docsSnap = await db.collection("knowledge_docs").limit(1).get();
    if (docsSnap.empty) {
      const batch = db.batch();
      for (const doc of BASE_KNOWLEDGE) {
        batch.set(db.collection("knowledge_docs").doc(doc.id), doc);
      }
      for (const q of INITIAL_QUERY_LOGS) {
        batch.set(db.collection("query_logs").doc(q.id), q);
      }
      for (const t of INITIAL_STUDENT_TASKS) {
        batch.set(db.collection("student_tasks").doc(t.id), t);
      }
      for (const a of INITIAL_ACTIVITIES) {
        batch.set(db.collection("activity_records").doc(a.id), a);
      }
      for (const s of INITIAL_PENDING_SUBMISSIONS) {
        batch.set(db.collection("pending_submissions").doc(s.id), s);
      }
      await batch.commit();
    }
    state.seededFirestore = true;
    return db;
  } catch (err) {
    markFirestoreError(err);
    return null;
  }
}

export function isDocActive(doc: KnowledgeEntry, now: Date = new Date()): boolean {
  if ((doc.status ?? "verified") !== "verified") return false;
  if (!doc.expiresAt) return true;
  const expiryTime = Date.parse(
    /^\d{4}-\d{2}-\d{2}$/.test(doc.expiresAt)
      ? `${doc.expiresAt}T23:59:59+07:00`
      : doc.expiresAt
  );
  if (Number.isNaN(expiryTime)) return true;
  return expiryTime >= now.getTime();
}

export async function getAllPortalDocs(): Promise<KnowledgeEntry[]> {
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      const snap = await db.collection("knowledge_docs").get();
      const rows = snap.docs.map((d) => d.data() as KnowledgeEntry);
      if (rows.length > 0) {
        state.docs.clear();
        for (const r of rows) state.docs.set(r.id, r);
        state.lastDocsSyncMs = Date.now();
        return rows;
      }
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return Array.from(state.docs.values());
}

export async function getVerifiedDocs(
  now: Date = new Date()
): Promise<KnowledgeEntry[]> {
  const cacheFresh = Date.now() - state.lastDocsSyncMs < 60_000;
  const docs =
    cacheFresh && state.docs.size > 0
      ? Array.from(state.docs.values())
      : await getAllPortalDocs();
  return docs.filter((doc) => isDocActive(doc, now));
}

export async function upsertKnowledgeDoc(
  doc: KnowledgeEntry
): Promise<KnowledgeEntry> {
  const normalized: KnowledgeEntry = {
    ...doc,
    status: doc.status ?? "verified",
    sourceType: doc.sourceType ?? "official",
    expiresAt: doc.expiresAt ?? null,
    createdAt: doc.createdAt ?? new Date().toISOString(),
  };

  state.docs.set(normalized.id, normalized);
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await db.collection("knowledge_docs").doc(normalized.id).set(normalized);
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return normalized;
}

export async function updateDocStatus(
  id: string,
  status: KnowledgeStatus
): Promise<KnowledgeEntry | null> {
  await getAllPortalDocs();
  const existing = state.docs.get(id);
  if (!existing) return null;
  const updated: KnowledgeEntry = { ...existing, status };
  state.docs.set(id, updated);

  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await db.collection("knowledge_docs").doc(id).update({ status });
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return updated;
}

export async function getLocationsWithOverrides(): Promise<LocationsData> {
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      const snap = await db.collection("location_overrides").get();
      state.buildingOverrides.clear();
      for (const doc of snap.docs) {
        state.buildingOverrides.set(
          doc.id,
          doc.data() as Partial<BuildingLocation>
        );
      }
    } catch (err) {
      markFirestoreError(err);
    }
  }

  return {
    ...BASE_LOCATIONS,
    buildings: BASE_LOCATIONS.buildings.map((b) => ({
      ...b,
      ...(state.buildingOverrides.get(b.id) ?? {}),
    })),
  };
}

export async function updateBuildingOverride(
  buildingId: string,
  override: Partial<Pick<BuildingLocation, "openHours" | "phone" | "temporaryNotice">>
): Promise<BuildingLocation | null> {
  const base = BASE_LOCATIONS.buildings.find((b) => b.id === buildingId);
  if (!base) return null;

  const merged = {
    ...(state.buildingOverrides.get(buildingId) ?? {}),
    ...override,
  };
  state.buildingOverrides.set(buildingId, merged);

  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await db.collection("location_overrides").doc(buildingId).set(merged);
    } catch (err) {
      markFirestoreError(err);
    }
  }

  return { ...base, ...merged };
}

export async function logQuery(input: {
  query: string;
  role: UserRole;
  answered: boolean;
  cached: boolean;
}): Promise<QueryLogItem> {
  const item: QueryLogItem = {
    id: `qlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    query: input.query,
    role: input.role,
    answered: input.answered,
    cached: input.cached,
    createdAt: new Date().toISOString(),
  };

  state.queryLogs.unshift(item);
  if (state.queryLogs.length > 200) {
    state.queryLogs.length = 200;
  }

  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await db.collection("query_logs").doc(item.id).set(item);
    } catch (err) {
      markFirestoreError(err);
    }
  }

  return item;
}

export async function getQueryAnalytics(): Promise<{
  totalQueries: number;
  answeredRate: number;
  cacheHitRate: number;
  topQueries: Array<{ query: string; count: number }>;
  unansweredQueries: QueryLogItem[];
}> {
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      const snap = await db
        .collection("query_logs")
        .orderBy("createdAt", "desc")
        .limit(100)
        .get();
      if (!snap.empty) {
        state.queryLogs = snap.docs.map((d) => d.data() as QueryLogItem);
      }
    } catch (err) {
      markFirestoreError(err);
    }
  }

  const logs = state.queryLogs;
  const totalQueries = logs.length;
  const answeredCount = logs.filter((l) => l.answered).length;
  const cachedCount = logs.filter((l) => l.cached).length;

  const counts = new Map<string, number>();
  for (const l of logs) {
    const key = l.query.trim();
    if (!key) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const topQueries = Array.from(counts.entries())
    .map(([query, count]) => ({ query, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const unansweredQueries = logs.filter((l) => !l.answered).slice(0, 10);

  return {
    totalQueries,
    answeredRate:
      totalQueries > 0 ? Math.round((answeredCount / totalQueries) * 100) : 100,
    cacheHitRate:
      totalQueries > 0 ? Math.round((cachedCount / totalQueries) * 100) : 0,
    topQueries,
    unansweredQueries,
  };
}

export async function getPendingSubmissions(): Promise<PendingSubmission[]> {
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      const snap = await db.collection("pending_submissions").get();
      if (!snap.empty) {
        state.pendingSubmissions.clear();
        for (const doc of snap.docs) {
          const item = doc.data() as PendingSubmission;
          state.pendingSubmissions.set(item.id, item);
        }
      }
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return Array.from(state.pendingSubmissions.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export async function submitPendingNotice(input: {
  title: string;
  category: KnowledgeCategory;
  content: string;
  submitterName: string;
  submitterRole: "student" | "staff";
  expiresAt?: string | null;
}): Promise<PendingSubmission> {
  const item: PendingSubmission = {
    id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: input.title.trim(),
    category: input.category,
    content: input.content.trim(),
    submitterName: input.submitterName.trim() || "ตัวแทนนักศึกษา",
    submitterRole: input.submitterRole,
    expiresAt: input.expiresAt ?? null,
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  state.pendingSubmissions.set(item.id, item);
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await db.collection("pending_submissions").doc(item.id).set(item);
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return item;
}

export async function reviewSubmission(
  id: string,
  decision: "approved" | "rejected"
): Promise<PendingSubmission | null> {
  await getPendingSubmissions();
  const sub = state.pendingSubmissions.get(id);
  if (!sub) return null;

  const updated: PendingSubmission = { ...sub, status: decision };
  state.pendingSubmissions.set(id, updated);

  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await db
        .collection("pending_submissions")
        .doc(id)
        .update({ status: decision });
    } catch (err) {
      markFirestoreError(err);
    }
  }

  if (decision === "approved") {
    const keywords = sub.title
      .split(/\s+/)
      .map((w) => w.trim())
      .filter((w) => w.length >= 2);
    await upsertKnowledgeDoc({
      id: `doc-sub-${sub.id}`,
      category: sub.category,
      roles: ["student", "staff", "visitor"],
      title: sub.title,
      content: sub.content,
      source: `ประกาศผ่านการรับรอง (${sub.submitterName})`,
      sourceUrl: "https://www.mju.ac.th",
      keywords: keywords.length > 0 ? keywords : [sub.title],
      status: "verified",
      sourceType: "community",
      expiresAt: sub.expiresAt ?? null,
    });
  }

  return updated;
}

export async function getStudentTasks(): Promise<StudentTask[]> {
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      const snap = await db.collection("student_tasks").get();
      if (!snap.empty) {
        state.studentTasks.clear();
        for (const doc of snap.docs) {
          const t = doc.data() as StudentTask;
          state.studentTasks.set(t.id, t);
        }
      }
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return Array.from(state.studentTasks.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export async function addStudentTask(input: {
  title: string;
  whereToSubmit?: string;
  deadlineText?: string;
  deadlineIso?: string | null;
  checklist?: string[];
}): Promise<StudentTask> {
  const task: StudentTask = {
    id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: input.title.trim(),
    whereToSubmit: input.whereToSubmit?.trim(),
    deadlineText: input.deadlineText?.trim(),
    deadlineIso: input.deadlineIso ?? null,
    checklist: input.checklist ?? [],
    completed: false,
    createdAt: new Date().toISOString(),
  };

  state.studentTasks.set(task.id, task);
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await db.collection("student_tasks").doc(task.id).set(task);
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return task;
}

export async function toggleStudentTask(id: string): Promise<StudentTask | null> {
  await getStudentTasks();
  const task = state.studentTasks.get(id);
  if (!task) return null;
  const updated: StudentTask = { ...task, completed: !task.completed };
  state.studentTasks.set(id, updated);

  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await db
        .collection("student_tasks")
        .doc(id)
        .update({ completed: updated.completed });
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return updated;
}

export async function deleteStudentTask(id: string): Promise<boolean> {
  state.studentTasks.delete(id);
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await db.collection("student_tasks").doc(id).delete();
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return true;
}

export async function getActivityRecords(): Promise<ActivityRecord[]> {
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      const snap = await db.collection("activity_records").get();
      if (!snap.empty) {
        state.activities.clear();
        for (const doc of snap.docs) {
          const item = doc.data() as ActivityRecord;
          state.activities.set(item.id, item);
        }
      }
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return Array.from(state.activities.values()).sort((a, b) =>
    b.date.localeCompare(a.date)
  );
}

export async function addActivityRecord(input: {
  title: string;
  category: string;
  hours: number;
  date: string;
}): Promise<ActivityRecord> {
  const record: ActivityRecord = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: input.title.trim(),
    category: input.category.trim() || "ด้านกิจกรรมเสริมหลักสูตร",
    hours: Math.max(0.5, Number(input.hours) || 1),
    date: input.date || new Date().toISOString().slice(0, 10),
    createdAt: new Date().toISOString(),
  };

  state.activities.set(record.id, record);
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await db.collection("activity_records").doc(record.id).set(record);
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return record;
}

export function isFirestoreConfigured(): boolean {
  return Boolean(getActiveFirestore());
}
