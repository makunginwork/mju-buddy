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
import type { KnowledgeCategory } from "@/types";

export async function GET() {
  const [tasks, activities, submissions] = await Promise.all([
    getStudentTasks(),
    getActivityRecords(),
    getPendingSubmissions(),
  ]);

  return NextResponse.json({
    storageMode: isFirestoreConfigured() ? "firestore" : "memory-demo",
    tasks,
    activities,
    submissions,
  });
}

export async function POST(request: Request) {
  let body: {
    action?: string;
    title?: string;
    whereToSubmit?: string;
    deadlineText?: string;
    deadlineIso?: string | null;
    checklist?: string[];
    category?: string;
    hours?: number;
    date?: string;
    content?: string;
    submitterName?: string;
    expiresAt?: string | null;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (body.action === "add_task") {
    if (!body.title?.trim()) {
      return NextResponse.json(
        { error: "กรุณาระบุชื่อรายการที่ต้องทำ" },
        { status: 400 }
      );
    }
    const task = await addStudentTask({
      title: body.title,
      whereToSubmit: body.whereToSubmit,
      deadlineText: body.deadlineText,
      deadlineIso: body.deadlineIso ?? null,
      checklist: Array.isArray(body.checklist) ? body.checklist : [],
    });
    return NextResponse.json({ task }, { status: 201 });
  }

  if (body.action === "add_activity") {
    if (!body.title?.trim()) {
      return NextResponse.json(
        { error: "กรุณาระบุชื่อกิจกรรม" },
        { status: 400 }
      );
    }
    const activity = await addActivityRecord({
      title: body.title,
      category: body.category || "ด้านกิจกรรมเสริมหลักสูตร",
      hours: Number(body.hours) || 1,
      date: body.date || new Date().toISOString().slice(0, 10),
    });
    return NextResponse.json({ activity }, { status: 201 });
  }

  if (body.action === "submit_notice") {
    if (!body.title?.trim() || !body.content?.trim()) {
      return NextResponse.json(
        { error: "กรุณากรอกหัวข้อและรายละเอียดข่าวกิจกรรม" },
        { status: 400 }
      );
    }
    const submission = await submitPendingNotice({
      title: body.title,
      category: (body.category as KnowledgeCategory) || "activity",
      content: body.content,
      submitterName: body.submitterName || "ตัวแทนนักศึกษา",
      submitterRole: "student",
      expiresAt: body.expiresAt ?? null,
    });
    return NextResponse.json({ submission }, { status: 201 });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}

export async function PATCH(request: Request) {
  let body: { action?: string; taskId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (body.action === "toggle_task" && body.taskId) {
    const task = await toggleStudentTask(body.taskId);
    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    return NextResponse.json({ task });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const taskId = searchParams.get("taskId");
  if (!taskId) {
    return NextResponse.json({ error: "Missing taskId" }, { status: 400 });
  }
  await deleteStudentTask(taskId);
  return NextResponse.json({ ok: true });
}
