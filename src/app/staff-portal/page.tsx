"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  Database,
  FilePlus2,
  ImagePlus,
  Layers,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";
import {
  getLocalizedLocationName,
  getLocalizedOpenHours,
} from "@/lib/time-aware";
import type {
  BuildingCategory,
  BuildingLocation,
  DomainZone,
  KnowledgeCategory,
  KnowledgeEntry,
  KnowledgeStatus,
  PendingSubmission,
  QueryLogItem,
  StaffIngestDraft,
} from "@/types";

type StaffTab = "ingest" | "queue" | "analytics" | "buildings";

interface StaffPortalResponse {
  storageMode: "firestore" | "memory-demo";
  authMode?: "demo-open" | "token-protected";
  docs: KnowledgeEntry[];
  pendingSubmissions: PendingSubmission[];
  analytics: {
    totalQueries: number;
    answeredRate: number;
    cacheHitRate: number;
    topQueries: { query: string; count: number }[];
    unansweredQueries: QueryLogItem[];
  };
  buildings: BuildingLocation[];
}

const SAMPLE_STAFF_NOTICE = `ประกาศมหาวิทยาลัยแม่โจ้ เรื่อง ทุนการศึกษาสนับสนุนค่าเล่าเรียนภาคเรียนที่ 2/2569
เปิดรับสมัครนักศึกษาปริญญาตรีทุกชั้นปีที่มีเกรดเฉลี่ยสะสมตั้งแต่ 2.50 ขึ้นไป และขาดแคลนทุนทรัพย์
ทุนละ 10,000 บาท จำนวน 50 ทุน ยื่นใบสมัครพร้อมสำเนาบัตรนักศึกษาและใบรายงานผลการศึกษาได้ที่ กองพัฒนานักศึกษา อาคารอำนวยยศสุข ชั้น 2
ภายในวันที่ 30 ธันวาคม 2569 เวลา 16:30 น.`;

const INGEST_TIMEOUT_MS = 25_000;

