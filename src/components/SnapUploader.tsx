"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BookmarkPlus,
  CalendarClock,
  CalendarPlus,
  Camera,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Download,
  ExternalLink,
  FileText,
  ImagePlus,
  Loader2,
  MapPin,
  Maximize2,
  ShieldCheck,
  Sparkles,
  Square,
  Store,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";
import { buildGoogleCalendarUrl, buildIcsDataUri } from "@/lib/calendar";
import { getLocalizedRoleMeta, UI_COPY } from "@/lib/i18n";
import { buildGoogleMapsQueryUrl } from "@/lib/tram";
import type { AppLanguage, SnapApiResponse } from "@/types";

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_DIMENSION = 1024;
const ANALYZE_TIMEOUT_MS = 28_000;
const ANALYZE_TIMEOUT_SECONDS = Math.round(ANALYZE_TIMEOUT_MS / 1000);

type SnapResultWithLatency = SnapApiResponse & { latencyMs?: number };

interface SnapLocalizedCopy {
  sampleSectionTitle: string;
  sampleNoticeLabel: string;
  sampleNoodleLabel: string;
  cancelBtn: string;
  elapsedHint: (seconds: number) => string;
  slowBackupHint: string;
  timeoutError: string;
  cancelledMsg: string;
  sampleLoadError: string;
  unreadableError: string;
  genericError: string;
  imageReadError: string;
  canvasUnsupportedError: string;
  imageTooLargeError: string;
  savePortalError: string;
  previewAlt: string;
  latencyLabel: (seconds: string) => string;
}

const SNAP_LOCALIZED_COPY: Record<AppLanguage, SnapLocalizedCopy> = {
  th: {
    sampleSectionTitle: "ลองใช้ภาพตัวอย่าง 1 คลิก",
    sampleNoticeLabel: "ประกาศ มจ.16 (เพิ่ม-ถอน)",
    sampleNoodleLabel: "ป้ายร้านก๋วยเตี๋ยวเรือ",
    cancelBtn: "ยกเลิก",
    elapsedHint: (seconds) =>
      `ใช้เวลาไปแล้ว ${seconds} / ${ANALYZE_TIMEOUT_SECONDS} วินาที`,
    slowBackupHint: "กำลังเร่งประมวลผลหรือสลับโมเดลสำรองอัตโนมัติ...",
    timeoutError:
      "การวิเคราะห์ภาพใช้เวลานานเกิน 25 วินาที กรุณาลองใหม่อีกครั้ง",
    cancelledMsg: "ยกเลิกการวิเคราะห์ภาพแล้ว",
    sampleLoadError: "ไม่สามารถโหลดภาพตัวอย่างได้ กรุณาลองใหม่อีกครั้ง",
    unreadableError: "ไม่สามารถอ่านข้อมูลจากภาพได้ กรุณาลองถ่ายให้คมชัดขึ้น",
    genericError: "เกิดข้อผิดพลาดระหว่างวิเคราะห์ภาพ",
    imageReadError: "ไม่สามารถอ่านไฟล์รูปภาพนี้ได้",
    canvasUnsupportedError: "เบราว์เซอร์ไม่รองรับการประมวลผลภาพ",
    imageTooLargeError: "รูปภาพมีขนาดใหญ่เกิน 4 MB กรุณาเลือกรูปที่ขนาดเล็กลง",
    savePortalError: "ไม่สามารถบันทึกลง Student Portal ได้ในขณะนี้",
    previewAlt: "ภาพเอกสารหรือป้ายที่อัปโหลด",
    latencyLabel: (seconds) => `${seconds} วิ`,
  },
  en: {
    sampleSectionTitle: "1-Click Sample",
    sampleNoticeLabel: "MJU Notice (MJ.16)",
    sampleNoodleLabel: "Thai Noodle Shop Sign",
    cancelBtn: "Cancel",
    elapsedHint: (seconds) =>
      `Elapsed: ${seconds}s / ${ANALYZE_TIMEOUT_SECONDS}s`,
    slowBackupHint: "Switching to backup Vision model if response is slow...",
    timeoutError: "Analysis timed out after 25s. Please try again.",
    cancelledMsg: "Image analysis cancelled.",
    sampleLoadError: "Could not load sample image. Please try again.",
    unreadableError:
      "Could not extract details from this image. Please try a clearer photo.",
    genericError: "An error occurred while analyzing the image.",
    imageReadError: "Could not read this image file.",
    canvasUnsupportedError: "This browser does not support image processing.",
    imageTooLargeError:
      "Image exceeds the 4 MB limit. Please choose a smaller image.",
    savePortalError: "Could not save task to Student Portal right now.",
    previewAlt: "Uploaded notice or sign preview",
    latencyLabel: (seconds) => `${seconds}s`,
  },
  zh: {
    sampleSectionTitle: "一键试用示例",
    sampleNoticeLabel: "校园公告 (MJ.16)",
    sampleNoodleLabel: "泰式船面店招牌",
    cancelBtn: "取消",
    elapsedHint: (seconds) =>
      `已耗时 ${seconds} / ${ANALYZE_TIMEOUT_SECONDS} 秒`,
    slowBackupHint: "响应较慢时将自动切换备用视觉模型...",
    timeoutError: "图片分析超时（25 秒），请重试。",
    cancelledMsg: "已取消图片分析。",
    sampleLoadError: "无法加载示例图片，请重试。",
    unreadableError: "未能从图片中识别有效信息，请尝试更清晰的照片。",
    genericError: "分析图片时发生错误。",
    imageReadError: "无法读取该图片文件。",
    canvasUnsupportedError: "当前浏览器不支持图片处理。",
    imageTooLargeError: "图片大小超过 4 MB 限制，请选择较小的图片。",
    savePortalError: "暂时无法保存到学生后台，请稍后再试。",
    previewAlt: "已上传的公告或招牌预览图",
    latencyLabel: (seconds) => `${seconds}秒`,
  },
};

