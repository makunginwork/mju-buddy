"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  Camera,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";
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
  const { role, roleMeta } = useRole();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<SnapApiResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setErrorMsg(null);
    setResult(null);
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
              Snap &amp; Ask — ถ่ายรูปถามทันที
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              ถ่ายภาพป้ายประกาศ ใบคำร้อง (เช่น มจ.16) หรือเอกสารราชการ แล้วให้ AI
              สรุปเป็น 3 ข้อเข้าใจง่ายสำหรับ{roleMeta.shortLabel}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50/80 px-3 py-2 text-xs font-medium text-[#006837]">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>
            Zero Retention (PDPA): ประมวลผลใน RAM ชั่วคราว ไม่เก็บรูปลงระบบ
          </span>
        </div>

        {/* Hidden File Inputs */}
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

        {/* Large Inclusive Action Buttons */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => cameraInputRef.current?.click()}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#006837] px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#00522B] active:scale-[0.99] disabled:opacity-50"
          >
            <Camera className="h-4 w-4" />
            <span>ถ่ายรูป</span>
          </button>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => galleryInputRef.current?.click()}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50 active:scale-[0.99] disabled:opacity-50"
          >
            <ImagePlus className="h-4 w-4 text-[#006837]" />
            <span>อัปโหลดรูป</span>
          </button>
        </div>
      </section>

      {/* Preview */}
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

      {/* Loading */}
      {isAnalyzing && (
        <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-5 text-sm font-medium text-[#006837] shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>กำลังอ่านและสรุปเอกสารด้วย Gemini Vision...</span>
        </div>
      )}

      {/* Error */}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {/* 3-Point Structured Summary */}
      {result && (
        <section className="space-y-3">
          {result.rawExplanation && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#FDB913]/60 bg-amber-50 p-4">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#006837]" />
              <div>
                <p className="text-xs font-bold text-[#006837]">
                  สรุปเข้าใจง่าย
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-[#0F172A]">
                  {result.rawExplanation}
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-2.5">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-[#006837]">
                <CheckCircle2 className="h-4 w-4" />
                <span>1. สิ่งที่ต้องทำ</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#0F172A]">
                {result.summary.whatToDo}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-[#006837]">
                <MapPin className="h-4 w-4" />
                <span>2. สถานที่ยื่นเอกสาร / จุดติดต่อ</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#0F172A]">
                {result.summary.whereToSubmit}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-[#006837]">
                <CalendarClock className="h-4 w-4" />
                <span>3. กำหนดส่ง / เวลาทำการ</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#0F172A]">
                {result.summary.deadline}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <a
              href={buildGoogleMapsQueryUrl(result.googleMapsQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#006837] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#00522B]"
            >
              <ExternalLink className="h-4 w-4" />
              <span>นำทางไปสถานที่ใน Google Maps</span>
            </a>

            <Link
              href="/map"
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:bg-slate-50"
            >
              <MapPin className="h-4 w-4 text-[#006837]" />
              <span>เปิดแผนที่รถราง ม.แม่โจ้</span>
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
