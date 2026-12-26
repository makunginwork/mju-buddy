"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, CheckSquare, MapPin, MessageCircle } from "lucide-react";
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
    href: "/student-portal",
    key: "portal" as const,
    icon: CheckSquare,
    match: (p: string) =>
      p.startsWith("/student-portal") ||
      p.startsWith("/portal") ||
      p.startsWith("/staff-portal"),
  },
];

export function BottomNav() {
  const pathname = usePathname();
  const { ui } = useRole();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed right-0 bottom-0 left-0 z-40 border-t border-[var(--rule)] bg-[var(--sheet)]/95 backdrop-blur-md md:hidden"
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
              className={`relative flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-semibold transition-colors ${
                isActive
                  ? "text-[var(--cta-brand)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-10 rounded-b-full bg-[var(--cta-brand)]"
                />
              )}
              <Icon
                className={`h-5 w-5 ${
                  isActive
                    ? "stroke-[2.25] text-[var(--cta-brand)]"
                    : "stroke-[1.75]"
                }`}
              />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
