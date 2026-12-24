import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getClientIp, portalWriteRateLimiter } from "@/lib/cache-ratelimit";
import { isValidWorkspaceId } from "@/lib/workspaces";
import type {
  BuildingCategory,
  DomainZone,
  KnowledgeCategory,
  KnowledgeStatus,
  UserRole,
  WorkspaceId,
} from "@/types";

export const STUDENT_SESSION_COOKIE = "localops_sid";
export const STUDENT_SESSION_MAX_AGE = 2592000; // 30 days
const DEFAULT_SOURCE_URL = "https://www.mju.ac.th";

export const PORTAL_LIMITS = {
  ID_MAX: 120,
  TITLE_MAX: 140,
  CONTENT_MAX: 2500,
  SOURCE_MAX: 120,
  SOURCE_URL_MAX: 500,
  OPEN_HOURS_MAX: 120,
  PHONE_MAX: 60,
  TEMPORARY_NOTICE_MAX: 300,
  KEYWORDS_MAX_ITEMS: 12,
  KEYWORD_MAX_LEN: 60,
  EXPIRES_AT_MAX: 40,
  WHERE_TO_SUBMIT_MAX: 140,
  DEADLINE_TEXT_MAX: 120,
  CHECKLIST_MAX_ITEMS: 12,
  CHECKLIST_ITEM_MAX: 140,
  ACTIVITY_CATEGORY_MAX: 80,
  SUBMITTER_NAME_MAX: 100,
  ACTIVITY_HOURS_MAX: 24,
} as const;

export const VALID_KNOWLEDGE_CATEGORIES = new Set<KnowledgeCategory>([
  "academic",
  "activity",
  "scholarship",
  "transport",
  "campus",
  "staff",
  "visitor",
  "health",
  "shop",
  "tourism",
]);

export const VALID_BUILDING_CATEGORIES = new Set<BuildingCategory>([
  "office",
  "academic",
  "library",
  "food",
  "health",
  "sports",
  "event",
  "shop",
  "tourism",
]);

export const VALID_DOMAIN_ZONES = new Set<DomainZone>(["campus", "external"]);
export const VALID_USER_ROLES = new Set<UserRole>(["student", "staff", "visitor"]);
export const VALID_KNOWLEDGE_STATUSES = new Set<KnowledgeStatus>([
  "verified",
  "pending",
  "expired",
]);

const VALID_REVIEW_DECISIONS = new Set<"approved" | "rejected">([
  "approved",
  "rejected",
]);

const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-](?:[a-zA-Z0-9._-]*[a-zA-Z0-9_-])?$/;
const FIRESTORE_RESERVED_ID_PATTERN = /^__.*__$/;
const SAFE_SESSION_ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;
const ISO_DATE_PREFIX_PATTERN = /^\d{4}-\d{2}-\d{2}(?:$|[T\s])/;

export type StaffAuthMode = "token-protected" | "demo-open";

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export interface StudentSessionContext {
  sessionId: string;
  isNew: boolean;
}

export function getStaffAuthMode(): StaffAuthMode {
  return process.env.STAFF_ADMIN_SECRET?.trim() ? "token-protected" : "demo-open";
}

function timingSafeSecretEqual(a: string, b: string): boolean {
  const digestA = createHash("sha256").update(a, "utf8").digest();
  const digestB = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(digestA, digestB);
}

/**
 * Verifies staff write requests when STAFF_ADMIN_SECRET is configured.
 * Supports `x-staff-secret` or `Authorization: Bearer <secret>`.
 */
export function verifyStaffAuth(
  request: Request
): { ok: true } | { ok: false; response: NextResponse } {
  const expected = process.env.STAFF_ADMIN_SECRET?.trim();
  if (!expected) {
    return { ok: true };
  }

  const headerSecret = request.headers.get("x-staff-secret")?.trim() ?? "";
  const authHeader = request.headers.get("authorization")?.trim() ?? "";
  const bearerMatch = /^Bearer\s+(.+)$/i.exec(authHeader);
  const bearerSecret = bearerMatch?.[1]?.trim() ?? "";
  const provided = headerSecret || bearerSecret;

  if (!provided || !timingSafeSecretEqual(provided, expected)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unauthorized: invalid or missing staff credentials" },
        { status: 401 }
      ),
    };
  }

  return { ok: true };
}