interface SampleImageItem {
  id: "mju16" | "noodle";
  url: string;
  filename: string;
}

const SAMPLE_IMAGES: SampleImageItem[] = [
  {
    id: "mju16",
    url: "/samples/notice-mju16.png",
    filename: "notice-mju16.png",
  },
  {
    id: "noodle",
    url: "/samples/menu-thai-noodle.png",
    filename: "menu-thai-noodle.png",
  },
];

function blobToDataUrl(blob: Blob, readErrorMsg: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error(readErrorMsg));
    reader.readAsDataURL(blob);
  });
}

async function compressImageToDataUrl(
  file: File,
  copy: SnapLocalizedCopy
): Promise<{ dataUrl: string; mimeType: string }> {
  const imageBitmapUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(copy.imageReadError));
      el.src = imageBitmapUrl;
    });

    const scale = Math.min(
      1,
      MAX_DIMENSION / Math.max(img.width || 1, img.height || 1)
    );
    const targetWidth = Math.max(1, Math.round(img.width * scale));
    const targetHeight = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error(copy.canvasUnsupportedError);
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const qualities = [0.82, 0.65, 0.5];
    for (const q of qualities) {
      const dataUrl = canvas.toDataURL("image/jpeg", q);
      const base64Part = dataUrl.split(",")[1] || "";
      const approxBytes = Math.ceil((base64Part.length * 3) / 4);
      if (approxBytes <= MAX_BYTES) {
        return { dataUrl, mimeType: "image/jpeg" };
      }
    }

    throw new Error(copy.imageTooLargeError);
  } finally {
    URL.revokeObjectURL(imageBitmapUrl);
  }
}

export interface SnapUploaderProps {
  lang?: AppLanguage;
}

