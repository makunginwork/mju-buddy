"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, MapPin, MessageCircle } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "แชตถาม-ตอบ", shortLabel: "แชต", icon: MessageCircle },
  { href: "/snap", label: "สแกนเอกสาร", shortLabel: "สแกน", icon: Camera },
  { href: "/map", label: "แผนที่รถราง", shortLabel: "แผนที่รถราง", icon: MapPin },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="เมนูหลัก"
      className="fixed right-0 bottom-0 left-0 z-40 mx-auto max-w-md border-t border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85"
    >
      <div className="grid grid-cols-3">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex min-h-[60px] flex-col items-center justify-center gap-1 px-2 py-2 text-xs font-semibold transition-colors ${
                isActive
                  ? "text-[#006837]"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-1 w-12 rounded-b-full bg-[#FDB913]"
                />
              )}
              <Icon
                className={`h-5 w-5 ${
                  isActive ? "stroke-[2.5] text-[#006837]" : "stroke-[2]"
                }`}
              />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
