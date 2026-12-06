"use client";

import React, { useState } from "react";
import { Check, Share2, Sparkles } from "lucide-react";
import { ROLE_CONFIGS, useRole } from "@/context/RoleContext";
import type { UserRole } from "@/types";

const ROLE_ORDER: UserRole[] = ["student", "staff", "visitor"];

export function Header() {
  const { role, setRole, roleMeta } = useRole();
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.origin : "";
    try {
      if (navigator.share) {
        await navigator.share({
          title: "MJU Buddy — ผู้ช่วยอัจฉริยะ ม.แม่โจ้",
          text: "ผู้ช่วย AI ประจำมหาวิทยาลัยแม่โจ้ ถาม-ตอบ อ่านเอกสาร และแผนที่รถราง",
          url: shareUrl,
        });
        return;
      }
      if (navigator.clipboard && shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // User cancelled share dialog or clipboard unavailable
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[#006837] text-white shadow-md">
      <div className="px-4 pt-3 pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/25">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/icon-192x192.png"
                alt="MJU Buddy Logo"
                className="h-10 w-10 rounded-lg object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-display text-lg font-bold leading-tight tracking-tight">
                  MJU Buddy
                </h1>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FDB913] px-2 py-0.5 text-[11px] font-bold text-[#0F172A]">
                  <Sparkles className="h-3 w-3" />
                  AI
                </span>
              </div>
              <p className="text-xs text-emerald-100">{roleMeta.badge}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleShare}
            aria-label="แชร์ลิงก์ MJU Buddy"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 text-xs font-medium text-white transition hover:bg-white/25 active:scale-95"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#FDB913]" />
                <span>คัดลอกแล้ว</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                <span>แชร์</span>
              </>
            )}
          </button>
        </div>

        {/* 3-Role Switcher */}
        <nav
          aria-label="เลือกบทบาทผู้ใช้งาน"
          className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl bg-black/20 p-1"
        >
          {ROLE_ORDER.map((r) => {
            const config = ROLE_CONFIGS[r];
            const isActive = role === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                aria-pressed={isActive}
                className={`min-h-[44px] rounded-xl px-2 py-1.5 text-center text-xs font-semibold transition-all ${
                  isActive
                    ? "bg-[#FDB913] text-[#0F172A] shadow-sm"
                    : "text-emerald-50 hover:bg-white/15"
                }`}
              >
                {config.shortLabel}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
