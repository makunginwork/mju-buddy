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
  ExternalLink,
  ImagePlus,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";
import { buildGoogleCalendarUrl } from "@/lib/calendar";
import { buildGoogleMapsQueryUrl } from "@/lib/tram";
import type { SnapApiResponse } from "@/types";

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_DIMENSION = 1280;

async function compressImageToDataUrl(
  file: File
): Promise<{ dataUrl: string; mimeType: string }> {
  const imageBitmapUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("ไม่สามารถอ่านไฟล์รูปภาพนี้ได้"));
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
      throw new Error("เบราว์เซอร์ไม่รองรับการประมวลผลภาพ");
    }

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

    throw new Error("รูปภาพมีขนาดใหญ่เกิน 4 MB กรุณาเลือกรูปที่ขนาดเล็กลง");
  } finally {
    URL.revokeObjectURL(imageBitmapUrl);
  }
}

export function SnapUploader() {
  const { lang, role, roleMeta, ui } = useRole();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<SnapApiResponse | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSavingTask, setIsSavingTask] = useState(false);
  const [savedTaskDone, setSavedTaskDone] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTtsSupported("speechSynthesis" in window);
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setErrorMsg(null);
    setResult(null);
    setCheckedItems({});
    setSavedTaskDone(false);
    setIsAnalyzing(true);

    try {
      const { dataUrl, mimeType } = await compressImageToDataUrl(file);
      setPreviewUrl(dataUrl);

      const response = await fetch("/api/snap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType,
          role,
          lang,
        }),
      });

      const data = (await response.json()) as Partial<SnapApiResponse> & {
        error?: string;
      };

      if (!response.ok || !data.summary) {
        throw new Error(
          data.error || "ไม่สามารถอ่านข้อมูลจากภาพได้ กรุณาลองถ่ายให้คมชัดขึ้น"
        );
      }

      setResult(data as SnapApiResponse);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "เกิดข้อผิดพลาดระหว่างวิเคราะห์ภาพ"
      );
    } finally {
      setIsAnalyzing(false);
    }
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
      if (res.ok) {
        setSavedTaskDone(true);
      }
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

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Intro & PDPA Card */}
      <section className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#006837]">
            <Camera className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              {ui.snap.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              {ui.snap.subtitlePrefix}
              {roleMeta.shortLabel}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50/80 px-3 py-2 text-xs font-medium text-[#006837]">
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
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50 active:scale-[0.99] disabled:opacity-50"
          >
            <ImagePlus className="h-4 w-4 text-[#006837]" />
            <span>{ui.snap.uploadPhoto}</span>
          </button>
        </div>
      </section>

      {previewUrl && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="ภาพเอกสารที่อัปโหลด"
            className="max-h-60 w-full bg-slate-100 object-contain"
          />
        </section>
      )}

      {isAnalyzing && (
        <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-5 text-sm font-medium text-[#006837] shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>{ui.snap.analyzing}</span>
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
            <div className="flex items-start justify-between gap-2.5 rounded-2xl border border-[#FDB913]/60 bg-amber-50 p-4">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#006837]" />
                <div>
                  <p className="text-xs font-bold text-[#006837]">
                    {ui.snap.summaryTitle}
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-[#0F172A]">
                    {result.rawExplanation}
                  </p>
                </div>
              </div>
              {ttsSupported && (
                <button
                  type="button"
                  onClick={toggleSpeakSummary}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:bg-amber-100"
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
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-[#006837]">
                <CheckCircle2 className="h-4 w-4" />
                <span>{ui.snap.whatToDo}</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#0F172A]">
                {result.summary.whatToDo}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-[#006837]">
                <MapPin className="h-4 w-4" />
                <span>{ui.snap.whereToSubmit}</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#0F172A]">
                {result.summary.whereToSubmit}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-[#006837]">
                <CalendarClock className="h-4 w-4" />
                <span>{ui.snap.deadline}</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#0F172A]">
                {result.summary.deadline}
              </p>
            </div>
          </div>

          {/* Interactive Checklist */}
          {result.checklist && result.checklist.length > 0 && (
            <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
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
                        <Square className="h-4 w-4 shrink-0 text-[#64748B]" />
                      )}
                      <span
                        className={
                          done ? "text-[#64748B] line-through" : "text-[#0F172A]"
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
              <a
                href={calendarUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#FDB913] px-4 py-3 text-sm font-bold text-[#0F172A] shadow-sm transition hover:brightness-95"
              >
                <CalendarPlus className="h-4 w-4" />
                <span>{ui.snap.addCalendar}</span>
              </a>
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
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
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