/**
 * Enforces per-IP write rate limiting (30 requests/min) for portal mutation routes.
 */
export function enforcePortalWriteRateLimit(
  request: Request,
  scope: "staff" | "student"
): NextResponse | null {
  const ip = getClientIp(request);
  const result = portalWriteRateLimiter.check(`${scope}:${ip}`);
  if (result.allowed) {
    return null;
  }

  return NextResponse.json(
    {
      error: `มีคำขอจำนวนมากเกินกำหนด กรุณารออีก ${result.retryAfterSeconds} วินาที`,
    },
    {
      status: 429,
      headers: { "Retry-After": String(result.retryAfterSeconds) },
    }
  );
}

function parseCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    if (key !== name) continue;
    const rawValue = part.slice(eqIndex + 1).trim();
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }
  return null;
}

/**
 * Reads `localops_sid` from the Cookie header or generates a new UUID session ID.
 */
export function getOrCreateStudentSession(request: Request): StudentSessionContext {
  const existing = parseCookieValue(
    request.headers.get("cookie"),
    STUDENT_SESSION_COOKIE
  );
  if (
    existing &&
    existing !== "default" &&
    SAFE_SESSION_ID_PATTERN.test(existing) &&
    !FIRESTORE_RESERVED_ID_PATTERN.test(existing)
  ) {
    return { sessionId: existing, isNew: false };
  }
  return { sessionId: randomUUID(), isNew: true };
}

export function buildStudentSessionCookieHeader(sessionId: string): string {
  return `${STUDENT_SESSION_COOKIE}=${sessionId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${STUDENT_SESSION_MAX_AGE}`;
}

export function attachStudentSessionCookie<T extends Response>(
  response: T,
  session: StudentSessionContext
): T {
  if (session.isNew) {
    response.headers.append(
      "Set-Cookie",
      buildStudentSessionCookieHeader(session.sessionId)
    );
  }
  return response;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function isSafeEntityId(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= PORTAL_LIMITS.ID_MAX &&
    SAFE_ID_PATTERN.test(trimmed) &&
    !trimmed.includes("..") &&
    !FIRESTORE_RESERVED_ID_PATTERN.test(trimmed)
  );
}

export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (
    !trimmed ||
    trimmed.length > PORTAL_LIMITS.SOURCE_URL_MAX ||
    !/^https?:\/\//i.test(trimmed)
  ) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      Boolean(parsed.hostname)
    );
  } catch {
    return false;
  }
}

function parseOptionalIsoDate(
  value: unknown,
  fieldName: string
): ValidationResult<string | null> {
  if (value === undefined || value === null) {
    return { ok: true, data: null };
  }
  if (typeof value !== "string") {
    return { ok: false, error: `${fieldName} must be an ISO date string` };
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return { ok: true, data: null };
  }
  if (
    trimmed.length > PORTAL_LIMITS.EXPIRES_AT_MAX ||
    !ISO_DATE_PREFIX_PATTERN.test(trimmed) ||
    Number.isNaN(Date.parse(trimmed))
  ) {
    return { ok: false, error: `${fieldName} must be a valid ISO date` };
  }
  return { ok: true, data: trimmed };
}

export interface ValidatedStaffPublishPayload {
  action: "publish_doc";
  workspaceId?: WorkspaceId;
  doc: {
    id: string;
    workspaceId?: WorkspaceId;
    zone: DomainZone;
    category: KnowledgeCategory;
    roles: UserRole[];
    title: string;
    content: string;
    source: string;
    sourceUrl: string;
    keywords: string[];
    status: KnowledgeStatus;
    sourceType: "official";
    expiresAt: string | null;
  };
}

