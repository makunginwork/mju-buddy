"use client";

import React, { Suspense, useMemo } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";

function MapPageContent() {
  const searchParams = useSearchParams();
  const focusId = searchParams.get("focus");

  const CampusMap = useMemo(
    () =>
      dynamic(() => import("@/components/CampusMap"), {
        ssr: false,
        loading: () => (
          <div className="p-4">
            <div className="flex h-[360px] items-center justify-center rounded-2xl border border-[var(--rule)] bg-[var(--sheet)] text-sm text-[var(--ink-muted)]">
              กำลังโหลดแผนที่...
            </div>
          </div>
        ),
      }),
    []
  );

  return <CampusMap focusId={focusId} />;
}

export default function MapPage() {
  return (
    <Suspense
      fallback={
        <div className="p-4">
          <div className="flex h-[360px] items-center justify-center rounded-2xl border border-[var(--rule)] bg-[var(--sheet)] text-sm text-[var(--ink-muted)]">
            กำลังโหลดแผนที่...
          </div>
        </div>
      }
    >
      <MapPageContent />
    </Suspense>
  );
}
