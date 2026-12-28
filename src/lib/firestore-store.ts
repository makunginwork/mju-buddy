import { getFirestoreDb } from "@/lib/firebase-admin";
import {
  getWorkspaceConfig,
  getWorkspaceInitialDocs,
  getWorkspaceInitialLocations,
  WORKSPACE_LIST,
} from "@/lib/workspaces";
import type {
  ActivityRecord,
  BuildingCategory,
  BuildingLocation,
  DomainZone,
  KnowledgeCategory,
  KnowledgeEntry,
  KnowledgeStatus,
  LocationsData,
  PendingSubmission,
  QueryLogItem,
  StudentTask,
  UserRole,
  WorkspaceId,
} from "@/types";

const BASE_KNOWLEDGE: KnowledgeEntry[] = WORKSPACE_LIST.flatMap((ws) =>
  getWorkspaceInitialDocs(ws.id)
);

const ALL_BASE_BUILDINGS: BuildingLocation[] = WORKSPACE_LIST.flatMap(
  (ws) => getWorkspaceInitialLocations(ws.id).buildings
);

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

const DOCS_CACHE_TTL_MS = 10_000;
const LOCATIONS_CACHE_TTL_MS = 15_000;
const MAX_MEMORY_QUERY_LOGS = 100;
const MAX_MEMORY_STUDENT_SESSIONS = 500;

interface MemoryState {
  docs: Map<string, KnowledgeEntry>;
  buildingOverrides: Map<string, Partial<BuildingLocation>>;
  customLocations: Map<string, BuildingLocation>;
  locationsCacheByWorkspace: Map<
    WorkspaceId,
    { data: LocationsData; syncedAt: number }
  >;
  queryLogs: QueryLogItem[];
  pendingSubmissions: Map<string, PendingSubmission>;
  studentTasksBySession: Map<string, Map<string, StudentTask>>;
  activitiesBySession: Map<string, Map<string, ActivityRecord>>;
  seededTaskSessions: Set<string>;
  seededActivitySessions: Set<string>;
  firestoreSeededTaskSessions: Set<string>;
  firestoreSeededActivitySessions: Set<string>;
  firestoreUnavailable: boolean;
  seededFirestore: boolean;
  lastDocsSyncMs: number;
}

const state: MemoryState = {
  docs: new Map(),
  buildingOverrides: new Map(),
  customLocations: new Map(),
  locationsCacheByWorkspace: new Map(),
  queryLogs: [],
  pendingSubmissions: new Map(),
  studentTasksBySession: new Map(),
  activitiesBySession: new Map(),
  seededTaskSessions: new Set(),
  seededActivitySessions: new Set(),
  firestoreSeededTaskSessions: new Set(),
  firestoreSeededActivitySessions: new Set(),
  firestoreUnavailable: false,
  seededFirestore: false,
  lastDocsSyncMs: 0,
};

function normalizeSessionId(sessionId?: string): string {
  const trimmed = typeof sessionId === "string" ? sessionId.trim() : "";
  if (!trimmed) return "default";
  const sanitized = trimmed.replace(/[^a-zA-Z0-9_-]/g, "_");
  if (
    !sanitized ||
    sanitized === "." ||
    sanitized === ".." ||
    /^__.*__$/.test(sanitized)
  ) {
    return "default";
  }
  return sanitized;
}

function evictOldestNonDefaultSession<T>(
  sessionMap: Map<string, Map<string, T>>,
  memorySeededSet: Set<string>,
  firestoreSeededSet: Set<string>
): void {
  if (sessionMap.size < MAX_MEMORY_STUDENT_SESSIONS) return;
  for (const key of sessionMap.keys()) {
    if (key === "default") continue;
    sessionMap.delete(key);
    memorySeededSet.delete(key);
    firestoreSeededSet.delete(key);
    if (sessionMap.size < MAX_MEMORY_STUDENT_SESSIONS) {
      break;
    }
  }
}