export interface ValidatedStaffAddLocationPayload {
  action: "add_location";
  workspaceId: WorkspaceId;
  location: {
    name: string;
    nameEn?: string;
    nameZh?: string;
    category: BuildingCategory;
    zone: DomainZone;
    lat: number;
    lng: number;
    openHours: string;
    phone?: string;
    description?: string;
  };
}

export type ValidatedStaffPostPayload =
  | ValidatedStaffPublishPayload
  | ValidatedStaffAddLocationPayload;

export function validateStaffPostBody(
  body: unknown
): ValidationResult<ValidatedStaffPostPayload> {
  if (!isPlainObject(body)) {
    return { ok: false, error: "Invalid request payload" };
  }

  let requestedWorkspaceId: WorkspaceId | undefined;
  if (body.workspaceId !== undefined) {
    if (!isValidWorkspaceId(body.workspaceId)) {
      return { ok: false, error: "Invalid workspaceId" };
    }
    requestedWorkspaceId = body.workspaceId;
  }

  if (body.action === "add_location") {
    if (!isPlainObject(body.location)) {
      return { ok: false, error: "กรุณาระบุข้อมูลสถานที่ที่ต้องการปักหมุด" };
    }
    const loc = body.location;
    if (typeof loc.name !== "string" || !loc.name.trim()) {
      return { ok: false, error: "กรุณาระบุชื่อสถานที่" };
    }
    const name = loc.name.trim().slice(0, PORTAL_LIMITS.TITLE_MAX);
    const nameEn =
      typeof loc.nameEn === "string" && loc.nameEn.trim()
        ? loc.nameEn.trim().slice(0, PORTAL_LIMITS.TITLE_MAX)
        : undefined;
    const nameZh =
      typeof loc.nameZh === "string" && loc.nameZh.trim()
        ? loc.nameZh.trim().slice(0, PORTAL_LIMITS.TITLE_MAX)
        : undefined;

    if (
      typeof loc.category !== "string" ||
      !VALID_BUILDING_CATEGORIES.has(loc.category as BuildingCategory)
    ) {
      return { ok: false, error: "Invalid building category" };
    }
    const category = loc.category as BuildingCategory;

    let zone: DomainZone = "external";
    if (loc.zone !== undefined) {
      if (
        typeof loc.zone !== "string" ||
        !VALID_DOMAIN_ZONES.has(loc.zone as DomainZone)
      ) {
        return { ok: false, error: "Invalid zone value" };
      }
      zone = loc.zone as DomainZone;
    }

    const lat = Number(loc.lat);
    const lng = Number(loc.lng);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return { ok: false, error: "Coordinates out of valid range (-90..90, -180..180)" };
    }

    const openHours =
      typeof loc.openHours === "string" && loc.openHours.trim()
        ? loc.openHours.trim().slice(0, PORTAL_LIMITS.OPEN_HOURS_MAX)
        : "09:00 - 18:00 น. (ทุกวัน)";
    const phone =
      typeof loc.phone === "string" && loc.phone.trim()
        ? loc.phone.trim().slice(0, PORTAL_LIMITS.PHONE_MAX)
        : undefined;
    const description =
      typeof loc.description === "string" && loc.description.trim()
        ? loc.description.trim().slice(0, PORTAL_LIMITS.TEMPORARY_NOTICE_MAX)
        : undefined;

    return {
      ok: true,
      data: {
        action: "add_location",
        workspaceId: requestedWorkspaceId ?? "thailand_public",
        location: {
          name,
          nameEn,
          nameZh,
          category,
          zone,
          lat,
          lng,
          openHours,
          phone,
          description,
        },
      },
    };
  }

  if (body.action !== "publish_doc") {
    return { ok: false, error: "Unsupported action" };
  }
  if (!isPlainObject(body.doc)) {
    return { ok: false, error: "กรุณาระบุข้อมูลประกาศที่ต้องการเผยแพร่" };
  }

  const rawDoc = body.doc;
  if (typeof rawDoc.title !== "string" || typeof rawDoc.content !== "string") {
    return { ok: false, error: "กรุณาระบุหัวข้อและรายละเอียดประกาศ" };
  }

  const title = rawDoc.title.trim().slice(0, PORTAL_LIMITS.TITLE_MAX);
  const content = rawDoc.content.trim().slice(0, PORTAL_LIMITS.CONTENT_MAX);
  if (!title || !content) {
    return { ok: false, error: "กรุณาระบุหัวข้อและรายละเอียดประกาศ" };
  }

  let docId: string;
  if (rawDoc.id === undefined || rawDoc.id === null) {
    docId = `doc-staff-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  } else if (typeof rawDoc.id === "string" && !rawDoc.id.trim()) {
    docId = `doc-staff-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  } else if (isSafeEntityId(rawDoc.id)) {
    docId = rawDoc.id.trim();
  } else {
    return { ok: false, error: "Invalid document id" };
  }

  let zone: DomainZone = "campus";
  if (rawDoc.zone !== undefined) {
    if (
      typeof rawDoc.zone !== "string" ||
      !VALID_DOMAIN_ZONES.has(rawDoc.zone as DomainZone)
    ) {
      return { ok: false, error: "Invalid zone value" };
    }
    zone = rawDoc.zone as DomainZone;
  }

  let category: KnowledgeCategory = "academic";
  if (rawDoc.category !== undefined) {
    if (
      typeof rawDoc.category !== "string" ||
      !VALID_KNOWLEDGE_CATEGORIES.has(rawDoc.category as KnowledgeCategory)
    ) {
      return { ok: false, error: "Invalid category value" };
    }
    category = rawDoc.category as KnowledgeCategory;
  }

  let status: KnowledgeStatus = "verified";
  if (rawDoc.status !== undefined) {
    if (
      typeof rawDoc.status !== "string" ||
      !VALID_KNOWLEDGE_STATUSES.has(rawDoc.status as KnowledgeStatus)
    ) {
      return { ok: false, error: "Invalid status value" };
    }
    status = rawDoc.status as KnowledgeStatus;
  }

  let roles: UserRole[] = ["student"];
  if (rawDoc.roles !== undefined) {
    if (!Array.isArray(rawDoc.roles)) {
      return { ok: false, error: "Invalid roles field" };
    }
    const validRoles: UserRole[] = [];
    for (const r of rawDoc.roles) {
      if (typeof r !== "string" || !VALID_USER_ROLES.has(r as UserRole)) {
        return { ok: false, error: "Invalid role value" };
      }
      if (!validRoles.includes(r as UserRole)) {
        validRoles.push(r as UserRole);
      }
    }
    if (validRoles.length > 0) {
      roles = validRoles;
    }
  }

  let source = "เจ้าหน้าที่ ม.แม่โจ้ (Staff Portal)";
  if (rawDoc.source !== undefined && rawDoc.source !== null) {
    if (typeof rawDoc.source !== "string") {
      return { ok: false, error: "Invalid source field" };
    }
    const trimmedSource = rawDoc.source.trim().slice(0, PORTAL_LIMITS.SOURCE_MAX);
    if (trimmedSource) {
      source = trimmedSource;
    }
  }

  let sourceUrl = DEFAULT_SOURCE_URL;
  if (rawDoc.sourceUrl !== undefined && rawDoc.sourceUrl !== null) {
    if (typeof rawDoc.sourceUrl !== "string") {
      return { ok: false, error: "Invalid sourceUrl field" };
    }
    const trimmedUrl = rawDoc.sourceUrl.trim();
    if (trimmedUrl) {
      if (!isValidHttpUrl(trimmedUrl)) {
        return {
          ok: false,
          error: "sourceUrl must start with https:// or http://",
        };
      }
      sourceUrl = trimmedUrl;
    }
  }

  let keywords: string[] = [title.slice(0, PORTAL_LIMITS.KEYWORD_MAX_LEN)];
  if (rawDoc.keywords !== undefined) {
    if (!Array.isArray(rawDoc.keywords)) {
      return { ok: false, error: "Invalid keywords field" };
    }
    const parsedKeywords: string[] = [];
    for (const item of rawDoc.keywords) {
      if (typeof item !== "string") {
        return { ok: false, error: "Keywords must be strings" };
      }
      const trimmedKw = item.trim().slice(0, PORTAL_LIMITS.KEYWORD_MAX_LEN);
      if (trimmedKw) {
        parsedKeywords.push(trimmedKw);
      }
      if (parsedKeywords.length >= PORTAL_LIMITS.KEYWORDS_MAX_ITEMS) {
        break;
      }
    }
    if (parsedKeywords.length > 0) {
      keywords = parsedKeywords;
    }
  }

  const expiresRes = parseOptionalIsoDate(rawDoc.expiresAt, "expiresAt");
  if (!expiresRes.ok) {
    return expiresRes;
  }

  const docWorkspaceId = isValidWorkspaceId(rawDoc.workspaceId)
    ? rawDoc.workspaceId
    : requestedWorkspaceId;

  return {
    ok: true,
    data: {
      action: "publish_doc",
      ...(docWorkspaceId ? { workspaceId: docWorkspaceId } : {}),
      doc: {
        id: docId,
        ...(docWorkspaceId ? { workspaceId: docWorkspaceId } : {}),
        zone,
        category,
        roles,
        title,
        content,
        source,
        sourceUrl,
        keywords,
        status,
        sourceType: "official",
        expiresAt: expiresRes.data,
      },
    },
  };
}

