"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Camera,
  Check,
  Compass,
  Globe2,
  GraduationCap,
  LayoutDashboard,
  MapPin,
  MessageCircle,
  Mountain,
  Share2,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";
import { WORKSPACE_LIST, type WorkspaceIconKey } from "@/lib/workspaces";
import type { AppLanguage, UserRole } from "@/types";

const ROLE_ORDER: UserRole[] = ["student", "staff", "visitor"];
const LANG_OPTIONS: { id: AppLanguage; label: string }[] = [
  { id: "th", label: "ไทย" },
  { id: "en", label: "EN" },
  { id: "zh", label: "中文" },
];

const DESKTOP_NAV_ITEMS = [
  {
    href: "/",
    key: "chat" as const,
    icon: MessageCircle,
    match: (p: string) => p === "/",
  },
  {
    href: "/snap",
    key: "snap" as const,
    icon: Camera,
    match: (p: string) => p.startsWith("/snap"),
  },
  {
    href: "/map",
    key: "map" as const,
    icon: MapPin,
    match: (p: string) => p.startsWith("/map"),
  },
  {
    href: "/portal",
    key: "portal" as const,
    icon: LayoutDashboard,
    match: (p: string) =>
      p.startsWith("/portal") ||
      p.startsWith("/staff-portal") ||
      p.startsWith("/student-portal"),
  },
];

function WorkspaceIcon({ icon, className }: { icon: WorkspaceIconKey; className?: string }) {
  if (icon === "mountain") return <Mountain className={className} />;
  if (icon === "graduation-cap") return <GraduationCap className={className} />;
  return <Globe2 className={className} />;
}

export function Header() {
  const pathname = usePathname();
  const {
    workspaceId,
    setWorkspaceId,
    workspaceConfig,
    role,
    setRole,
    lang,
    setLang,
    ui,
  } = useRole();
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.origin : "";
    try {
      if (navigator.share) {
        await navigator.share({
          title: "LocalOps AI — Smart Area & Civic Assistant",
          text: "Trilingual AI Sign Scanner, Time-Aware Map & Civic Operations Assistant",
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

  const snapCtaLabel =
    lang === "en" ? "Snap Sign" : lang === "zh" ? "拍告示" : "สแกนป้าย";

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--rule)] bg-[var(--sheet)]/95 backdrop-blur-md">
      {/* Sticky Clean Navbar (h-16) */}
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4 md:px-6">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 focus:outline-none"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--ink)] text-white">
            <Compass className="h-4 w-4" />
          </span>
          <span className="font-display whitespace-nowrap text-sm font-bold tracking-tight text-[var(--ink)] sm:text-base">
            LocalOps AI
          </span>
        </Link>

        {/* Center Desktop Navigation (4 clear links) */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {DESKTOP_NAV_ITEMS.map((item) => {
            const isActive = item.match(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm transition-colors ${
                  isActive
                    ? "bg-[var(--paper-subtle)] font-semibold text-[var(--ink)]"
                    : "font-medium text-[var(--ink-muted)] hover:bg-[var(--paper-subtle)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{ui.navLabels[item.key]}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: Language Toggle + Primary CTA (visible on mobile & desktop) + Share */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div
            role="group"
            aria-label={lang === "en" ? "Language" : lang === "zh" ? "选择语言" : "เลือกภาษา"}
            className="flex items-center rounded-lg border border-[var(--rule)] bg-[var(--paper-subtle)] p-0.5"
          >
            {LANG_OPTIONS.map((item) => {
              const active = lang === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`lang-${item.id}`}
                  onClick={() => setLang(item.id)}
                  aria-pressed={active}
                  className={`min-h-[34px] rounded-md px-1.5 text-[11px] font-semibold transition sm:px-2 sm:text-xs ${
                    active
                      ? "bg-[var(--sheet)] text-[var(--ink)] shadow-xs"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <Link
            href="/snap"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[var(--cta-brand)] px-3 text-xs font-semibold text-white transition hover:bg-[var(--cta-brand-hover)] sm:px-4 sm:text-sm"
          >
            <Camera className="h-4 w-4 shrink-0" />
            <span>{snapCtaLabel}</span>
          </Link>

          <button
            type="button"
            onClick={handleShare}
            aria-label={ui.shareLabel}
            className="hidden h-10 w-10 items-center justify-center rounded-lg border border-[var(--rule)] bg-[var(--sheet)] text-[var(--ink-muted)] transition hover:border-[var(--rule-strong)] hover:text-[var(--ink)] sm:inline-flex"
          >
            {copied ? (
              <Check className="h-4 w-4 text-[var(--cta-brand)]" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Calm Secondary Control Bar: Area Workspace Switcher + Role Switcher */}
      <div className="border-t border-[var(--rule)] bg-[var(--paper)]">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-2 sm:flex-row sm:items-center sm:justify-between md:px-6">
          {/* 3-Area Workspace Switcher */}
          <div
            role="group"
            aria-label="Area workspace switcher"
            className="flex items-center gap-1 overflow-x-auto"
          >
            {WORKSPACE_LIST.map((ws) => {
              const active = workspaceId === ws.id;
              return (
                <button
                  key={ws.id}
                  type="button"
                  data-testid={`workspace-${ws.id}`}
                  onClick={() => setWorkspaceId(ws.id)}
                  aria-pressed={active}
                  className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
                    active
                      ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                      : "border-[var(--rule)] bg-[var(--sheet)] text-[var(--ink-muted)] hover:border-[var(--rule-strong)] hover:text-[var(--ink)]"
                  }`}
                >
                  <WorkspaceIcon icon={ws.icon} className="h-3.5 w-3.5 shrink-0" />
                  <span>{ws.shortName[lang]}</span>
                </button>
              );
            })}
          </div>

          {/* 3-Role Switcher */}
          <nav
            aria-label="Role switcher"
            className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--rule)] bg-[var(--paper-subtle)] p-1 sm:flex sm:items-center"
          >
            {ROLE_ORDER.map((r) => {
              const isActive = role === r;
              const shortLabel =
                workspaceConfig.roleLabels[lang]?.[r]?.shortLabel ?? r;
              return (
                <button
                  key={r}
                  type="button"
                  data-testid={`role-${r}`}
                  onClick={() => setRole(r)}
                  aria-pressed={isActive}
                  className={`min-h-[36px] rounded-md px-2.5 text-center text-xs font-semibold transition sm:min-h-[34px] ${
                    isActive
                      ? "bg-[var(--sheet)] text-[var(--ink)] shadow-xs"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
