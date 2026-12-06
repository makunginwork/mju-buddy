"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, LayoutDashboard, MapPin, MessageCircle } from "lucide-react";
import { useRole } from "@/context/RoleContext";

const NAV_ITEMS = [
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

export function BottomNav() {
  const pathname = usePathname();
  const { ui } = useRole();

  return (
    <nav
      aria-label="เมนูหลัก"
      className="fixed right-0 bottom-0 left-0 z-40 mx-auto max-w-md border-t border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85"
    >
      <div className="grid grid-cols-4">
        {NAV_ITEMS.map((item) => {
          const isActive = item.match(pathname);
          const Icon = item.icon;
          const label = ui.navLabels[item.key];
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 py-2 text-xs font-semibold transition-colors ${
                isActive
                  ? "text-[#006837]"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-1 w-10 rounded-b-full bg-[#FDB913]"
                />
              )}
              <Icon
                className={`h-5 w-5 ${
                  isActive ? "stroke-[2.5] text-[#006837]" : "stroke-[2]"
                }`}
              />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