export function SnapUploader({ lang: propLang }: SnapUploaderProps = {}) {
  const {
    lang: contextLang,
    role,
    scope,
    roleMeta: contextRoleMeta,
    ui: contextUi,
  } = useRole();
  const activeLang: AppLanguage = propLang ?? contextLang;
  const ui = propLang ? (UI_COPY[propLang] ?? contextUi) : contextUi;
  const roleMeta = propLang
    ? getLocalizedRoleMeta(role, activeLang, scope)
    : contextRoleMeta;
  const copy = SNAP_LOCALIZED_COPY[activeLang] ?? SNAP_LOCALIZED_COPY.th;

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<SnapResultWithLatency | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSavingTask, setIsSavingTask] = useState(false);
  const [savedTaskDone, setSavedTaskDone] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const abortReasonRef = useRef<"timeout" | "cancel" | null>(null);
  const timeoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const elapsedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const cleanupAnalysisTimers = () => {
    if (timeoutTimerRef.current !== null) {
      clearTimeout(timeoutTimerRef.current);
      timeoutTimerRef.current = null;
    }
    if (elapsedTimerRef.current !== null) {
      clearInterval(elapsedTimerRef.current);
      elapsedTimerRef.current = null;
    }
  };

  useEffect(() => {
    setTtsSupported("speechSynthesis" in window);
    return () => {
      cleanupAnalysisTimers();
      abortControllerRef.current?.abort();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const runAnalysis = async (
    prepareImage: (
      signal: AbortSignal
    ) => Promise<{ dataUrl: string; mimeType: string }>
  ) => {
    cleanupAnalysisTimers();
    abortControllerRef.current?.abort();
    abortReasonRef.current = null;

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }

    setErrorMsg(null);
    setResult(null);
    setCheckedItems({});
    setSavedTaskDone(false);
    setElapsedSeconds(0);
    setIsAnalyzing(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const startedAt = Date.now();
    elapsedTimerRef.current = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 500);

    timeoutTimerRef.current = setTimeout(() => {
      abortReasonRef.current = "timeout";
      controller.abort();
    }, ANALYZE_TIMEOUT_MS);

    try {
      const { dataUrl, mimeType } = await prepareImage(controller.signal);
      if (controller.signal.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }
      setPreviewUrl(dataUrl);

      const response = await fetch("/api/snap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType,
          role,
          lang: activeLang,
        }),
      });

      let data: Partial<SnapResultWithLatency> & { error?: string } = {};
      try {
        data = (await response.json()) as Partial<SnapResultWithLatency> & {
          error?: string;
        };
      } catch {
        // Ignore non-JSON error bodies and fall back to copy.unreadableError
      }

      if (!response.ok || !data.summary) {
        throw new Error(data.error || copy.unreadableError);
      }

      setResult(data as SnapResultWithLatency);
    } catch (err) {
      if (abortReasonRef.current === "cancel") {
        setErrorMsg(copy.cancelledMsg);
      } else if (
        abortReasonRef.current === "timeout" ||
        (err instanceof Error && err.name === "AbortError")
      ) {
        setErrorMsg(copy.timeoutError);
      } else {
        setErrorMsg(err instanceof Error ? err.message : copy.genericError);
      }
    } finally {
      cleanupAnalysisTimers();
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      abortReasonRef.current = null;
      setIsAnalyzing(false);
    }
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    await runAnalysis(() => compressImageToDataUrl(file, copy));
  };

  const handleSampleClick = async (sample: SampleImageItem) => {
    if (isAnalyzing) return;
    setPreviewUrl(sample.url);
    await runAnalysis(async (signal) => {
      const res = await fetch(sample.url, { signal });
      if (!res.ok) {
        throw new Error(copy.sampleLoadError);
      }
      const blob = await res.blob();
      if (blob.size <= MAX_BYTES) {
        const dataUrl = await blobToDataUrl(blob, copy.imageReadError);
        return { dataUrl, mimeType: blob.type || "image/png" };
      }
      const file = new File([blob], sample.filename, {
        type: blob.type || "image/png",
      });
      return compressImageToDataUrl(file, copy);
    });
  };

  const handleCancelAnalysis = () => {
    abortReasonRef.current = "cancel";
    abortControllerRef.current?.abort();
  };

  const toggleSpeakSummary = () => {
    if (!ttsSupported || !result || !("speechSynthesis" in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const spokenText = `${result.rawExplanation} ${result.summary.whatToDo} ${result.summary.whereToSubmit} ${result.summary.deadline}`;
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = ui.chat.speechTag;
    utterance.rate = 0.98;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleSaveToStudentPortal = async () => {
    if (!result || isSavingTask || savedTaskDone) return;
    setIsSavingTask(true);
    try {
      const res = await fetch("/api/portal/student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_task",
          title: result.summary.whatToDo,
          whereToSubmit: result.summary.whereToSubmit,
          deadlineText: result.summary.deadline,
          deadlineIso: result.deadlineIso ?? null,
          checklist: result.checklist ?? [],
        }),
      });
      if (!res.ok) {
        setErrorMsg(copy.savePortalError);
        return;
      }
      setSavedTaskDone(true);
    } catch {
      setErrorMsg(copy.savePortalError);
    } finally {
      setIsSavingTask(false);
    }
  };

  const calendarUrl = result
    ? buildGoogleCalendarUrl({
        title: result.summary.whatToDo,
        dateIso: result.deadlineIso,
        location: result.summary.whereToSubmit,
        details: result.rawExplanation,
      })
    : null;

  const icsDataUri = result
    ? buildIcsDataUri({
        title: result.summary.whatToDo,
        dateIso: result.deadlineIso,
        location: result.summary.whereToSubmit,
        details: result.rawExplanation,
      })
    : null;

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Intro & PDPA Card */}
      <section className="rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#006837]">
            <Camera className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[var(--ink)]">
              {ui.snap.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              {ui.snap.subtitlePrefix}
              {roleMeta.shortLabel}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-xl bg-[var(--paper-subtle)] px-3 py-2 text-xs font-medium text-[#006837]">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{ui.snap.pdpaNotice}</span>
        </div>

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => cameraInputRef.current?.click()}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#006837] px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#00522B] active:scale-[0.99] disabled:opacity-50"
          >
            <Camera className="h-4 w-4" />
            <span>{ui.snap.takePhoto}</span>
          </button>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => galleryInputRef.current?.click()}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--rule-strong)] bg-white px-3 py-2.5 text-sm font-semibold text-[var(--ink)] transition hover:bg-slate-50 active:scale-[0.99] disabled:opacity-50"
          >
            <ImagePlus className="h-4 w-4 text-[#006837]" />
            <span>{ui.snap.uploadPhoto}</span>
          </button>
        </div>

        {/* 1-Click Sample Images */}
        <div
          data-testid="snap-sample-section"
          className="mt-4 border-t border-slate-100 pt-3"
        >
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <Sparkles className="h-3.5 w-3.5 text-[#006837]" />
            <span>{copy.sampleSectionTitle}</span>
          </p>
          <div className="grid grid-cols-2 gap-2">
            {SAMPLE_IMAGES.map((sample) => {
              const isNotice = sample.id === "mju16";
              return (
                <button
                  key={sample.id}
                  type="button"
                  data-testid={`snap-sample-${sample.id}`}
                  disabled={isAnalyzing}
                  onClick={() => handleSampleClick(sample)}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--rule)] bg-[var(--paper-subtle)] px-2.5 py-2 text-xs font-semibold text-[#006837] transition hover:bg-emerald-100 active:scale-[0.99] disabled:opacity-50"
                >
                  {isNotice ? (
                    <FileText className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Store className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="truncate">
                    {isNotice
                      ? copy.sampleNoticeLabel
                      : copy.sampleNoodleLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {previewUrl && (
        <section className="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--sheet)] shadow-xs">
          <div className="flex items-center justify-between border-b border-[var(--rule)] bg-[var(--paper-subtle)] px-3 py-2">
            <span className="text-xs font-semibold text-[var(--ink-muted)]">
              {copy.previewAlt}
            </span>
            <button
              type="button"
              onClick={() => {
                setLightboxZoomed(false);
                setLightboxOpen(true);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--rule-strong)] bg-[var(--sheet)] px-3 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--paper)]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>
                {activeLang === "en"
                  ? "Inspect Image"
                  : activeLang === "zh"
                    ? "放大查看"
                    : "ขยายดูภาพชัด"}
              </span>
            </button>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt={copy.previewAlt}
            className="max-h-60 w-full bg-[var(--paper)] object-contain"
          />
        </section>
      )}

      {/* Non-Overlapping Media Lightbox (Playbook 6.4) */}
      {lightboxOpen && previewUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.previewAlt}
          className="fixed inset-0 z-50 flex flex-col bg-black/95"
        >
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-[#1C1C1F] px-4 text-white">
            <span className="truncate text-xs font-semibold text-zinc-200">
              {copy.previewAlt}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLightboxZoomed((z) => !z)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                {lightboxZoomed ? (
                  <>
                    <ZoomOut className="h-4 w-4" />
                    <span>
                      {activeLang === "en" ? "Fit" : activeLang === "zh" ? "还原" : "ย่อภาพกลับ"}
                    </span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="h-4 w-4" />
                    <span>
                      {activeLang === "en" ? "Zoom" : activeLang === "zh" ? "放大" : "ซูมขยาย"}
                    </span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-bold text-[#18181B] transition hover:bg-zinc-200"
              >
                <X className="h-4 w-4" />
                <span>
                  {activeLang === "en" ? "Close" : activeLang === "zh" ? "关闭" : "ปิด"}
                </span>
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto p-4">
            <div className="mx-auto flex min-h-full items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={copy.previewAlt}
                className={
                  lightboxZoomed
                    ? "max-w-none w-[160%] sm:w-[130%] rounded-lg"
                    : "max-h-[80vh] max-w-full rounded-lg object-contain"
                }
              />
            </div>
          </div>
        </div>
      )}

      {isAnalyzing && (
        <div
          data-testid="snap-analyzing-card"
          className="flex flex-col gap-3 rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-sm font-medium text-[#006837]">
              <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
              <span>{ui.snap.analyzing}</span>
            </div>
            <button
              type="button"
              data-testid="snap-cancel-btn"
              onClick={handleCancelAnalysis}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-[var(--rule-strong)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--ink)] transition hover:bg-slate-100"
            >
              <X className="h-3.5 w-3.5 text-red-600" />
              <span>{copy.cancelBtn}</span>
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--paper-subtle)] px-3 py-1.5 text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#006837]">
              <Clock className="h-3.5 w-3.5" />
              <span data-testid="snap-elapsed-timer">
                {copy.elapsedHint(elapsedSeconds)}
              </span>
            </span>
            {elapsedSeconds >= 8 && (
              <span className="text-[11px] text-[var(--ink-muted)]">
                {copy.slowBackupHint}
              </span>
            )}
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {result && (
        <section className="space-y-3">
          {result.rawExplanation && (
            <div className="flex items-start justify-between gap-2.5 rounded-2xl border border-[var(--rule)] bg-[var(--paper-subtle)] p-4">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#006837]" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-bold text-[#006837]">
                      {ui.snap.summaryTitle}
                    </p>
                    {typeof result.latencyMs === "number" && (
                      <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-[#475569] ring-1 ring-amber-200">
                        {copy.latencyLabel(
                          (result.latencyMs / 1000).toFixed(1)
                        )}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm leading-relaxed text-[var(--ink)]">
                    {result.rawExplanation}
                  </p>
                </div>
              </div>
              {ttsSupported && (
                <button
                  type="button"
                  onClick={toggleSpeakSummary}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-amber-100"
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5 text-red-600" />
                      <span>{ui.snap.stop}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-[#006837]" />
                      <span>{ui.snap.listen}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          <div className="grid gap-2.5">
            <div className="rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-[#006837]">
                <CheckCircle2 className="h-4 w-4" />
                <span>{ui.snap.whatToDo}</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink)]">
                {result.summary.whatToDo}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-[#006837]">
                <MapPin className="h-4 w-4" />
                <span>{ui.snap.whereToSubmit}</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink)]">
                {result.summary.whereToSubmit}
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-[#006837]">
                <CalendarClock className="h-4 w-4" />
                <span>{ui.snap.deadline}</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink)]">
                {result.summary.deadline}
              </p>
            </div>
          </div>

          {/* Interactive Checklist */}
          {result.checklist && result.checklist.length > 0 && (
            <div className="rounded-2xl border border-[var(--rule)] bg-white p-4 shadow-sm">
              <p className="mb-2 text-xs font-bold text-[#006837]">
                {ui.snap.checklistTitle}
              </p>
              <div className="space-y-1.5">
                {result.checklist.map((item, idx) => {
                  const done = Boolean(checkedItems[idx]);
                  return (
                    <button
                      key={`${item}-${idx}`}
                      type="button"
                      onClick={() =>
                        setCheckedItems((prev) => ({
                          ...prev,
                          [idx]: !prev[idx],
                        }))
                      }
                      className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-sm transition hover:bg-slate-50"
                    >
                      {done ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-[#006837]" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                      )}
                      <span
                        className={
                          done ? "text-[var(--ink-muted)] line-through" : "text-[var(--ink)]"
                        }
                      >
                        {item}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col gap-2 pt-1">
            {calendarUrl && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <a
                  href={calendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--cta-brand)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--cta-brand-hover)]"
                >
                  <CalendarPlus className="h-4 w-4" />
                  <span>{ui.snap.addCalendar}</span>
                </a>
                {icsDataUri && (
                  <a
                    href={icsDataUri}
                    download={`localops-${result.deadlineIso ?? "event"}.ics`}
                    className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--rule-strong)] bg-[var(--sheet)] px-4 py-2.5 text-sm font-semibold text-[var(--ink)] transition hover:bg-[var(--paper-subtle)]"
                  >
                    <Download className="h-4 w-4" />
                    <span>
                      {activeLang === "en"
                        ? "Download .ics (Apple/Outlook)"
                        : activeLang === "zh"
                          ? "下载 .ics 日历文件"
                          : "ดาวน์โหลด .ics (Apple/Outlook)"}
                    </span>
                  </a>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={isSavingTask}
              onClick={handleSaveToStudentPortal}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#006837] bg-emerald-50 px-4 py-3 text-sm font-semibold text-[#006837] transition hover:bg-emerald-100 disabled:opacity-60"
            >
              {savedTaskDone ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>{ui.snap.savedPortal}</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-4 w-4" />
                  <span>{ui.snap.savePortal}</span>
                </>
              )}
            </button>

            {savedTaskDone && (
              <Link
                href="/student-portal"
                className="text-center text-xs font-semibold text-[#006837] underline"
              >
                {ui.snap.openPortalLink}
              </Link>
            )}

            <a
              href={buildGoogleMapsQueryUrl(result.googleMapsQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#006837] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#00522B]"
            >
              <ExternalLink className="h-4 w-4" />
              <span>{ui.snap.openGoogleMaps}</span>
            </a>

            <Link
              href={
                result.matchedLocationId
                  ? `/map?focus=${result.matchedLocationId}`
                  : "/map"
              }
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--rule-strong)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--ink)] transition hover:bg-slate-50"
            >
              <MapPin className="h-4 w-4 text-[#006837]" />
              <span>{ui.snap.openCampusMap}</span>
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
