"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Building2,
  Database,
  FileCheck2,
  GraduationCap,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";

interface PortalOverview {
  storageMode: "firestore" | "memory-demo";
  authMode?: "demo-open" | "token-protected";
  staffDocsCount: number;
  pendingCount: number;
  unansweredCount: number;
  tasksCount: number;
  activitiesCount: number;
  totalHours: number;
}

export default function PortalHubPage() {
  const { ui } = useRole();
  const [overview, setOverview] = useState<PortalOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [staffRes, studentRes] = await Promise.all([
          fetch("/api/portal/staff", { cache: "no-store" }),
          fetch("/api/portal/student", { cache: "no-store" }),
        ]);

        const staffData = staffRes.ok ? await staffRes.json() : null;
        const studentData = studentRes.ok ? await studentRes.json() : null;

        if (!active) return;

        const activities = Array.isArray(studentData?.activities)
          ? studentData.activities
          : [];
        const totalHours = activities.reduce(
          (sum: number, item: { hours?: number }) =>
            sum + (typeof item.hours === "number" ? item.hours : 0),
          0
        );

        const pendingSubmissions = Array.isArray(staffData?.pendingSubmissions)
          ? staffData.pendingSubmissions.filter(
              (s: { status?: string }) => s.status === "pending"
            )
          : [];

        setOverview({
          storageMode: staffData?.storageMode ?? "memory-demo",
          authMode: staffData?.authMode,
          staffDocsCount: Array.isArray(staffData?.docs) ? staffData.docs.length : 0,
          pendingCount: pendingSubmissions.length,
          unansweredCount: Array.isArray(staffData?.analytics?.unansweredQueries)
            ? staffData.analytics.unansweredQueries.length
            : 0,
          tasksCount: Array.isArray(studentData?.tasks) ? studentData.tasks.length : 0,
          activitiesCount: activities.length,
          totalHours,
        });
      } catch {
        if (!active) return;
        setOverview(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const isFirestore = overview?.storageMode === "firestore";
  const authMode = overview?.authMode;

  return (
    <div className="space-y-4 p-4">
      <section className="rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="font-heading text-lg font-bold text-[var(--ink)]">
              {ui.portal.title}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#475569]">
              {ui.portal.subtitle}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-[var(--paper-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[#92400E]">
            {ui.portal.demoBadge}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span
            data-testid="storage-mode-badge"
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              isFirestore
                ? "bg-emerald-50 text-emerald-700"
                : "bg-[var(--paper-subtle)] text-amber-800"
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            {loading
              ? ui.portal.checkingStorage
              : isFirestore
                ? ui.portal.firestoreConnected
                : ui.portal.memoryMode}
          </span>

          {!loading && authMode && (
            <span
              data-testid="auth-mode-badge"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                authMode === "token-protected"
                  ? "bg-slate-900 text-amber-300"
                  : "bg-emerald-50 text-[#006837]"
              }`}
            >
              {authMode === "token-protected" ? (
                <>
                  <Lock className="h-3 w-3" />
                  {ui.portal.authTokenProtected}
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3 w-3" />
                  {ui.portal.authDemoOpen}
                </>
              )}
            </span>
          )}
        </div>

        {!loading && !isFirestore && (
          <div className="mt-3 rounded-xl border border-amber-200 bg-[var(--paper-subtle)] p-3 text-xs leading-relaxed text-amber-900">
            <p className="font-semibold">{ui.portal.storageNoteTitle}</p>
            <p className="mt-0.5">{ui.portal.storageNoteBody}</p>
          </div>
        )}
      </section>

      <div className="space-y-3">
        <Link
          href="/staff-portal"
          data-testid="enter-staff-portal"
          className="block rounded-2xl border-2 border-[#006837]/20 bg-white p-4 shadow-sm transition hover:border-[#006837] active:scale-[0.99]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#006837] text-white">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-heading text-base font-bold text-[var(--ink)]">
                  {ui.portal.staffTitle}
                </h2>
                <p className="text-xs text-[#475569]">
                  {ui.portal.staffDesc}
                </p>
              </div>
            </div>
            <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-[#006837]" />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[var(--paper)] p-2">
              <p className="text-sm font-bold text-[#006837]">
                {loading ? "-" : overview?.staffDocsCount ?? 0}
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">
                {ui.portal.staffStats.docs}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--paper)] p-2">
              <p className="text-sm font-bold text-amber-700">
                {loading ? "-" : overview?.pendingCount ?? 0}
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">
                {ui.portal.staffStats.queue}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--paper)] p-2">
              <p className="text-sm font-bold text-rose-700">
                {loading ? "-" : overview?.unansweredCount ?? 0}
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">
                {ui.portal.staffStats.gaps}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-[#334155]">
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[#006837]">
              <Sparkles className="h-3 w-3" />
              {ui.portal.staffTags.ingest}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[#006837]">
              <FileCheck2 className="h-3 w-3" />
              {ui.portal.staffTags.queue}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[#006837]">
              <Building2 className="h-3 w-3" />
              {ui.portal.staffTags.buildings}
            </span>
          </div>
        </Link>

        <Link
          href="/student-portal"
          data-testid="enter-student-portal"
          className="block rounded-2xl border-2 border-[var(--rule)] bg-white p-4 shadow-sm transition hover:border-[#D97706] active:scale-[0.99]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--ink)] text-white text-[var(--ink)]">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-heading text-base font-bold text-[var(--ink)]">
                  {ui.portal.studentTitle}
                </h2>
                <p className="text-xs text-[#475569]">
                  {ui.portal.studentDesc}
                </p>
              </div>
            </div>
            <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-[#B45309]" />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[var(--paper)] p-2">
              <p className="text-sm font-bold text-[var(--ink)]">
                {loading ? "-" : overview?.tasksCount ?? 0}
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">
                {ui.portal.studentStats.tasks}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--paper)] p-2">
              <p className="text-sm font-bold text-[#006837]">
                {loading ? "-" : `${overview?.activitiesCount ?? 0}/16`}
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">
                {ui.portal.studentStats.activities}
              </p>
            </div>
            <div className="rounded-xl bg-[var(--paper)] p-2">
              <p className="text-sm font-bold text-[#B45309]">
                {loading ? "-" : `${overview?.totalHours ?? 0}/40`}
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">
                {ui.portal.studentStats.hours}
              </p>
            </div>
          </div>
        </Link>
      </div>

      <section className="rounded-2xl border border-[var(--rule)] bg-[var(--paper)] p-3.5 text-xs leading-relaxed text-[#475569]">
        <div className="flex items-start gap-2">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
          <div>
            <p className="font-semibold text-[var(--ink)]">
              {ui.portal.securityTitle}
            </p>
            <p className="mt-0.5">{ui.portal.securityBody}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