function cloneLocationsData(data: LocationsData): LocationsData {
  return {
    ...data,
    buildings: data.buildings.map((b) => ({ ...b })),
    ...(data.tramLines
      ? {
          tramLines: data.tramLines.map((line) => ({
            ...line,
            stops: line.stops.map((s) => ({
              ...s,
              ...(s.interchangeWith
                ? { interchangeWith: [...s.interchangeWith] }
                : {}),
            })),
            ...(line.path ? { path: line.path.map((p) => ({ ...p })) } : {}),
            ...(line.scheduleBands
              ? {
                  scheduleBands: line.scheduleBands.map((b) => ({
                    ...b,
                    ...(b.departures ? { departures: [...b.departures] } : {}),
                  })),
                }
              : {}),
          })),
        }
      : {}),
  };
}

function getOrInitSessionMap<T extends { id: string }>(
  sessionId: string,
  sessionMap: Map<string, Map<string, T>>,
  memorySeededSet: Set<string>,
  firestoreSeededSet: Set<string>,
  cloneSeeds: () => T[]
): Map<string, T> {
  const sid = normalizeSessionId(sessionId);
  let map = sessionMap.get(sid);
  if (map) {
    // Refresh insertion order for LRU session eviction
    sessionMap.delete(sid);
    sessionMap.set(sid, map);
  } else {
    evictOldestNonDefaultSession(
      sessionMap,
      memorySeededSet,
      firestoreSeededSet
    );
    map = new Map();
    sessionMap.set(sid, map);
  }
  if (!memorySeededSet.has(sid)) {
    for (const item of cloneSeeds()) {
      map.set(item.id, item);
    }
    memorySeededSet.add(sid);
  }
  return map;
}

function resolveSessionKey(
  sessionId: string,
  workspaceId: WorkspaceId = "mju_campus"
): string {
  const sid = normalizeSessionId(sessionId);
  return workspaceId === "mju_campus" ? sid : `${sid}__${workspaceId}`;
}

function getMemorySessionTasksMap(
  sessionId: string,
  workspaceId: WorkspaceId = "mju_campus"
): Map<string, StudentTask> {
  const key = resolveSessionKey(sessionId, workspaceId);
  const seeds =
    workspaceId === "mju_campus"
      ? INITIAL_STUDENT_TASKS
      : getWorkspaceConfig(workspaceId).starterTasks;
  return getOrInitSessionMap(
    key,
    state.studentTasksBySession,
    state.seededTaskSessions,
    state.firestoreSeededTaskSessions,
    () => seeds.map((t) => ({ ...t, checklist: [...t.checklist] }))
  );
}

function getMemorySessionActivitiesMap(
  sessionId: string,
  workspaceId: WorkspaceId = "mju_campus"
): Map<string, ActivityRecord> {
  const key = resolveSessionKey(sessionId, workspaceId);
  const seeds =
    workspaceId === "mju_campus"
      ? INITIAL_ACTIVITIES
      : getWorkspaceConfig(workspaceId).starterActivities;
  return getOrInitSessionMap(
    key,
    state.activitiesBySession,
    state.seededActivitySessions,
    state.firestoreSeededActivitySessions,
    () => seeds.map((a) => ({ ...a }))
  );
}