export type ValidatedStaffPatchPayload =
  | {
      action: "set_doc_status";
      docId: string;
      status: KnowledgeStatus;
    }
  | {
      action: "review_submission";
      submissionId: string;
      decision: "approved" | "rejected";
    }
  | {
      action: "override_building";
      buildingId: string;
      override: {
        openHours?: string;
        phone?: string;
        temporaryNotice?: string;
      };
    };

export function validateStaffPatchBody(
  body: unknown
): ValidationResult<ValidatedStaffPatchPayload> {
  if (!isPlainObject(body)) {
    return { ok: false, error: "Invalid request payload" };
  }

  if (body.action === "set_doc_status") {
    if (!isSafeEntityId(body.docId)) {
      return { ok: false, error: "Invalid docId" };
    }
    if (
      typeof body.status !== "string" ||
      !VALID_KNOWLEDGE_STATUSES.has(body.status as KnowledgeStatus)
    ) {
      return { ok: false, error: "Invalid status value" };
    }
    return {
      ok: true,
      data: {
        action: "set_doc_status",
        docId: body.docId.trim(),
        status: body.status as KnowledgeStatus,
      },
    };
  }

  if (body.action === "review_submission") {
    if (!isSafeEntityId(body.submissionId)) {
      return { ok: false, error: "Invalid submissionId" };
    }
    if (
      typeof body.decision !== "string" ||
      !VALID_REVIEW_DECISIONS.has(body.decision as "approved" | "rejected")
    ) {
      return { ok: false, error: "Invalid decision value" };
    }
    return {
      ok: true,
      data: {
        action: "review_submission",
        submissionId: body.submissionId.trim(),
        decision: body.decision as "approved" | "rejected",
      },
    };
  }

  if (body.action === "override_building") {
    if (!isSafeEntityId(body.buildingId)) {
      return { ok: false, error: "Invalid buildingId" };
    }

    const override: {
      openHours?: string;
      phone?: string;
      temporaryNotice?: string;
    } = {};

    if (body.openHours !== undefined) {
      if (typeof body.openHours !== "string") {
        return { ok: false, error: "Invalid openHours field" };
      }
      override.openHours = body.openHours
        .trim()
        .slice(0, PORTAL_LIMITS.OPEN_HOURS_MAX);
    }

    if (body.phone !== undefined) {
      if (typeof body.phone !== "string") {
        return { ok: false, error: "Invalid phone field" };
      }
      override.phone = body.phone.trim().slice(0, PORTAL_LIMITS.PHONE_MAX);
    }

    if (body.temporaryNotice !== undefined) {
      if (typeof body.temporaryNotice !== "string") {
        return { ok: false, error: "Invalid temporaryNotice field" };
      }
      override.temporaryNotice = body.temporaryNotice
        .trim()
        .slice(0, PORTAL_LIMITS.TEMPORARY_NOTICE_MAX);
    }

    return {
      ok: true,
      data: {
        action: "override_building",
        buildingId: body.buildingId.trim(),
        override,
      },
    };
  }

  return { ok: false, error: "Unsupported action" };
}

