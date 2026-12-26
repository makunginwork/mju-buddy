"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Award,
  CalendarPlus,
  CheckSquare,
  Database,
  Download,
  Loader2,
  Megaphone,
  Plus,
  Square,
  Trash2,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";
import { buildGoogleCalendarUrl, buildIcsDataUri } from "@/lib/calendar";
import { formatActivityCategory } from "@/lib/i18n";
import type {
  ActivityRecord,
  KnowledgeCategory,
  PendingSubmission,
  StudentTask,
} from "@/types";

type StudentTab = "tasks" | "activities" | "submit";

interface StudentPortalResponse {
  storageMode: "firestore" | "memory-demo";
  tasks: StudentTask[];
  activities: ActivityRecord[];
  submissions: PendingSubmission[];
}

const TARGET_ACTIVITIES = 16;
const TARGET_HOURS = 40;

export default function StudentPortalPage() {
  const { workspaceId, lang, ui } = useRole();
  const t = ui.studentPortal;
  const isMjuCampus = workspaceId === "mju_campus";

  const [activeTab, setActiveTab] = useState<StudentTab>("tasks");
  const [data, setData] = useState<StudentPortalResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Task form
  const [taskTitle, setTaskTitle] = useState("");
  const [taskWhere, setTaskWhere] = useState("");
  const [taskDeadlineText, setTaskDeadlineText] = useState("");
  const [taskDeadlineIso, setTaskDeadlineIso] = useState("");
  const [taskChecklistLine, setTaskChecklistLine] = useState("");

  // Activity form
  const [actTitle, setActTitle] = useState("");
  const [actCategory, setActCategory] = useState("จิตอาสาและบำเพ็ญประโยชน์");
  const [actHours, setActHours] = useState("3");
  const [actDate, setActDate] = useState("2026-12-06");

  // Club submission form
  const [clubTitle, setClubTitle] = useState("");
  const [clubCategory, setClubCategory] =
    useState<KnowledgeCategory>("activity");
  const [clubContent, setClubContent] = useState("");
  const [clubSubmitter, setClubSubmitter] = useState("");
  const [clubExpiresAt, setClubExpiresAt] = useState("2026-12-30");

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/portal/student?workspace=${encodeURIComponent(workspaceId)}`,
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error("load failed");
      const json = (await res.json()) as StudentPortalResponse;
      setData(json);
    } catch {
      setErrorMsg(ui.studentPortal.loadError);
    } finally {
      setLoading(false);
    }
  }, [ui.studentPortal.loadError, workspaceId]);

  useEffect(() => {
    if (!isMjuCampus && activeTab === "activities") {
      setActiveTab("tasks");
    }
  }, [isMjuCampus, activeTab]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab") as StudentTab | null;
    if (tabParam && ["tasks", "activities", "submit"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
    loadData();
  }, [loadData]);

  function clearMessages() {
    setFeedback(null);
    setErrorMsg(null);
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    clearMessages();
    if (!taskTitle.trim()) {
      setErrorMsg(t.tasks.emptyTitleError);
      return;
    }
    setSubmitting(true);
    try {
      const checklist = taskChecklistLine
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/portal/student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_task",
          title: taskTitle.trim(),
          whereToSubmit: taskWhere.trim() || undefined,
          deadlineText: taskDeadlineText.trim() || undefined,
          deadlineIso: taskDeadlineIso.trim() || null,
          checklist,
        }),
      });
      if (!res.ok) {
        const json = await res.json();
        setErrorMsg(json.error ?? t.tasks.addFailError);
        return;
      }
      setTaskTitle("");
      setTaskWhere("");
      setTaskDeadlineText("");
      setTaskDeadlineIso("");
      setTaskChecklistLine("");
      setFeedback(t.tasks.addSuccess);
      await loadData();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleTask(taskId: string) {
    clearMessages();
    const res = await fetch("/api/portal/student", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_task", taskId }),
    });
    if (res.ok) await loadData();
  }

  async function handleDeleteTask(taskId: string) {
    clearMessages();
    const res = await fetch(
      `/api/portal/student?taskId=${encodeURIComponent(taskId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setFeedback(t.tasks.deleteSuccess);
      await loadData();
    }
  }

  async function handleAddActivity(e: React.FormEvent) {
    e.preventDefault();
    clearMessages();
    if (!actTitle.trim()) {
      setErrorMsg(t.activities.emptyTitleError);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/portal/student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_activity",
          title: actTitle.trim(),
          category: actCategory,
          hours: Number(actHours) || 1,
          date: actDate,
        }),
      });
      if (!res.ok) {
        const json = await res.json();
        setErrorMsg(json.error ?? t.activities.addFailError);
        return;
      }
      setActTitle("");
      setFeedback(t.activities.addSuccess);
      await loadData();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitNotice(e: React.FormEvent) {
    e.preventDefault();
    clearMessages();
    if (!clubTitle.trim() || !clubContent.trim()) {
      setErrorMsg(t.submit.emptyFieldsError);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/portal/student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_notice",
          title: clubTitle.trim(),
          category: clubCategory,
          content: clubContent.trim(),
          submitterName: clubSubmitter.trim() || t.submit.defaultSubmitter,
          expiresAt: clubExpiresAt.trim() || null,
        }),
      });
      if (!res.ok) {
        const json = await res.json();
        setErrorMsg(json.error ?? t.submit.submitFailError);
        return;
      }
      setClubTitle("");
      setClubContent("");
      setClubSubmitter("");
      setFeedback(t.submit.submitSuccess);
      await loadData();
    } finally {
      setSubmitting(false);
    }
  }

  const activities = data?.activities ?? [];
  const totalHours = activities.reduce((sum, a) => sum + a.hours, 0);
  const actPct = Math.min(
    100,
    Math.round((activities.length / TARGET_ACTIVITIES) * 100)
  );
  const hourPct = Math.min(100, Math.round((totalHours / TARGET_HOURS) * 100));

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/portal"
          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-[#475569] hover:bg-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.backToHub}
        </Link>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-[#334155]">
            <Database className="h-3 w-3" />
            {data?.storageMode === "firestore" ? "Firestore" : "Memory Demo"}
          </span>
          <Link
            href="/staff-portal?tab=queue"
            className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#006837]"
          >
            {t.switchStaff}
          </Link>
        </div>
      </div>

      <div>
        <h1 className="font-heading text-lg font-bold text-[var(--ink)]">
          {t.title}
        </h1>
        <p className="text-xs text-[var(--ink-muted)]">{t.subtitle}</p>
      </div>

      {/* 3 Tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
        {(
          [
            {
              id: "tasks",
              label: `${t.tabs.tasks} (${data?.tasks.length ?? 0})`,
              icon: CheckSquare,
            },
            {
              id: "activities",
              label: `${t.tabs.activities} (${activities.length}/${TARGET_ACTIVITIES})`,
              icon: Award,
            },
            { id: "submit", label: t.tabs.submit, icon: Megaphone },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`student-tab-${tab.id}`}
              onClick={() => {
                clearMessages();
                setActiveTab(tab.id);
              }}
              className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                active
                  ? "bg-[#006837] text-white shadow-sm"
                  : "text-[#475569] hover:bg-white/60"
              }`}
            >
              <Icon className="mb-0.5 h-3.5 w-3.5" />
              <span className="truncate max-w-full">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          data-testid="student-feedback"
          className="rounded-xl border border-[var(--rule)] bg-emerald-50 p-3 text-xs font-medium text-emerald-900"
        >
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-900">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-xs text-[var(--ink-muted)]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          {t.loading}
        </div>
      ) : (
        <>
          {/* TAB 1: DEADLINES & CHECKLISTS */}
          {activeTab === "tasks" && (
            <div className="space-y-3">
              <form
                onSubmit={handleAddTask}
                className="space-y-2 rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm"
              >
                <p className="font-heading text-xs font-bold text-[var(--ink)]">
                  {t.tasks.formHeading}
                </p>
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder={t.tasks.titlePlaceholder}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[var(--ink)]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={taskWhere}
                    onChange={(e) => setTaskWhere(e.target.value)}
                    placeholder={t.tasks.wherePlaceholder}
                    className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[var(--ink)]"
                  />
                  <input
                    type="date"
                    value={taskDeadlineIso}
                    onChange={(e) => {
                      setTaskDeadlineIso(e.target.value);
                      if (!taskDeadlineText) setTaskDeadlineText(e.target.value);
                    }}
                    className="rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs text-[var(--ink)]"
                  />
                </div>
                <input
                  type="text"
                  value={taskChecklistLine}
                  onChange={(e) => setTaskChecklistLine(e.target.value)}
                  placeholder={t.tasks.checklistPlaceholder}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[var(--ink)]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#006837] text-xs font-semibold text-white"
                >
                  <Plus className="h-4 w-4" />
                  {t.tasks.addBtn}
                </button>
              </form>

              <section className="space-y-2">
                {(data?.tasks ?? []).length === 0 ? (
                  <p className="rounded-2xl border border-[var(--rule)] bg-white p-4 text-center text-xs text-[var(--ink-muted)]">
                    {t.tasks.emptyList}
                  </p>
                ) : (
                  (data?.tasks ?? []).map((task) => {
                    const gcalUrl = buildGoogleCalendarUrl({
                      title: task.title,
                      dateIso: task.deadlineIso,
                      location: task.whereToSubmit,
                      details:
                        task.checklist.length > 0
                          ? `${t.tasks.prepPrefix} ${task.checklist.join(", ")}`
                          : undefined,
                    });
                    const icsUri = buildIcsDataUri({
                      title: task.title,
                      dateIso: task.deadlineIso,
                      location: task.whereToSubmit,
                      details:
                        task.checklist.length > 0
                          ? `${t.tasks.prepPrefix} ${task.checklist.join(", ")}`
                          : undefined,
                    });

                    return (
                      <div
                        key={task.id}
                        data-testid={`student-task-${task.id}`}
                        className="rounded-2xl border border-[var(--rule)] bg-white p-3.5 text-xs shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleTask(task.id)}
                            className="flex flex-1 items-start gap-2 text-left"
                          >
                            {task.completed ? (
                              <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#006837]" />
                            ) : (
                              <Square className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                            )}
                            <div>
                              <p
                                className={`font-bold ${
                                  task.completed
                                    ? "text-[#94A3B8] line-through"
                                    : "text-[var(--ink)]"
                                }`}
                              >
                                {task.title}
                              </p>
                              {(task.whereToSubmit || task.deadlineText) && (
                                <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                                  {task.whereToSubmit
                                    ? `${t.tasks.wherePrefix} ${task.whereToSubmit}`
                                    : ""}
                                  {task.whereToSubmit && task.deadlineText
                                    ? " • "
                                    : ""}
                                  {task.deadlineText
                                    ? `${t.tasks.deadlinePrefix} ${task.deadlineText}`
                                    : ""}
                                </p>
                              )}
                            </div>
                          </button>

                          <button
                            type="button"
                            aria-label={t.tasks.deleteAriaLabel}
                            onClick={() => handleDeleteTask(task.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        {task.checklist.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5 pl-6">
                            {task.checklist.map((c, idx) => (
                              <span
                                key={`${task.id}-chk-${idx}`}
                                className="rounded-md bg-[var(--paper)] px-2 py-0.5 text-[11px] text-[#475569]"
                              >
                                • {c}
                              </span>
                            ))}
                          </div>
                        )}

                        {gcalUrl && (
                          <div className="mt-2.5 flex flex-wrap gap-2 pl-6">
                            <a
                              href={gcalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--cta-brand)] px-3 text-[11px] font-semibold text-white transition hover:bg-[var(--cta-brand-hover)]"
                            >
                              <CalendarPlus className="h-3.5 w-3.5" />
                              {t.tasks.addCalendarBtn}
                            </a>
                            {icsUri && (
                              <a
                                href={icsUri}
                                download={`localops-${task.deadlineIso ?? task.id}.ics`}
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--rule-strong)] bg-[var(--sheet)] px-3 text-[11px] font-semibold text-[var(--ink)] transition hover:bg-[var(--paper-subtle)]"
                              >
                                <Download className="h-3.5 w-3.5" />
                                .ics
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </section>
            </div>
          )}

          {/* TAB 2: 16 ACTIVITIES / 40 HOURS TRACKER */}
          {activeTab === "activities" && (
            <div className="space-y-3">
              <section className="space-y-3 rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm">
                <h2 className="font-heading text-sm font-bold text-[var(--ink)]">
                  {t.activities.progressHeading}
                </h2>

                <div>
                  <div className="mb-1 flex justify-between text-xs font-semibold">
                    <span>{t.activities.countLabel}</span>
                    <span className="text-[#006837]">
                      {activities.length} / {TARGET_ACTIVITIES}{" "}
                      {t.activities.countUnit}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#006837] transition-all"
                      style={{ width: `${actPct}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs font-semibold">
                    <span>{t.activities.hoursLabel}</span>
                    <span className="text-[#B45309]">
                      {totalHours} / {TARGET_HOURS} {t.activities.hoursUnit}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[var(--ink)] text-white transition-all"
                      style={{ width: `${hourPct}%` }}
                    />
                  </div>
                </div>
              </section>

              <form
                onSubmit={handleAddActivity}
                className="space-y-2 rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm"
              >
                <p className="font-heading text-xs font-bold text-[var(--ink)]">
                  {t.activities.formHeading}
                </p>
                <input
                  data-testid="activity-title-input"
                  type="text"
                  value={actTitle}
                  onChange={(e) => setActTitle(e.target.value)}
                  placeholder={t.activities.titlePlaceholder}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[var(--ink)]"
                />
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={actCategory}
                    onChange={(e) => setActCategory(e.target.value)}
                    className="col-span-2 rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs text-[var(--ink)]"
                  >
                    {t.activities.categories.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                  <input
                    data-testid="activity-hours-input"
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={actHours}
                    onChange={(e) => setActHours(e.target.value)}
                    placeholder={t.activities.hoursPlaceholder}
                    className="rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs text-[var(--ink)]"
                  />
                </div>
                <input
                  type="date"
                  value={actDate}
                  onChange={(e) => setActDate(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[var(--ink)]"
                />
                <button
                  type="submit"
                  data-testid="add-activity-btn"
                  disabled={submitting}
                  className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#006837] text-xs font-semibold text-white"
                >
                  <Plus className="h-4 w-4" />
                  {t.activities.addBtn}
                </button>
              </form>

              <section className="space-y-2">
                {activities.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--rule)] bg-white p-3 text-xs shadow-sm"
                  >
                    <div>
                      <p className="font-bold text-[var(--ink)]">{a.title}</p>
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        {formatActivityCategory(a.category, lang)} • {a.date}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 font-bold text-[#006837]">
                      +{a.hours} {t.activities.hoursBadgeUnit}
                    </span>
                  </div>
                ))}
              </section>
            </div>
          )}

          {/* TAB 3: SUBMIT CLUB NOTICE TO STAFF QUEUE */}
          {activeTab === "submit" && (
            <div className="space-y-3">
              <form
                onSubmit={handleSubmitNotice}
                className="space-y-2.5 rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-heading text-sm font-bold text-[var(--ink)]">
                    {t.submit.formHeading}
                  </h2>
                  <button
                    type="button"
                    data-testid="fill-sample-club-btn"
                    onClick={() => {
                      setClubTitle("ค่ายอาสาพัฒนาชุมชน ชมรมค่ายอาสา ม.แม่โจ้");
                      setClubCategory("activity");
                      setClubContent(
                        "เปิดรับนักศึกษาอาสาสมัครร่วมค่ายพัฒนาโรงเรียนใน อ.พร้าว วันที่ 19-21 ธันวาคม 2569 สมัครได้ที่บูธลานพระพิรุณ รับรองชั่วโมงกิจกรรมจิตอาสา 18 ชั่วโมง"
                      );
                      setClubSubmitter("ชมรมค่ายอาสา ม.แม่โจ้");
                    }}
                    className="shrink-0 rounded-lg bg-[var(--paper-subtle)] px-2.5 py-1 text-[11px] font-semibold text-amber-800"
                  >
                    {t.submit.fillSampleBtn}
                  </button>
                </div>

                <p className="rounded-xl bg-[var(--paper)] p-2.5 text-[11px] leading-relaxed text-[#475569]">
                  {t.submit.noticeInfoPrefix}
                  <strong>{t.submit.noticeInfoBold}</strong>
                  {t.submit.noticeInfoSuffix}
                </p>

                <input
                  data-testid="club-title-input"
                  type="text"
                  value={clubTitle}
                  onChange={(e) => setClubTitle(e.target.value)}
                  placeholder={t.submit.titlePlaceholder}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[var(--ink)]"
                />

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={clubCategory}
                    onChange={(e) =>
                      setClubCategory(e.target.value as KnowledgeCategory)
                    }
                    className="rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs text-[var(--ink)]"
                  >
                    {t.submit.categories.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={clubExpiresAt}
                    onChange={(e) => setClubExpiresAt(e.target.value)}
                    className="rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs text-[var(--ink)]"
                  />
                </div>

                <input
                  type="text"
                  value={clubSubmitter}
                  onChange={(e) => setClubSubmitter(e.target.value)}
                  placeholder={t.submit.submitterPlaceholder}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[var(--ink)]"
                />

                <textarea
                  data-testid="club-content-textarea"
                  rows={3}
                  value={clubContent}
                  onChange={(e) => setClubContent(e.target.value)}
                  placeholder={t.submit.contentPlaceholder}
                  className="w-full rounded-lg border border-[#CBD5E1] p-2.5 text-xs leading-relaxed text-[var(--ink)]"
                />

                <button
                  type="submit"
                  data-testid="submit-club-btn"
                  disabled={submitting}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#006837] text-xs font-semibold text-white"
                >
                  <Megaphone className="h-4 w-4" />
                  {t.submit.submitBtn}
                </button>
              </form>

              <section className="space-y-2 rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading text-xs font-bold text-[var(--ink)]">
                    {t.submit.listHeading} ({data?.submissions.length ?? 0})
                  </h3>
                  <Link
                    href="/staff-portal?tab=queue"
                    className="text-[11px] font-semibold text-[#006837] underline"
                  >
                    {t.submit.goApproveLink}
                  </Link>
                </div>

                {(data?.submissions ?? []).map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-[var(--rule)] p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[var(--ink)]">{sub.title}</p>
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        {t.submit.byPrefix} {sub.submitterName}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        sub.status === "approved"
                          ? "bg-emerald-50 text-[#006837]"
                          : sub.status === "rejected"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-[var(--paper-subtle)] text-amber-800"
                      }`}
                    >
                      {sub.status === "approved"
                        ? t.submit.statusApproved
                        : sub.status === "rejected"
                          ? t.submit.statusRejected
                          : t.submit.statusPending}
                    </span>
                  </div>
                ))}
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