export default function StaffPortalPage() {
  const { workspaceId, workspaceConfig, lang, ui } = useRole();
  const t = ui.staffPortal;

  const [activeTab, setActiveTab] = useState<StaffTab>("ingest");
  const [data, setData] = useState<StaffPortalResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [staffSecret, setStaffSecret] = useState("");

  // Tab 1: AI Ingest state
  const [rawText, setRawText] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [ingesting, setIngesting] = useState(false);
  const [ingestElapsedSec, setIngestElapsedSec] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [draft, setDraft] = useState<StaffIngestDraft | null>(null);
  const [keywordsInput, setKeywordsInput] = useState("");

  const ingestAbortRef = useRef<AbortController | null>(null);

  // Tab 2: Filter state
  const [docFilter, setDocFilter] = useState<"all" | KnowledgeStatus>("all");
  const [docSearch, setDocSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Tab 4: Building override & add new pin state
  const [editingBuildingId, setEditingBuildingId] = useState<string | null>(null);
  const [editOpenHours, setEditOpenHours] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editNotice, setEditNotice] = useState("");
  const [newPinName, setNewPinName] = useState("");
  const [newPinCategory, setNewPinCategory] = useState<BuildingCategory>("shop");
  const [newPinHours, setNewPinHours] = useState("09:00 - 20:00 น. (ทุกวัน)");
  const [newPinPhone, setNewPinPhone] = useState("");
  const [newPinLat, setNewPinLat] = useState("");
  const [newPinLng, setNewPinLng] = useState("");
  const [addingPin, setAddingPin] = useState(false);

  const buildStaffWriteHeaders = (): HeadersInit => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (staffSecret.trim()) {
      headers["x-staff-secret"] = staffSecret.trim();
    }
    return headers;
  };

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/portal/staff?workspace=${encodeURIComponent(workspaceId)}`,
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error("load failed");
      const json = (await res.json()) as StaffPortalResponse;
      setData(json);
    } catch {
      setErrorMsg(ui.staffPortal.loadError);
    } finally {
      setLoading(false);
    }
  }, [ui.staffPortal.loadError, workspaceId]);

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    if (!newPinName.trim()) {
      setErrorMsg(
        lang === "en"
          ? "Please enter a place name."
          : lang === "zh"
            ? "请输入场所名称。"
            : "กรุณาระบุชื่อสถานที่หรือร้านค้า"
      );
      return;
    }
    const lat = newPinLat.trim()
      ? Number(newPinLat)
      : workspaceConfig.mapCenter[0];
    const lng = newPinLng.trim()
      ? Number(newPinLng)
      : workspaceConfig.mapCenter[1];
    setAddingPin(true);
    try {
      const res = await fetch("/api/portal/staff", {
        method: "POST",
        headers: buildStaffWriteHeaders(),
        body: JSON.stringify({
          action: "add_location",
          workspaceId,
          location: {
            name: newPinName.trim(),
            category: newPinCategory,
            zone: "external",
            lat,
            lng,
            openHours: newPinHours.trim() || "09:00 - 18:00 น. (ทุกวัน)",
            phone: newPinPhone.trim() || undefined,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? "Cannot add location");
        return;
      }
      setNewPinName("");
      setNewPinPhone("");
      setNewPinLat("");
      setNewPinLng("");
      setFeedback(
        lang === "en"
          ? "Added new place pin to the live map."
          : lang === "zh"
            ? "已将新地点添加到实时地图。"
            : "ปักหมุดสถานที่ใหม่ขึ้นแผนที่สดเรียบร้อยแล้ว"
      );
      await loadData();
    } catch {
      setErrorMsg("Network error");
    } finally {
      setAddingPin(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab") as StaffTab | null;
    if (
      tabParam &&
      ["ingest", "queue", "analytics", "buildings"].includes(tabParam)
    ) {
      setActiveTab(tabParam);
    }
    loadData();
    return () => {
      ingestAbortRef.current?.abort("unmount");
    };
  }, [loadData]);

  useEffect(() => {
    if (!ingesting) {
      setIngestElapsedSec(0);
      return;
    }
    const startMs = Date.now();
    const timer = window.setInterval(() => {
      setIngestElapsedSec(Math.floor((Date.now() - startMs) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [ingesting]);

  function clearMessages() {
    setFeedback(null);
    setErrorMsg(null);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg(t.ingest.imageMaxSizeError);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      setImageBase64(base64);
      setImageMimeType(file.type || "image/jpeg");
      setImageName(file.name);
      setErrorMsg(null);
    };
    reader.readAsDataURL(file);
  }

  function handleCancelIngest() {
    ingestAbortRef.current?.abort("user-cancelled");
  }

  async function handleRunIngest() {
    clearMessages();
    if (!rawText.trim() && !imageBase64) {
      setErrorMsg(t.ingest.emptyInputError);
      return;
    }

    const controller = new AbortController();
    ingestAbortRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort("timeout");
    }, INGEST_TIMEOUT_MS);

    setIngesting(true);
    setIngestElapsedSec(0);

    try {
      const res = await fetch("/api/staff/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          rawText: rawText.trim() || undefined,
          imageBase64: imageBase64 ?? undefined,
          mimeType: imageMimeType ?? undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? t.ingest.extractFailError);
        return;
      }
      const nextDraft = json.draft as StaffIngestDraft;
      setDraft(nextDraft);
      setKeywordsInput((nextDraft.keywords ?? []).join(", "));
      setFeedback(t.ingest.extractSuccess);
    } catch (err) {
      if (
        timedOut ||
        controller.signal.reason === "timeout"
      ) {
        setErrorMsg(t.ingest.timeoutError);
      } else if (
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === "AbortError")
      ) {
        setErrorMsg(t.ingest.cancelledMsg);
      } else {
        setErrorMsg(t.ingest.connectFailError);
      }
    } finally {
      window.clearTimeout(timeoutId);
      ingestAbortRef.current = null;
      setIngesting(false);
    }
  }

  async function handlePublishDraft() {
    if (!draft) return;
    clearMessages();
    setPublishing(true);
    try {
      const parsedKeywords = keywordsInput
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean);

      const res = await fetch("/api/portal/staff", {
        method: "POST",
        headers: buildStaffWriteHeaders(),
        body: JSON.stringify({
          action: "publish_doc",
          doc: {
            ...draft,
            keywords: parsedKeywords.length > 0 ? parsedKeywords : draft.keywords,
            expiresAt: draft.expiresAt?.trim() ? draft.expiresAt.trim() : null,
          },
        }),
      });
      if (res.status === 401) {
        setErrorMsg(t.authRequiredError);
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? t.ingest.publishFailError);
        return;
      }
      setDraft(null);
      setRawText("");
      setImageBase64(null);
      setImageMimeType(null);
      setImageName(null);
      setKeywordsInput("");
      setFeedback(
        `${t.ingest.publishSuccessPrefix}${json.doc.title}${t.ingest.publishSuccessSuffix}`
      );
      await loadData();
    } catch {
      setErrorMsg(t.ingest.publishConnectError);
    } finally {
      setPublishing(false);
    }
  }

  async function handleReviewSubmission(
    submissionId: string,
    decision: "approved" | "rejected"
  ) {
    clearMessages();
    setBusyId(submissionId);
    try {
      const res = await fetch("/api/portal/staff", {
        method: "PATCH",
        headers: buildStaffWriteHeaders(),
        body: JSON.stringify({
          action: "review_submission",
          submissionId,
          decision,
        }),
      });
      if (res.status === 401) {
        setErrorMsg(t.authRequiredError);
        return;
      }
      if (!res.ok) {
        const json = await res.json();
        setErrorMsg(json.error ?? t.queue.reviewFailError);
        return;
      }
      setFeedback(
        decision === "approved" ? t.queue.approvedMsg : t.queue.rejectedMsg
      );
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleDocStatus(doc: KnowledgeEntry) {
    clearMessages();
    const nextStatus: KnowledgeStatus =
      doc.status === "expired" ? "verified" : "expired";
    setBusyId(doc.id);
    try {
      const res = await fetch("/api/portal/staff", {
        method: "PATCH",
        headers: buildStaffWriteHeaders(),
        body: JSON.stringify({
          action: "set_doc_status",
          docId: doc.id,
          status: nextStatus,
        }),
      });
      if (res.status === 401) {
        setErrorMsg(t.authRequiredError);
        return;
      }
      if (!res.ok) {
        setErrorMsg(t.queue.statusFailError);
        return;
      }
      setFeedback(
        nextStatus === "expired"
          ? `${t.queue.docDisabledMsg} (${doc.title})`
          : `${t.queue.docEnabledMsg} (${doc.title})`
      );
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  function startEditBuilding(b: BuildingLocation) {
    setEditingBuildingId(b.id);
    setEditOpenHours(b.openHours);
    setEditPhone(b.phone);
    setEditNotice(b.temporaryNotice ?? "");
  }

  async function handleSaveBuilding(buildingId: string) {
    clearMessages();
    setBusyId(buildingId);
    try {
      const res = await fetch("/api/portal/staff", {
        method: "PATCH",
        headers: buildStaffWriteHeaders(),
        body: JSON.stringify({
          action: "override_building",
          buildingId,
          openHours: editOpenHours.trim(),
          phone: editPhone.trim(),
          temporaryNotice: editNotice.trim(),
        }),
      });
      if (res.status === 401) {
        setErrorMsg(t.authRequiredError);
        return;
      }
      if (!res.ok) {
        setErrorMsg(t.buildings.saveFailError);
        return;
      }
      setEditingBuildingId(null);
      setFeedback(t.buildings.saveSuccessMsg);
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  const pendingQueue = (data?.pendingSubmissions ?? []).filter(
    (s) => s.status === "pending"
  );

  const filteredDocs = (data?.docs ?? []).filter((doc) => {
    const status = doc.status ?? "verified";
    if (docFilter !== "all" && status !== docFilter) return false;
    if (docSearch.trim()) {
      const q = docSearch.trim().toLowerCase();
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.content.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/portal"
          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-[#475569] hover:bg-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.backToHub}
        </Link>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-[#334155]">
            <Database className="h-3 w-3" />
            {data?.storageMode === "firestore" ? "Firestore" : "Memory Demo"}
          </span>
          {data?.authMode && (
            <span
              data-testid="auth-mode-badge"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                data.authMode === "token-protected"
                  ? "bg-slate-900 text-amber-300"
                  : "bg-emerald-50 text-[#006837]"
              }`}
            >
              {data.authMode === "token-protected" ? (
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
          <Link
            href="/student-portal"
            className="rounded-lg bg-[var(--paper-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[#92400E]"
          >
            {t.switchStudent}
          </Link>
        </div>
      </div>

      <div>
        <h1 className="font-heading text-lg font-bold text-[var(--ink)]">
          {t.title}
        </h1>
        <p className="text-xs text-[var(--ink-muted)]">{t.subtitle}</p>
      </div>

      {data?.authMode === "token-protected" && (
        <div className="rounded-xl border border-amber-200 bg-[var(--paper-subtle)] p-3 text-xs">
          <label className="mb-1 flex items-center gap-1.5 font-semibold text-amber-900">
            <Lock className="h-3.5 w-3.5" />
            {t.tokenLabel}
          </label>
          <input
            type="password"
            value={staffSecret}
            onChange={(e) => setStaffSecret(e.target.value)}
            placeholder={t.tokenPlaceholder}
            className="w-full rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs text-[var(--ink)]"
          />
        </div>
      )}

      {/* 4 Tabs */}
      <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-slate-100 p-1">
        {(
          [
            { id: "ingest", label: t.tabs.ingest, icon: Sparkles },
            {
              id: "queue",
              label: `${t.tabs.queue} (${pendingQueue.length})`,
              icon: Layers,
            },
            { id: "analytics", label: t.tabs.analytics, icon: BarChart3 },
            { id: "buildings", label: t.tabs.buildings, icon: Building2 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`staff-tab-${tab.id}`}
              onClick={() => {
                clearMessages();
                setActiveTab(tab.id);
              }}
              className={`flex min-h-[44px] flex-col items-center justify-center rounded-lg px-1 py-1.5 text-[11px] font-semibold transition ${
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
          data-testid="staff-feedback"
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
          {/* TAB 1: AI INGESTION */}
          {activeTab === "ingest" && (
            <section className="space-y-3 rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-sm font-bold text-[var(--ink)]">
                  {t.ingest.heading}
                </h2>
                <button
                  type="button"
                  data-testid="fill-sample-notice-btn"
                  onClick={() => {
                    setRawText(SAMPLE_STAFF_NOTICE);
                    setErrorMsg(null);
                  }}
                  className="shrink-0 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#006837] hover:bg-emerald-100"
                >
                  {t.ingest.fillSampleBtn}
                </button>
              </div>

              <textarea
                data-testid="staff-ingest-textarea"
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={t.ingest.textareaPlaceholder}
                className="w-full rounded-xl border border-[#CBD5E1] p-3 text-xs leading-relaxed text-[var(--ink)] focus:border-[#006837] focus:outline-none"
              />

              <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[var(--paper)] px-3 py-2 text-xs font-medium text-[#475569] hover:border-[#006837]">
                <ImagePlus className="h-4 w-4 text-[#006837]" />
                <span>
                  {imageName
                    ? `${t.ingest.imageAttachedPrefix}${imageName}`
                    : t.ingest.uploadImageHint}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="run-ingest-btn"
                  disabled={ingesting}
                  onClick={handleRunIngest}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#006837] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#00522B] disabled:opacity-60"
                >
                  {ingesting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>
                        {t.ingest.runningBtn} ({ingestElapsedSec}s / 25s)
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>{t.ingest.runBtn}</span>
                    </>
                  )}
                </button>

                {ingesting && (
                  <button
                    type="button"
                    data-testid="cancel-ingest-btn"
                    onClick={handleCancelIngest}
                    className="min-h-[44px] shrink-0 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    {t.ingest.cancelBtn}
                  </button>
                )}
              </div>

              {ingesting && (
                <p
                  data-testid="ingest-elapsed-status"
                  className="text-center text-[11px] text-[var(--ink-muted)]"
                >
                  {t.ingest.elapsedHint}: {ingestElapsedSec}s / 25s
                </p>
              )}

              {draft && (
                <div
                  data-testid="ingest-draft-form"
                  className="mt-4 space-y-3 rounded-xl border border-[var(--rule)] bg-emerald-50/40 p-3.5"
                >
                  <p className="text-xs font-bold text-[#006837]">
                    {t.ingest.draftHeading}
                  </p>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                      {t.ingest.draftTitleLabel}
                    </label>
                    <input
                      data-testid="draft-title-input"
                      type="text"
                      value={draft.title}
                      onChange={(e) =>
                        setDraft({ ...draft, title: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[var(--ink)]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                        {t.ingest.zoneLabel}
                      </label>
                      <select
                        value={draft.zone ?? "campus"}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            zone: e.target.value as DomainZone,
                          })
                        }
                        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs text-[var(--ink)]"
                      >
                        <option value="campus">{t.ingest.zoneCampus}</option>
                        <option value="external">{t.ingest.zoneExternal}</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                        {t.ingest.expiresLabel}
                      </label>
                      <input
                        type="date"
                        value={draft.expiresAt ?? ""}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            expiresAt: e.target.value || null,
                          })
                        }
                        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs text-[var(--ink)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                      {t.ingest.categoryLabel}
                    </label>
                    <select
                      value={draft.category}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          category: e.target.value as KnowledgeCategory,
                        })
                      }
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs text-[var(--ink)]"
                    >
                      {Object.entries(t.categories).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                      {t.ingest.rolesLabel}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {t.roles.map((r) => {
                        const checked = draft.roles.includes(r.id);
                        return (
                          <label
                            key={r.id}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const next = e.target.checked
                                  ? [...draft.roles, r.id]
                                  : draft.roles.filter((x) => x !== r.id);
                                setDraft({
                                  ...draft,
                                  roles: next.length > 0 ? next : ["student"],
                                });
                              }}
                            />
                            {r.label}
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                      {t.ingest.contentLabel}
                    </label>
                    <textarea
                      rows={3}
                      value={draft.content}
                      onChange={(e) =>
                        setDraft({ ...draft, content: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white p-2.5 text-xs leading-relaxed text-[var(--ink)]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                      {t.ingest.keywordsLabel}
                    </label>
                    <input
                      type="text"
                      value={keywordsInput}
                      onChange={(e) => setKeywordsInput(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[var(--ink)]"
                    />
                  </div>

                  <button
                    type="button"
                    data-testid="publish-draft-btn"
                    disabled={publishing}
                    onClick={handlePublishDraft}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink)] text-white px-4 py-2.5 text-sm font-bold text-[var(--ink)] hover:bg-[#E5A710] disabled:opacity-60"
                  >
                    {publishing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FilePlus2 className="h-4 w-4" />
                    )}
                    {t.ingest.publishBtn}
                  </button>
                </div>
              )}
            </section>
          )}

          {/* TAB 2: QUEUE & KNOWLEDGE BASE */}
          {activeTab === "queue" && (
            <div className="space-y-4">
              <section className="space-y-2.5 rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm">
                <h2 className="font-heading text-sm font-bold text-[var(--ink)]">
                  {t.queue.pendingHeading} ({pendingQueue.length})
                </h2>
                {pendingQueue.length === 0 ? (
                  <p className="rounded-xl bg-[var(--paper)] p-3 text-xs text-[var(--ink-muted)]">
                    {t.queue.emptyPending}
                  </p>
                ) : (
                  pendingQueue.map((item) => (
                    <div
                      key={item.id}
                      data-testid={`pending-submission-${item.id}`}
                      className="rounded-xl border border-amber-200 bg-[var(--paper-subtle)]/40 p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-[var(--ink)]">{item.title}</p>
                        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          {t.categories[item.category] ?? item.category}
                        </span>
                      </div>
                      <p className="mt-1 leading-relaxed text-[#475569]">
                        {item.content}
                      </p>
                      <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                        {t.queue.submitterPrefix} {item.submitterName}
                        {item.expiresAt
                          ? ` • ${t.queue.expiresPrefix} ${item.expiresAt}`
                          : ""}
                      </p>
                      <div className="mt-2.5 flex gap-2">
                        <button
                          type="button"
                          data-testid={`approve-submission-${item.id}`}
                          disabled={busyId === item.id}
                          onClick={() =>
                            handleReviewSubmission(item.id, "approved")
                          }
                          className="flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-lg bg-[#006837] px-3 text-xs font-semibold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t.queue.approveBtn}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() =>
                            handleReviewSubmission(item.id, "rejected")
                          }
                          className="flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-lg border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-700"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {t.queue.rejectBtn}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </section>

              <section className="space-y-3 rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-heading text-sm font-bold text-[var(--ink)]">
                    {t.queue.kbHeading} ({filteredDocs.length})
                  </h2>
                </div>

                <input
                  type="text"
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                  placeholder={t.queue.searchPlaceholder}
                  className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs text-[var(--ink)]"
                />

                <div className="flex gap-1.5 text-[11px]">
                  {(
                    [
                      { id: "all", label: t.queue.filterAll },
                      { id: "verified", label: t.queue.filterVerified },
                      { id: "expired", label: t.queue.filterExpired },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setDocFilter(f.id)}
                      className={`min-h-[32px] rounded-full px-3 font-semibold ${
                        docFilter === f.id
                          ? "bg-[#006837] text-white"
                          : "bg-slate-100 text-[#475569]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  {filteredDocs.map((doc) => {
                    const isExpired = doc.status === "expired";
                    return (
                      <div
                        key={doc.id}
                        className="rounded-xl border border-[var(--rule)] p-3 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-[var(--ink)]">{doc.title}</p>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              isExpired
                                ? "bg-slate-200 text-slate-700"
                                : "bg-emerald-50 text-[#006837]"
                            }`}
                          >
                            {isExpired
                              ? t.queue.statusExpired
                              : t.queue.statusVerified}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[#475569]">
                          {doc.content}
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                          <span>
                            {doc.source}
                            {doc.expiresAt
                              ? ` • ${t.queue.expiresPrefix} ${doc.expiresAt}`
                              : ""}
                          </span>
                          <button
                            type="button"
                            disabled={busyId === doc.id}
                            onClick={() => handleToggleDocStatus(doc)}
                            className="shrink-0 rounded-lg border border-[#CBD5E1] px-2.5 py-1 font-semibold text-[#334155] hover:bg-slate-50"
                          >
                            {isExpired ? t.queue.enableBtn : t.queue.expireBtn}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: ANALYTICS */}
          {activeTab === "analytics" && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-2xl border border-[var(--rule)] bg-white p-3 text-center shadow-sm">
                  <p className="text-lg font-bold text-[var(--ink)]">
                    {data?.analytics.totalQueries ?? 0}
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    {t.analytics.totalQueries}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--rule)] bg-white p-3 text-center shadow-sm">
                  <p className="text-lg font-bold text-[#006837]">
                    {data?.analytics.answeredRate ?? 0}%
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    {t.analytics.answeredRate}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--rule)] bg-white p-3 text-center shadow-sm">
                  <p className="text-lg font-bold text-[#B45309]">
                    {data?.analytics.cacheHitRate ?? 0}%
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    {t.analytics.cacheHit}
                  </p>
                </div>
              </div>

              <section className="space-y-2.5 rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-600" />
                  <h2 className="font-heading text-sm font-bold text-[var(--ink)]">
                    {t.analytics.gapsHeading}
                  </h2>
                </div>
                {(data?.analytics.unansweredQueries ?? []).length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)]">
                    {t.analytics.emptyGaps}
                  </p>
                ) : (
                  (data?.analytics.unansweredQueries ?? []).map((q) => (
                    <div
                      key={q.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-rose-100 bg-rose-50/40 p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[var(--ink)]">{q.query}</p>
                        <p className="text-[11px] text-[var(--ink-muted)]">
                          {t.analytics.rolePrefix} {q.role}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setRawText(
                            `${t.analytics.gapTemplatePrefix}${q.query}${t.analytics.gapTemplateSuffix}`
                          );
                          setActiveTab("ingest");
                        }}
                        className="shrink-0 rounded-lg bg-[#006837] px-2.5 py-1.5 text-[11px] font-semibold text-white"
                      >
                        {t.analytics.fillGapBtn}
                      </button>
                    </div>
                  ))
                )}
              </section>

              <section className="space-y-2 rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm">
                <h2 className="font-heading text-sm font-bold text-[var(--ink)]">
                  {t.analytics.topHeading}
                </h2>
                {(data?.analytics.topQueries ?? []).length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)]">
                    {t.analytics.emptyTop}
                  </p>
                ) : (
                  (data?.analytics.topQueries ?? []).map((item) => (
                    <div
                      key={item.query}
                      className="flex items-center justify-between rounded-lg bg-[var(--paper)] px-3 py-2 text-xs"
                    >
                      <span className="truncate text-[var(--ink)]">
                        {item.query}
                      </span>
                      <span className="ml-2 shrink-0 font-bold text-[#006837]">
                        {item.count} {t.analytics.countSuffix}
                      </span>
                    </div>
                  ))
                )}
              </section>
            </div>
          )}

          {/* TAB 4: BUILDINGS & ADD NEW MAP PIN */}
          {activeTab === "buildings" && (
            <section className="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--sheet)] p-4 shadow-xs">
              <form
                onSubmit={handleAddLocation}
                className="space-y-3 rounded-xl border border-[var(--rule)] bg-[var(--paper)] p-3.5"
              >
                <p className="text-xs font-bold text-[var(--ink)]">
                  {lang === "en"
                    ? `Add New Place / Shop Pin (${workspaceConfig.shortName.en})`
                    : lang === "zh"
                      ? `新增地图门店/场所坐标（${workspaceConfig.shortName.zh}）`
                      : `เพิ่มหมุดสถานที่ / ร้านค้าใหม่ (${workspaceConfig.shortName.th})`}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={newPinName}
                    onChange={(e) => setNewPinName(e.target.value)}
                    placeholder={
                      lang === "en"
                        ? "Place or shop name"
                        : lang === "zh"
                          ? "店铺或场所名称"
                          : "ชื่อร้านค้า หรือสถานที่"
                    }
                    className="min-h-[40px] rounded-lg border border-[var(--rule-strong)] bg-[var(--sheet)] px-3 text-xs text-[var(--ink)]"
                  />
                  <select
                    value={newPinCategory}
                    onChange={(e) =>
                      setNewPinCategory(e.target.value as BuildingCategory)
                    }
                    className="min-h-[40px] rounded-lg border border-[var(--rule-strong)] bg-[var(--sheet)] px-3 text-xs text-[var(--ink)]"
                  >
                    <option value="shop">Shop / Market</option>
                    <option value="food">Food / Cafe</option>
                    <option value="tourism">Tourism / Landmark</option>
                    <option value="office">Civic / Office</option>
                    <option value="health">Health / Clinic</option>
                  </select>
                  <input
                    type="text"
                    value={newPinHours}
                    onChange={(e) => setNewPinHours(e.target.value)}
                    placeholder="09:00 - 20:00 น. (ทุกวัน)"
                    className="min-h-[40px] rounded-lg border border-[var(--rule-strong)] bg-[var(--sheet)] px-3 text-xs text-[var(--ink)]"
                  />
                  <input
                    type="text"
                    value={newPinPhone}
                    onChange={(e) => setNewPinPhone(e.target.value)}
                    placeholder={
                      lang === "en"
                        ? "Phone (optional)"
                        : lang === "zh"
                          ? "联系电话（选填）"
                          : "เบอร์โทรติดต่อ (ถ้ามี)"
                    }
                    className="min-h-[40px] rounded-lg border border-[var(--rule-strong)] bg-[var(--sheet)] px-3 text-xs text-[var(--ink)]"
                  />
                  <input
                    type="number"
                    step="any"
                    value={newPinLat}
                    onChange={(e) => setNewPinLat(e.target.value)}
                    placeholder={`Lat (${workspaceConfig.mapCenter[0]})`}
                    className="font-numeric min-h-[40px] rounded-lg border border-[var(--rule-strong)] bg-[var(--sheet)] px-3 text-xs text-[var(--ink)]"
                  />
                  <input
                    type="number"
                    step="any"
                    value={newPinLng}
                    onChange={(e) => setNewPinLng(e.target.value)}
                    placeholder={`Lng (${workspaceConfig.mapCenter[1]})`}
                    className="font-numeric min-h-[40px] rounded-lg border border-[var(--rule-strong)] bg-[var(--sheet)] px-3 text-xs text-[var(--ink)]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={addingPin}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[var(--cta-brand)] px-4 text-xs font-semibold text-white transition hover:bg-[var(--cta-brand-hover)] disabled:opacity-60"
                >
                  {addingPin
                    ? "..."
                    : lang === "en"
                      ? "Pin to Live Map"
                      : lang === "zh"
                        ? "添加到实时地图"
                        : "ปักหมุดขึ้นแผนที่สด"}
                </button>
              </form>

              <h2 className="font-display text-sm font-bold text-[var(--ink)]">
                {t.buildings.heading}
              </h2>
              <div className="space-y-2.5">
                {(data?.buildings ?? []).map((b) => {
                  const isEditing = editingBuildingId === b.id;
                  return (
                    <div
                      key={b.id}
                      data-testid={`building-row-${b.id}`}
                      className="rounded-xl border border-[var(--rule)] p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-[var(--ink)]">
                            {getLocalizedLocationName(b, lang)}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[#475569]">
                            <Clock className="h-3.5 w-3.5 text-[#006837]" />
                            {getLocalizedOpenHours(b, lang)} • {b.phone}
                          </p>
                          {b.temporaryNotice && (
                            <p className="mt-1 rounded-md bg-[var(--paper-subtle)] px-2 py-1 text-[11px] font-medium text-amber-800">
                              {t.buildings.noticePrefix} {b.temporaryNotice}
                            </p>
                          )}
                        </div>
                        {!isEditing && (
                          <button
                            type="button"
                            data-testid={`edit-building-${b.id}`}
                            onClick={() => startEditBuilding(b)}
                            className="shrink-0 rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 font-semibold text-[#334155] hover:bg-slate-50"
                          >
                            {t.buildings.editBtn}
                          </button>
                        )}
                      </div>

                      {isEditing && (
                        <div className="mt-3 space-y-2 border-t border-[var(--rule)] pt-3">
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                              {t.buildings.hoursLabel}
                            </label>
                            <input
                              data-testid={`input-hours-${b.id}`}
                              type="text"
                              value={editOpenHours}
                              onChange={(e) => setEditOpenHours(e.target.value)}
                              className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs text-[var(--ink)]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                              {t.buildings.phoneLabel}
                            </label>
                            <input
                              type="text"
                              value={editPhone}
                              onChange={(e) => setEditPhone(e.target.value)}
                              className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs text-[var(--ink)]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                              {t.buildings.tempNoticeLabel}
                            </label>
                            <input
                              data-testid={`input-notice-${b.id}`}
                              type="text"
                              value={editNotice}
                              onChange={(e) => setEditNotice(e.target.value)}
                              placeholder={t.buildings.tempNoticePlaceholder}
                              className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs text-[var(--ink)]"
                            />
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              data-testid={`save-building-${b.id}`}
                              disabled={busyId === b.id}
                              onClick={() => handleSaveBuilding(b.id)}
                              className="min-h-[40px] flex-1 rounded-lg bg-[#006837] font-semibold text-white"
                            >
                              {t.buildings.saveBtn}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingBuildingId(null)}
                              className="min-h-[40px] flex-1 rounded-lg border border-[#CBD5E1] font-semibold text-[#475569]"
                            >
                              {t.buildings.cancelBtn}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
