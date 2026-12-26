import { NextResponse } from "next/server";
import {
  addActivityRecord,
  addStudentTask,
  deleteStudentTask,
  getActivityRecords,
  getPendingSubmissions,
  getStudentTasks,
  isFirestoreConfigured,
  submitPendingNotice,
  toggleStudentTask,
} from "@/lib/firestore-store";
import {
  attachStudentSessionCookie,
  enforcePortalWriteRateLimit,
  getOrCreateStudentSession,
  isSafeEntityId,
  validateStudentPatchBody,
  validateStudentPostBody,
} from "@/lib/portal-security";

import { resolveWorkspaceId } from "@/lib/workspaces";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const workspaceId = resolveWorkspaceId(
    url.searchParams.get("workspace"),
    "mju_campus"
  );
  const session = getOrCreateStudentSession(request);
  const [tasks, activities, submissions] = await Promise.all([
    getStudentTasks(session.sessionId, workspaceId),
    getActivityRecords(session.sessionId),
    getPendingSubmissions(),
  ]);

  return attachStudentSessionCookie(
    NextResponse.json({
      workspaceId,
      storageMode: isFirestoreConfigured() ? "firestore" : "memory-demo",
      tasks,
      activities,
      submissions,
    }),
    session
  );
}

export async function POST(request: Request) {
  const rateLimited = enforcePortalWriteRateLimit(request, "student");
  if (rateLimited) return rateLimited;

  const session = getOrCreateStudentSession(request);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return attachStudentSessionCookie(
      NextResponse.json({ error: "Invalid JSON" }, { status: 400 }),
      session
    );
  }

  const parsed = validateStudentPostBody(body);
  if (!parsed.ok) {
    return attachStudentSessionCookie(
      NextResponse.json({ error: parsed.error }, { status: 400 }),
      session
    );
  }

  const data = parsed.data;
  if (data.action === "add_task") {
    const task = await addStudentTask(data.task, session.sessionId);
    return attachStudentSessionCookie(
      NextResponse.json({ task }, { status: 201 }),
      session
    );
  }

  if (data.action === "add_activity") {
    const activity = await addActivityRecord(data.activity, session.sessionId);
    return attachStudentSessionCookie(
      NextResponse.json({ activity }, { status: 201 }),
      session
    );
  }

  const submission = await submitPendingNotice(data.notice);
  return attachStudentSessionCookie(
    NextResponse.json({ submission }, { status: 201 }),
    session
  );
}

export async function PATCH(request: Request) {
  const rateLimited = enforcePortalWriteRateLimit(request, "student");
  if (rateLimited) return rateLimited;

  const session = getOrCreateStudentSession(request);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return attachStudentSessionCookie(
      NextResponse.json({ error: "Invalid JSON" }, { status: 400 }),
      session
    );
  }

  const parsed = validateStudentPatchBody(body);
  if (!parsed.ok) {
    return attachStudentSessionCookie(
      NextResponse.json({ error: parsed.error }, { status: 400 }),
      session
    );
  }

  const task = await toggleStudentTask(parsed.data.taskId, session.sessionId);
  if (!task) {
    return attachStudentSessionCookie(
      NextResponse.json({ error: "Task not found" }, { status: 404 }),
      session
    );
  }

  return attachStudentSessionCookie(NextResponse.json({ task }), session);
}

export async function DELETE(request: Request) {
  const rateLimited = enforcePortalWriteRateLimit(request, "student");
  if (rateLimited) return rateLimited;

  const session = getOrCreateStudentSession(request);
  const { searchParams } = new URL(request.url);
  const rawTaskId = searchParams.get("taskId");

  if (!isSafeEntityId(rawTaskId)) {
    return attachStudentSessionCookie(
      NextResponse.json(
        { error: rawTaskId ? "Invalid taskId" : "Missing taskId" },
        { status: 400 }
      ),
      session
    );
  }

  const deleted = await deleteStudentTask(rawTaskId.trim(), session.sessionId);
  if (!deleted) {
    return attachStudentSessionCookie(
      NextResponse.json({ error: "Task not found" }, { status: 404 }),
      session
    );
  }

  return attachStudentSessionCookie(NextResponse.json({ ok: true }), session);
}