function initMemoryDefaults() {
  if (state.docs.size === 0) {
    for (const d of BASE_KNOWLEDGE) {
      state.docs.set(d.id, { ...d });
    }
  }
  if (state.queryLogs.length === 0) {
    state.queryLogs = INITIAL_QUERY_LOGS.slice(0, MAX_MEMORY_QUERY_LOGS);
  }
  getMemorySessionTasksMap("default");
  getMemorySessionActivitiesMap("default");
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
  state.customLocations.clear();
  state.locationsCacheByWorkspace.clear();
  state.queryLogs = [];
  state.pendingSubmissions.clear();
  state.studentTasksBySession.clear();
  state.activitiesBySession.clear();
  state.seededTaskSessions.clear();
  state.seededActivitySessions.clear();
  state.firestoreSeededTaskSessions.clear();
  state.firestoreSeededActivitySessions.clear();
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

export async function getAllPortalDocs(
  workspaceId: WorkspaceId = "mju_campus"
): Promise<KnowledgeEntry[]> {
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      const snap = await db.collection("knowledge_docs").get();
      const rows = snap.docs.map((d) => d.data() as KnowledgeEntry);
      if (rows.length > 0) {
        state.docs.clear();
        for (const r of rows) state.docs.set(r.id, r);
        state.lastDocsSyncMs = Date.now();
        return rows.filter(
          (doc) => (doc.workspaceId ?? "mju_campus") === workspaceId
        );
      }
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return Array.from(state.docs.values()).filter(
    (doc) => (doc.workspaceId ?? "mju_campus") === workspaceId
  );
}

export async function getVerifiedDocs(
  now: Date = new Date(),
  workspaceId: WorkspaceId = "mju_campus"
): Promise<KnowledgeEntry[]> {
  const cacheFresh = Date.now() - state.lastDocsSyncMs < DOCS_CACHE_TTL_MS;
  const docs =
    cacheFresh && state.docs.size > 0
      ? Array.from(state.docs.values()).filter(
          (doc) => (doc.workspaceId ?? "mju_campus") === workspaceId
        )
      : await getAllPortalDocs(workspaceId);
  return docs.filter((doc) => isDocActive(doc, now));
}

export async function upsertKnowledgeDoc(
  doc: KnowledgeEntry
): Promise<KnowledgeEntry> {
  const normalized: KnowledgeEntry = {
    ...doc,
    workspaceId: doc.workspaceId ?? "mju_campus",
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
  const existing = state.docs.get(id);
  if (!existing) {
    await getAllPortalDocs("mju_campus");
  }
  const target = state.docs.get(id);
  if (!target) return null;
  const updated: KnowledgeEntry = { ...target, status };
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

export async function getLocationsWithOverrides(
  workspaceId: WorkspaceId = "mju_campus"
): Promise<LocationsData> {
  const cached = state.locationsCacheByWorkspace.get(workspaceId);
  if (cached && Date.now() - cached.syncedAt < LOCATIONS_CACHE_TTL_MS) {
    return cloneLocationsData(cached.data);
  }

  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      const [overrideSnap, customSnap] = await Promise.all([
        db.collection("location_overrides").get(),
        db.collection("custom_locations").get(),
      ]);
      state.buildingOverrides.clear();
      for (const doc of overrideSnap.docs) {
        state.buildingOverrides.set(
          doc.id,
          doc.data() as Partial<BuildingLocation>
        );
      }
      for (const doc of customSnap.docs) {
        const loc = doc.data() as BuildingLocation;
        state.customLocations.set(loc.id, loc);
      }
    } catch (err) {
      markFirestoreError(err);
    }
  }

  const baseData = getWorkspaceInitialLocations(workspaceId);
  const customForWorkspace = Array.from(state.customLocations.values()).filter(
    (loc) => (loc.workspaceId ?? "mju_campus") === workspaceId
  );

  const resolved: LocationsData = {
    ...baseData,
    buildings: [...baseData.buildings, ...customForWorkspace].map((b) => ({
      ...b,
      ...(state.buildingOverrides.get(b.id) ?? {}),
    })),
  };
  state.locationsCacheByWorkspace.set(workspaceId, {
    data: resolved,
    syncedAt: Date.now(),
  });
  return cloneLocationsData(resolved);
}

export async function addCustomLocation(
  input: {
    name: string;
    nameEn?: string;
    nameZh?: string;
    category: BuildingCategory;
    zone?: DomainZone;
    lat: number;
    lng: number;
    openHours: string;
    openHoursEn?: string;
    openHoursZh?: string;
    phone?: string;
    description?: string;
    descriptionEn?: string;
    descriptionZh?: string;
  },
  workspaceId: WorkspaceId = "mju_campus"
): Promise<BuildingLocation> {
  const created: BuildingLocation = {
    id: `loc-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    workspaceId,
    zone: input.zone === "campus" ? "campus" : "external",
    name: input.name.trim(),
    nameEn: input.nameEn?.trim() || input.name.trim(),
    nameZh: input.nameZh?.trim() || input.name.trim(),
    aliases: [input.name.trim()],
    category: input.category,
    lat: input.lat,
    lng: input.lng,
    openHours: input.openHours.trim(),
    openHoursEn: input.openHoursEn?.trim() || input.openHours.trim(),
    openHoursZh: input.openHoursZh?.trim() || input.openHours.trim(),
    phone: input.phone?.trim() || "-",
    description: input.description?.trim() || "",
    descriptionEn: input.descriptionEn?.trim() || input.description?.trim() || "",
    descriptionZh: input.descriptionZh?.trim() || input.description?.trim() || "",
  };

  state.customLocations.set(created.id, created);
  state.locationsCacheByWorkspace.delete(workspaceId);

  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await db.collection("custom_locations").doc(created.id).set(created);
    } catch (err) {
      markFirestoreError(err);
    }
  }

  return { ...created, aliases: [...created.aliases] };
}

export async function updateBuildingOverride(
  buildingId: string,
  override: Partial<Pick<BuildingLocation, "openHours" | "phone" | "temporaryNotice">>
): Promise<BuildingLocation | null> {
  const base =
    ALL_BASE_BUILDINGS.find((b) => b.id === buildingId) ??
    state.customLocations.get(buildingId);
  if (!base) return null;

  const merged = {
    ...(state.buildingOverrides.get(buildingId) ?? {}),
    ...override,
  };
  state.buildingOverrides.set(buildingId, merged);
  state.locationsCacheByWorkspace.clear();

  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await db
        .collection("location_overrides")
        .doc(buildingId)
        .set(merged, { merge: true });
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
  if (state.queryLogs.length > MAX_MEMORY_QUERY_LOGS) {
    state.queryLogs.length = MAX_MEMORY_QUERY_LOGS;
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

async function ensureFirestoreSessionSeeded(
  db: NonNullable<ReturnType<typeof getFirestoreDb>>,
  sessionId: string,
  kind: "tasks" | "activities"
): Promise<void> {
  const seededSet =
    kind === "tasks"
      ? state.firestoreSeededTaskSessions
      : state.firestoreSeededActivitySessions;
  if (seededSet.has(sessionId)) return;

  const sessionRef = db.collection("student_sessions").doc(sessionId);
  const metaSnap = await sessionRef.get();
  const meta = metaSnap.data() as
    | { tasksSeeded?: boolean; activitiesSeeded?: boolean }
    | undefined;
  const flagKey = kind === "tasks" ? "tasksSeeded" : "activitiesSeeded";

  if (!metaSnap.exists || !meta?.[flagKey]) {
    const colName = kind === "tasks" ? "tasks" : "activities";
    const subCol = sessionRef.collection(colName);
    const existingSnap = await subCol.limit(1).get();
    const batch = db.batch();

    if (existingSnap.empty) {
      if (kind === "tasks") {
        for (const t of INITIAL_STUDENT_TASKS) {
          batch.set(subCol.doc(t.id), { ...t, checklist: [...t.checklist] });
        }
      } else {
        for (const a of INITIAL_ACTIVITIES) {
          batch.set(subCol.doc(a.id), { ...a });
        }
      }
    }

    batch.set(
      sessionRef,
      { [flagKey]: true, updatedAt: new Date().toISOString() },
      { merge: true }
    );
    await batch.commit();
  }

  seededSet.add(sessionId);
}

export async function getStudentTasks(
  sessionId: string = "default",
  workspaceId: WorkspaceId = "mju_campus"
): Promise<StudentTask[]> {
  const sid = resolveSessionKey(sessionId, workspaceId);
  const sessionMap = getMemorySessionTasksMap(sessionId, workspaceId);
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await ensureFirestoreSessionSeeded(db, sid, "tasks");
      const snap = await db
        .collection("student_sessions")
        .doc(sid)
        .collection("tasks")
        .get();
      sessionMap.clear();
      for (const doc of snap.docs) {
        const t = doc.data() as StudentTask;
        sessionMap.set(t.id, t);
      }
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return Array.from(sessionMap.values())
    .map((t) => ({ ...t, checklist: [...t.checklist] }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addStudentTask(
  input: {
    title: string;
    whereToSubmit?: string;
    deadlineText?: string;
    deadlineIso?: string | null;
    checklist?: string[];
  },
  sessionId: string = "default"
): Promise<StudentTask> {
  const sid = normalizeSessionId(sessionId);
  const sessionMap = getMemorySessionTasksMap(sid);
  const task: StudentTask = {
    id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: input.title.trim(),
    whereToSubmit: input.whereToSubmit?.trim(),
    deadlineText: input.deadlineText?.trim(),
    deadlineIso: input.deadlineIso ?? null,
    checklist: input.checklist ? [...input.checklist] : [],
    completed: false,
    createdAt: new Date().toISOString(),
  };

  sessionMap.set(task.id, task);
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await ensureFirestoreSessionSeeded(db, sid, "tasks");
      await db
        .collection("student_sessions")
        .doc(sid)
        .collection("tasks")
        .doc(task.id)
        .set(task);
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return { ...task, checklist: [...task.checklist] };
}

export async function toggleStudentTask(
  id: string,
  sessionId: string = "default"
): Promise<StudentTask | null> {
  const sid = normalizeSessionId(sessionId);
  await getStudentTasks(sid);
  const sessionMap = getMemorySessionTasksMap(sid);
  const task = sessionMap.get(id);
  if (!task) return null;
  const updated: StudentTask = {
    ...task,
    checklist: [...task.checklist],
    completed: !task.completed,
  };
  sessionMap.set(id, updated);

  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await db
        .collection("student_sessions")
        .doc(sid)
        .collection("tasks")
        .doc(id)
        .update({ completed: updated.completed });
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return { ...updated, checklist: [...updated.checklist] };
}

export async function deleteStudentTask(
  id: string,
  sessionId: string = "default"
): Promise<boolean> {
  const sid = normalizeSessionId(sessionId);
  const existing = await getStudentTasks(sid);
  if (!existing.some((t) => t.id === id)) {
    return false;
  }

  const sessionMap = getMemorySessionTasksMap(sid);
  sessionMap.delete(id);
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await db
        .collection("student_sessions")
        .doc(sid)
        .collection("tasks")
        .doc(id)
        .delete();
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return true;
}

export async function getActivityRecords(
  sessionId: string = "default"
): Promise<ActivityRecord[]> {
  const sid = normalizeSessionId(sessionId);
  const sessionMap = getMemorySessionActivitiesMap(sid);
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await ensureFirestoreSessionSeeded(db, sid, "activities");
      const snap = await db
        .collection("student_sessions")
        .doc(sid)
        .collection("activities")
        .get();
      sessionMap.clear();
      for (const doc of snap.docs) {
        const item = doc.data() as ActivityRecord;
        sessionMap.set(item.id, item);
      }
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return Array.from(sessionMap.values())
    .map((a) => ({ ...a }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export async function addActivityRecord(
  input: {
    title: string;
    category: string;
    hours: number;
    date: string;
  },
  sessionId: string = "default"
): Promise<ActivityRecord> {
  const sid = normalizeSessionId(sessionId);
  const sessionMap = getMemorySessionActivitiesMap(sid);
  const rawHours = Number(input.hours);
  const safeHours =
    Number.isFinite(rawHours) && rawHours > 0 ? Math.min(24, rawHours) : 1;

  const record: ActivityRecord = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: input.title.trim(),
    category: input.category.trim() || "ด้านกิจกรรมเสริมหลักสูตร",
    hours: safeHours,
    date: input.date || new Date().toISOString().slice(0, 10),
    createdAt: new Date().toISOString(),
  };

  sessionMap.set(record.id, record);
  const db = await ensureFirestoreSeeded();
  if (db) {
    try {
      await ensureFirestoreSessionSeeded(db, sid, "activities");
      await db
        .collection("student_sessions")
        .doc(sid)
        .collection("activities")
        .doc(record.id)
        .set(record);
    } catch (err) {
      markFirestoreError(err);
    }
  }
  return { ...record };
}

export function isFirestoreConfigured(): boolean {
  return Boolean(getActiveFirestore());
}