export type ValidatedStudentPostPayload =
  | {
      action: "add_task";
      task: {
        title: string;
        whereToSubmit?: string;
        deadlineText?: string;
        deadlineIso: string | null;
        checklist: string[];
      };
    }
  | {
      action: "add_activity";
      activity: {
        title: string;
        category: string;
        hours: number;
        date: string;
      };
    }
  | {
      action: "submit_notice";
      notice: {
        title: string;
        category: KnowledgeCategory;
        content: string;
        submitterName: string;
        submitterRole: "student";
        expiresAt: string | null;
      };
    };

export function validateStudentPostBody(
  body: unknown
): ValidationResult<ValidatedStudentPostPayload> {
  if (!isPlainObject(body)) {
    return { ok: false, error: "Invalid request payload" };
  }

  if (body.action === "add_task") {
    if (typeof body.title !== "string" || !body.title.trim()) {
      return { ok: false, error: "กรุณาระบุชื่อรายการที่ต้องทำ" };
    }
    const title = body.title.trim().slice(0, PORTAL_LIMITS.TITLE_MAX);

    let whereToSubmit: string | undefined;
    if (body.whereToSubmit !== undefined && body.whereToSubmit !== null) {
      if (typeof body.whereToSubmit !== "string") {
        return { ok: false, error: "Invalid whereToSubmit field" };
      }
      const trimmed = body.whereToSubmit
        .trim()
        .slice(0, PORTAL_LIMITS.WHERE_TO_SUBMIT_MAX);
      if (trimmed) whereToSubmit = trimmed;
    }

    let deadlineText: string | undefined;
    if (body.deadlineText !== undefined && body.deadlineText !== null) {
      if (typeof body.deadlineText !== "string") {
        return { ok: false, error: "Invalid deadlineText field" };
      }
      const trimmed = body.deadlineText
        .trim()
        .slice(0, PORTAL_LIMITS.DEADLINE_TEXT_MAX);
      if (trimmed) deadlineText = trimmed;
    }

    const deadlineIsoRes = parseOptionalIsoDate(body.deadlineIso, "deadlineIso");
    if (!deadlineIsoRes.ok) {
      return deadlineIsoRes;
    }

    const checklist: string[] = [];
    if (body.checklist !== undefined) {
      if (!Array.isArray(body.checklist)) {
        return { ok: false, error: "Invalid checklist field" };
      }
      for (const item of body.checklist) {
        if (typeof item !== "string") {
          return { ok: false, error: "Checklist items must be strings" };
        }
        const trimmed = item
          .trim()
          .slice(0, PORTAL_LIMITS.CHECKLIST_ITEM_MAX);
        if (trimmed) {
          checklist.push(trimmed);
        }
        if (checklist.length >= PORTAL_LIMITS.CHECKLIST_MAX_ITEMS) {
          break;
        }
      }
    }

    return {
      ok: true,
      data: {
        action: "add_task",
        task: {
          title,
          whereToSubmit,
          deadlineText,
          deadlineIso: deadlineIsoRes.data,
          checklist,
        },
      },
    };
  }

  if (body.action === "add_activity") {
    if (typeof body.title !== "string" || !body.title.trim()) {
      return { ok: false, error: "กรุณาระบุชื่อกิจกรรม" };
    }
    const title = body.title.trim().slice(0, PORTAL_LIMITS.TITLE_MAX);

    let category = "ด้านกิจกรรมเสริมหลักสูตร";
    if (body.category !== undefined && body.category !== null) {
      if (typeof body.category !== "string") {
        return { ok: false, error: "Invalid category field" };
      }
      const trimmed = body.category
        .trim()
        .slice(0, PORTAL_LIMITS.ACTIVITY_CATEGORY_MAX);
      if (trimmed) category = trimmed;
    }

    const rawHours =
      typeof body.hours === "number"
        ? body.hours
        : typeof body.hours === "string" && body.hours.trim() !== ""
          ? Number(body.hours.trim())
          : NaN;

    if (
      !Number.isFinite(rawHours) ||
      rawHours <= 0 ||
      rawHours > PORTAL_LIMITS.ACTIVITY_HOURS_MAX
    ) {
      return {
        ok: false,
        error: "จำนวนชั่วโมงกิจกรรมต้องมากกว่า 0 และไม่เกิน 24 ชั่วโมง",
      };
    }

    let date = new Date().toISOString().slice(0, 10);
    if (body.date !== undefined && body.date !== null) {
      const dateRes = parseOptionalIsoDate(body.date, "date");
      if (!dateRes.ok) {
        return dateRes;
      }
      if (dateRes.data) {
        date = dateRes.data;
      }
    }

    return {
      ok: true,
      data: {
        action: "add_activity",
        activity: {
          title,
          category,
          hours: rawHours,
          date,
        },
      },
    };
  }

  if (body.action === "submit_notice") {
    if (
      typeof body.title !== "string" ||
      typeof body.content !== "string" ||
      !body.title.trim() ||
      !body.content.trim()
    ) {
      return { ok: false, error: "กรุณากรอกหัวข้อและรายละเอียดข่าวกิจกรรม" };
    }

    const title = body.title.trim().slice(0, PORTAL_LIMITS.TITLE_MAX);
    const content = body.content.trim().slice(0, PORTAL_LIMITS.CONTENT_MAX);

    let category: KnowledgeCategory = "activity";
    if (body.category !== undefined) {
      if (
        typeof body.category !== "string" ||
        !VALID_KNOWLEDGE_CATEGORIES.has(body.category as KnowledgeCategory)
      ) {
        return { ok: false, error: "Invalid category value" };
      }
      category = body.category as KnowledgeCategory;
    }

    let submitterName = "ตัวแทนนักศึกษา";
    if (body.submitterName !== undefined && body.submitterName !== null) {
      if (typeof body.submitterName !== "string") {
        return { ok: false, error: "Invalid submitterName field" };
      }
      const trimmed = body.submitterName
        .trim()
        .slice(0, PORTAL_LIMITS.SUBMITTER_NAME_MAX);
      if (trimmed) submitterName = trimmed;
    }

    const expiresRes = parseOptionalIsoDate(body.expiresAt, "expiresAt");
    if (!expiresRes.ok) {
      return expiresRes;
    }

    return {
      ok: true,
      data: {
        action: "submit_notice",
        notice: {
          title,
          category,
          content,
          submitterName,
          submitterRole: "student",
          expiresAt: expiresRes.data,
        },
      },
    };
  }

  return { ok: false, error: "Unsupported action" };
}

export function validateStudentPatchBody(
  body: unknown
): ValidationResult<{ action: "toggle_task"; taskId: string }> {
  if (!isPlainObject(body) || body.action !== "toggle_task") {
    return { ok: false, error: "Unsupported action" };
  }
  if (!isSafeEntityId(body.taskId)) {
    return { ok: false, error: "Invalid taskId" };
  }
  return {
    ok: true,
    data: {
      action: "toggle_task",
      taskId: body.taskId.trim(),
    },
  };
}
