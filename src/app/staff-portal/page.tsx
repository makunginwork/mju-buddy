"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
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
  Sparkles,
  XCircle,
} from "lucide-react";
import type {
  BuildingLocation,
  DomainZone,
  KnowledgeCategory,
  KnowledgeEntry,
  KnowledgeStatus,
  PendingSubmission,
  QueryLogItem,
  StaffIngestDraft,
  UserRole,
} from "@/types";

type StaffTab = "ingest" | "queue" | "analytics" | "buildings";

interface StaffPortalResponse {
  storageMode: "firestore" | "memory-demo";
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

const CATEGORY_LABELS: Record<KnowledgeCategory, string> = {
  academic: "วิชาการ/ทะเบียน",
  activity: "กิจกรรม/ชมรม",
  scholarship: "ทุนการศึกษา",
  transport: "รถราง/เดินทาง",
  campus: "สถานที่/บริการ",
  staff: "งานบุคลากร",
  visitor: "ผู้มาติดต่อ",
  health: "สุขภาพ/พยาบาล",
  shop: "ร้านค้าชุมชน/รอบมอ",
  tourism: "ท่องเที่ยว/ภายนอก",
};

const ROLE_LABELS: { id: UserRole; label: string }[] = [
  { id: "student", label: "นักศึกษา" },
  { id: "staff", label: "บุคลากร" },
  { id: "visitor", label: "ผู้มาติดต่อ" },
];

export default function StaffPortalPage() {
  const [activeTab, setActiveTab] = useState<StaffTab>("ingest");
  const [data, setData] = useState<StaffPortalResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Tab 1: AI Ingest state
  const [rawText, setRawText] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [ingesting, setIngesting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [draft, setDraft] = useState<StaffIngestDraft | null>(null);
  const [keywordsInput, setKeywordsInput] = useState("");

  // Tab 2: Filter state
  const [docFilter, setDocFilter] = useState<"all" | KnowledgeStatus>("all");
  const [docSearch, setDocSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Tab 4: Building override state
  const [editingBuildingId, setEditingBuildingId] = useState<string | null>(null);
  const [editOpenHours, setEditOpenHours] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editNotice, setEditNotice] = useState("");

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/portal/staff", { cache: "no-store" });
      if (!res.ok) throw new Error("โหลดข้อมูลไม่สำเร็จ");
      const json = (await res.json()) as StaffPortalResponse;
      setData(json);
    } catch {
      setErrorMsg("ไม่สามารถโหลดข้อมูลหลังบ้านบุคลากรได้");
    } finally {
      setLoading(false);
    }
  }, []);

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
  }, [loadData]);

  function clearMessages() {
    setFeedback(null);
    setErrorMsg(null);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg("ไฟล์ภาพต้องมีขนาดไม่เกิน 4MB");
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

  async function handleRunIngest() {
    clearMessages();
    if (!rawText.trim() && !imageBase64) {
      setErrorMsg("กรุณาใส่ข้อความประกาศหรืออัปโหลดรูปภาพก่อน");
      return;
    }
    setIngesting(true);
    try {
      const res = await fetch("/api/staff/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText: rawText.trim() || undefined,
          imageBase64: imageBase64 ?? undefined,
          mimeType: imageMimeType ?? undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? "AI สกัดข้อมูลไม่สำเร็จ");
        return;
      }
      const nextDraft = json.draft as StaffIngestDraft;
      setDraft(nextDraft);
      setKeywordsInput((nextDraft.keywords ?? []).join(", "));
      setFeedback("AI สกัดโครงสร้างข้อมูลเรียบร้อย ตรวจสอบและกดเผยแพร่ได้เลย");
    } catch {
      setErrorMsg("เชื่อมต่อบริการ AI ไม่สำเร็จ");
    } finally {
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "publish_doc",
          doc: {
            ...draft,
            keywords: parsedKeywords.length > 0 ? parsedKeywords : draft.keywords,
            expiresAt: draft.expiresAt?.trim() ? draft.expiresAt.trim() : null,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? "เผยแพร่ข้อมูลไม่สำเร็จ");
        return;
      }
      setDraft(null);
      setRawText("");
      setImageBase64(null);
      setImageMimeType(null);
      setImageName(null);
      setKeywordsInput("");
      setFeedback(
        `เผยแพร่ "${json.doc.title}" ลงฐานความรู้เรียบร้อย ตอนนี้แชท AI สามารถตอบคำถามเรื่องนี้ได้ทันที`
      );
      await loadData();
    } catch {
      setErrorMsg("บันทึกข้อมูลลงฐานความรู้ไม่สำเร็จ");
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "review_submission",
          submissionId,
          decision,
        }),
      });
      if (!res.ok) {
        const json = await res.json();
        setErrorMsg(json.error ?? "อัปเดตสถานะคำขอไม่สำเร็จ");
        return;
      }
      setFeedback(
        decision === "approved"
          ? "อนุมัติและเพิ่มข่าวเข้าฐานความรู้ AI แล้ว"
          : "ปฏิเสธคำขอแล้ว"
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_doc_status",
          docId: doc.id,
          status: nextStatus,
        }),
      });
      if (!res.ok) {
        setErrorMsg("เปลี่ยนสถานะเอกสารไม่สำเร็จ");
        return;
      }
      setFeedback(
        nextStatus === "expired"
          ? `ปิดใช้งานประกาศ "${doc.title}" แล้ว (AI จะไม่นำมาตอบ)`
          : `เปิดใช้งานประกาศ "${doc.title}" อีกครั้งแล้ว`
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "override_building",
          buildingId,
          openHours: editOpenHours.trim(),
          phone: editPhone.trim(),
          temporaryNotice: editNotice.trim(),
        }),
      });
      if (!res.ok) {
        setErrorMsg("บันทึกเวลาทำการอาคารไม่สำเร็จ");
        return;
      }
      setEditingBuildingId(null);
      setFeedback(
        "อัปเดตเวลาเปิด-ปิดและประกาศชั่วคราวเรียบร้อย (ซิงก์กับหน้าแผนที่และแชท AI ทันที)"
      );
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
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/portal"
          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-[#475569] hover:bg-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          พอร์ทัลหลัก
        </Link>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-[#334155]">
            <Database className="h-3 w-3" />
            {data?.storageMode === "firestore" ? "Firestore" : "Memory Demo"}
          </span>
          <Link
            href="/student-portal"
            className="rounded-lg bg-[#FDB913]/25 px-2.5 py-1 text-[11px] font-semibold text-[#92400E]"
          >
            สลับฝั่งนักศึกษา
          </Link>
        </div>
      </div>

      <div>
        <h1 className="font-heading text-lg font-bold text-[#0F172A]">
          หลังบ้านบุคลากร (Staff Portal)
        </h1>
        <p className="text-xs text-[#64748B]">
          จัดการฐานความรู้ AI, ตรวจสอบข่าวชมรม, ดูคำถามตกหล่น และเวลาอาคาร
        </p>
      </div>

      {/* 4 Tabs */}
      <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-slate-100 p-1">
        {(
          [
            { id: "ingest", label: "นำเข้า AI", icon: Sparkles },
            {
              id: "queue",
              label: `คลัง (${pendingQueue.length})`,
              icon: Layers,
            },
            { id: "analytics", label: "สถิติ", icon: BarChart3 },
            { id: "buildings", label: "อาคาร", icon: Building2 },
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
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          data-testid="staff-feedback"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900"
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
        <div className="flex items-center justify-center py-12 text-xs text-[#64748B]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          กำลังโหลดข้อมูล...
        </div>
      ) : (
        <>
          {/* TAB 1: AI INGESTION */}
          {activeTab === "ingest" && (
            <section className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-sm font-bold text-[#0F172A]">
                  1. อัปโหลดประกาศให้ AI สกัดลงฐานความรู้
                </h2>
                <button
                  type="button"
                  data-testid="fill-sample-notice-btn"
                  onClick={() => {
                    setRawText(SAMPLE_STAFF_NOTICE);
                    setErrorMsg(null);
                  }}
                  className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#006837] hover:bg-emerald-100"
                >
                  เติมตัวอย่างประกาศ
                </button>
              </div>

              <textarea
                data-testid="staff-ingest-textarea"
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="วางข้อความประกาศ ทุนการศึกษา กำหนดการลงทะเบียน หรือข่าวประชาสัมพันธ์..."
                className="w-full rounded-xl border border-[#CBD5E1] p-3 text-xs leading-relaxed text-[#0F172A] focus:border-[#006837] focus:outline-none"
              />

              <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#475569] hover:border-[#006837]">
                <ImagePlus className="h-4 w-4 text-[#006837]" />
                <span>
                  {imageName
                    ? `แนบภาพแล้ว: ${imageName}`
                    : "หรือแนบรูปภาพ/โปสเตอร์ประกาศ (ไม่เกิน 4MB)"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                data-testid="run-ingest-btn"
                disabled={ingesting}
                onClick={handleRunIngest}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#006837] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#00522B] disabled:opacity-60"
              >
                {ingesting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    AI กำลังสกัดโครงสร้างประกาศ...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    สกัดข้อมูลด้วย Gemini AI
                  </>
                )}
              </button>

              {draft && (
                <div
                  data-testid="ingest-draft-form"
                  className="mt-4 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5"
                >
                  <p className="text-xs font-bold text-[#006837]">
                    ร่างข้อมูลที่ AI สกัดได้ (ตรวจสอบ/แก้ไขก่อนเผยแพร่)
                  </p>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                      หัวข้อประกาศ
                    </label>
                    <input
                      data-testid="draft-title-input"
                      type="text"
                      value={draft.title}
                      onChange={(e) =>
                        setDraft({ ...draft, title: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                        โซนข้อมูล (Scale Scope)
                      </label>
                      <select
                        value={draft.zone ?? "campus"}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            zone: e.target.value as DomainZone,
                          })
                        }
                        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs text-[#0F172A]"
                      >
                        <option value="campus">ใน ม.แม่โจ้ (Pilot)</option>
                        <option value="external">รอบมอ &amp; ท่องเที่ยวภายนอก</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                        วันหมดอายุ (TTL)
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
                        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs text-[#0F172A]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                      หมวดหมู่
                    </label>
                    <select
                      value={draft.category}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          category: e.target.value as KnowledgeCategory,
                        })
                      }
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs text-[#0F172A]"
                    >
                      {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                      กลุ่มเป้าหมาย
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {ROLE_LABELS.map((r) => {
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
                      เนื้อหาสรุปให้ AI ตอบ
                    </label>
                    <textarea
                      rows={3}
                      value={draft.content}
                      onChange={(e) =>
                        setDraft({ ...draft, content: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white p-2.5 text-xs leading-relaxed text-[#0F172A]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                      คำค้นหา (คั่นด้วยลูกน้ำ)
                    </label>
                    <input
                      type="text"
                      value={keywordsInput}
                      onChange={(e) => setKeywordsInput(e.target.value)}
                      className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A]"
                    />
                  </div>

                  <button
                    type="button"
                    data-testid="publish-draft-btn"
                    disabled={publishing}
                    onClick={handlePublishDraft}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#FDB913] px-4 py-2.5 text-sm font-bold text-[#0F172A] hover:bg-[#E5A710] disabled:opacity-60"
                  >
                    {publishing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FilePlus2 className="h-4 w-4" />
                    )}
                    ยืนยันเผยแพร่ลงฐานความรู้
                  </button>
                </div>
              )}
            </section>
          )}

          {/* TAB 2: QUEUE & KNOWLEDGE BASE */}
          {activeTab === "queue" && (
            <div className="space-y-4">
              <section className="space-y-2.5 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
                <h2 className="font-heading text-sm font-bold text-[#0F172A]">
                  คิวข่าวจากนักศึกษา/ชมรม ({pendingQueue.length})
                </h2>
                {pendingQueue.length === 0 ? (
                  <p className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                    ยังไม่มีข่าวรออนุมัติในขณะนี้
                  </p>
                ) : (
                  pendingQueue.map((item) => (
                    <div
                      key={item.id}
                      data-testid={`pending-submission-${item.id}`}
                      className="rounded-xl border border-amber-200 bg-amber-50/40 p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-[#0F172A]">{item.title}</p>
                        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          {CATEGORY_LABELS[item.category] ?? item.category}
                        </span>
                      </div>
                      <p className="mt-1 leading-relaxed text-[#475569]">
                        {item.content}
                      </p>
                      <p className="mt-1.5 text-[11px] text-[#64748B]">
                        ผู้ส่ง: {item.submitterName}
                        {item.expiresAt ? ` • หมดอายุ ${item.expiresAt}` : ""}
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
                          อนุมัติเผยแพร่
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
                          ไม่อนุมัติ
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </section>

              <section className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-heading text-sm font-bold text-[#0F172A]">
                    คลังความรู้ในระบบ ({filteredDocs.length})
                  </h2>
                </div>

                <input
                  type="text"
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                  placeholder="ค้นหาหัวข้อหรือเนื้อหา..."
                  className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A]"
                />

                <div className="flex gap-1.5 text-[11px]">
                  {(
                    [
                      { id: "all", label: "ทั้งหมด" },
                      { id: "verified", label: "ใช้งานอยู่" },
                      { id: "expired", label: "หมดอายุแล้ว" },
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
                        className="rounded-xl border border-[#E2E8F0] p-3 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-[#0F172A]">{doc.title}</p>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              isExpired
                                ? "bg-slate-200 text-slate-700"
                                : "bg-emerald-50 text-[#006837]"
                            }`}
                          >
                            {isExpired ? "หมดอายุ" : "Verified"}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[#475569]">
                          {doc.content}
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                          <span>
                            {doc.source}
                            {doc.expiresAt ? ` • หมดอายุ ${doc.expiresAt}` : ""}
                          </span>
                          <button
                            type="button"
                            disabled={busyId === doc.id}
                            onClick={() => handleToggleDocStatus(doc)}
                            className="rounded-lg border border-[#CBD5E1] px-2.5 py-1 font-semibold text-[#334155] hover:bg-slate-50"
                          >
                            {isExpired ? "เปิดใช้งาน" : "ตั้งเป็นหมดอายุ"}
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
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3 text-center shadow-sm">
                  <p className="text-lg font-bold text-[#0F172A]">
                    {data?.analytics.totalQueries ?? 0}
                  </p>
                  <p className="text-[11px] text-[#64748B]">คำถามสะสม</p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3 text-center shadow-sm">
                  <p className="text-lg font-bold text-[#006837]">
                    {data?.analytics.answeredRate ?? 0}%
                  </p>
                  <p className="text-[11px] text-[#64748B]">คลังมีคำตอบ</p>
                </div>
                <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3 text-center shadow-sm">
                  <p className="text-lg font-bold text-[#B45309]">
                    {data?.analytics.cacheHitRate ?? 0}%
                  </p>
                  <p className="text-[11px] text-[#64748B]">Cache Hit</p>
                </div>
              </div>

              <section className="space-y-2.5 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-600" />
                  <h2 className="font-heading text-sm font-bold text-[#0F172A]">
                    คำถามที่ AI ยังไม่มีข้อมูลในคลัง (Knowledge Gaps)
                  </h2>
                </div>
                {(data?.analytics.unansweredQueries ?? []).length === 0 ? (
                  <p className="text-xs text-[#64748B]">
                    ยังไม่มีคำถามที่ตกหล่นในระบบ
                  </p>
                ) : (
                  (data?.analytics.unansweredQueries ?? []).map((q) => (
                    <div
                      key={q.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-rose-100 bg-rose-50/40 p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#0F172A]">{q.query}</p>
                        <p className="text-[11px] text-[#64748B]">
                          บทบาท: {q.role}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setRawText(
                            `ข้อมูลตอบคำถามเรื่อง "${q.query}": [ระบุรายละเอียดสถานที่ เวลา และขั้นตอนที่นี่]`
                          );
                          setActiveTab("ingest");
                        }}
                        className="shrink-0 rounded-lg bg-[#006837] px-2.5 py-1.5 text-[11px] font-semibold text-white"
                      >
                        เติมข้อมูลแก้ช่องว่าง
                      </button>
                    </div>
                  ))
                )}
              </section>

              <section className="space-y-2 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
                <h2 className="font-heading text-sm font-bold text-[#0F172A]">
                  คำถามที่พบบ่อย
                </h2>
                {(data?.analytics.topQueries ?? []).length === 0 ? (
                  <p className="text-xs text-[#64748B]">ยังไม่มีประวัติคำถาม</p>
                ) : (
                  (data?.analytics.topQueries ?? []).map((item) => (
                    <div
                      key={item.query}
                      className="flex items-center justify-between rounded-lg bg-[#F8FAFC] px-3 py-2 text-xs"
                    >
                      <span className="truncate text-[#0F172A]">
                        {item.query}
                      </span>
                      <span className="ml-2 shrink-0 font-bold text-[#006837]">
                        {item.count} ครั้ง
                      </span>
                    </div>
                  ))
                )}
              </section>
            </div>
          )}

          {/* TAB 4: BUILDINGS */}
          {activeTab === "buildings" && (
            <section className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
              <h2 className="font-heading text-sm font-bold text-[#0F172A]">
                เวลาเปิด-ปิดอาคารและประกาศชั่วคราว (Time-Aware)
              </h2>
              <div className="space-y-2.5">
                {(data?.buildings ?? []).map((b) => {
                  const isEditing = editingBuildingId === b.id;
                  return (
                    <div
                      key={b.id}
                      data-testid={`building-row-${b.id}`}
                      className="rounded-xl border border-[#E2E8F0] p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#0F172A]">{b.name}</p>
                          <p className="mt-0.5 flex items-center gap-1 text-[#475569]">
                            <Clock className="h-3.5 w-3.5 text-[#006837]" />
                            {b.openHours} • {b.phone}
                          </p>
                          {b.temporaryNotice && (
                            <p className="mt-1 rounded-md bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800">
                              ประกาศ: {b.temporaryNotice}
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
                            แก้ไข
                          </button>
                        )}
                      </div>

                      {isEditing && (
                        <div className="mt-3 space-y-2 border-t border-[#E2E8F0] pt-3">
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                              เวลาทำการ (เช่น จ.-ศ. 08:30-16:30 หรือ ปิดชั่วคราว)
                            </label>
                            <input
                              data-testid={`input-hours-${b.id}`}
                              type="text"
                              value={editOpenHours}
                              onChange={(e) => setEditOpenHours(e.target.value)}
                              className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs text-[#0F172A]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                              เบอร์ติดต่อ
                            </label>
                            <input
                              type="text"
                              value={editPhone}
                              onChange={(e) => setEditPhone(e.target.value)}
                              className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs text-[#0F172A]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                              ประกาศชั่วคราว (แสดงบนแผนที่ทันที)
                            </label>
                            <input
                              data-testid={`input-notice-${b.id}`}
                              type="text"
                              value={editNotice}
                              onChange={(e) => setEditNotice(e.target.value)}
                              placeholder="เช่น ปิดทำการช่วงซ้อมรับปริญญา 13:00-16:00"
                              className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-2 text-xs text-[#0F172A]"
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
                              บันทึก
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingBuildingId(null)}
                              className="min-h-[40px] flex-1 rounded-lg border border-[#CBD5E1] font-semibold text-[#475569]"
                            >
                              ยกเลิก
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
