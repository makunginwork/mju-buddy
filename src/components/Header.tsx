"use client";

import React, { useState } from "react";
import { Check, Globe2, Share2, Sparkles } from "lucide-react";
import { useRole } from "@/context/RoleContext";
import { getLocalizedRoleMeta } from "@/lib/i18n";
import type { AppLanguage, UserRole } from "@/types";

const ROLE_ORDER: UserRole[] = ["student", "staff", "visitor"];
const LANG_OPTIONS: { id: AppLanguage; label: string }[] = [
  { id: "th", label: "ไทย" },
  { id: "en", label: "EN" },
  { id: "zh", label: "中文" },
];

export function Header() {
  const { role, setRole, lang, setLang, scope, roleMeta, ui } = useRole();
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.origin : "";
    try {
      if (navigator.share) {
        await navigator.share({
          title: "LocalOps AI — MJU Pilot & Smart Area Assistant",
          text: "AI Campus & Local Area Operations Assistant (TH / EN / ZH)",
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
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/25">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/icon-192x192.png"
                alt="LocalOps AI Logo"
                className="h-9 w-9 rounded-lg object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h1 className="font-display truncate text-base font-bold leading-tight tracking-tight">
                  LocalOps
                </h1>
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#FDB913] px-1.5 py-0.5 text-[10px] font-bold text-[#0F172A]">
                  <Sparkles className="h-2.5 w-2.5" />
                  AI
                </span>
              </div>
              <p className="truncate text-[11px] text-emerald-100">
                {roleMeta.badge}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {/* 3-Language Switcher: TH | EN | ZH */}
            <div
              role="group"
              aria-label="เลือกภาษา"
              className="flex items-center rounded-xl bg-black/25 p-0.5"
            >
              <Globe2 className="mx-1 h-3 w-3 text-emerald-200" />
              {LANG_OPTIONS.map((item) => {
                const active = lang === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`lang-${item.id}`}
                    onClick={() => setLang(item.id)}
                    aria-pressed={active}
                    className={`min-h-[32px] rounded-lg px-2 text-[11px] font-bold transition ${
                      active
                        ? "bg-[#FDB913] text-[#0F172A]"
                        : "text-emerald-50 hover:bg-white/15"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleShare}
              aria-label={ui.shareLabel}
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl bg-white/15 px-2 text-xs font-medium text-white transition hover:bg-white/25 active:scale-95"
            >
              {copied ? (
                <Check className="h-4 w-4 text-[#FDB913]" />
              ) : (
                <Share2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* 3-Role Workspace Switcher */}
        <nav
          aria-label="Role switcher"
          className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-2xl bg-black/20 p-1"
        >
          {ROLE_ORDER.map((r) => {
            const config = getLocalizedRoleMeta(r, lang, scope);
            const isActive = role === r;
            return (
              <button
                key={r}
                type="button"
                data-testid={`role-${r}`}
                onClick={() => setRole(r)}
                aria-pressed={isActive}
                className={`min-h-[40px] rounded-xl px-2 py-1 text-center text-xs font-semibold transition-all ${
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
