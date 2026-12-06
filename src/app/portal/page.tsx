"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Building2,
  Database,
  FileCheck2,
  GraduationCap,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";

interface PortalOverview {
  storageMode: "firestore" | "memory-demo";
  staffDocsCount: number;
  pendingCount: number;
  unansweredCount: number;
  tasksCount: number;
  activitiesCount: number;
  totalHours: number;
}

export default function PortalHubPage() {
  const [overview, setOverview] = useState<PortalOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [staffRes, studentRes] = await Promise.all([
          fetch("/api/portal/staff", { cache: "no-store" }),
          fetch("/api/portal/student", { cache: "no-store" }),
        ]);

        const staffData = staffRes.ok ? await staffRes.json() : null;
        const studentData = studentRes.ok ? await studentRes.json() : null;

        if (!active) return;

        const activities = Array.isArray(studentData?.activities)
          ? studentData.activities
          : [];
        const totalHours = activities.reduce(
          (sum: number, item: { hours?: number }) =>
            sum + (typeof item.hours === "number" ? item.hours : 0),
          0
        );

        const pendingSubmissions = Array.isArray(staffData?.pendingSubmissions)
          ? staffData.pendingSubmissions.filter(
              (s: { status?: string }) => s.status === "pending"
            )
          : [];

        setOverview({
          storageMode: staffData?.storageMode ?? "memory-demo",
          staffDocsCount: Array.isArray(staffData?.docs) ? staffData.docs.length : 0,
          pendingCount: pendingSubmissions.length,
          unansweredCount: Array.isArray(staffData?.analytics?.unansweredQueries)
            ? staffData.analytics.unansweredQueries.length
            : 0,
          tasksCount: Array.isArray(studentData?.tasks) ? studentData.tasks.length : 0,
          activitiesCount: activities.length,
          totalHours,
        });
      } catch {
        if (!active) return;
        setOverview(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const isFirestore = overview?.storageMode === "firestore";

  return (
    <div className="space-y-4 p-4">
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="font-heading text-lg font-bold text-[#0F172A]">
              ศูนย์จัดการหลังบ้าน LocalOps AI
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#475569]">
              เข้าทดลองระบบจัดการข้อมูลสำหรับบุคลากรและนักศึกษาได้ทันทีแบบ 1-Click
              ไม่ต้องสร้างบัญชีล่วงหน้า
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-[#FDB913]/20 px-2.5 py-1 text-[11px] font-semibold text-[#92400E]">
            V2 Demo Mode
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span
            data-testid="storage-mode-badge"
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              isFirestore
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            {loading
              ? "กำลังตรวจสอบฐานข้อมูล..."
              : isFirestore
                ? "Cloud Firestore: เชื่อมต่อแล้ว"
                : "Memory Demo Mode (ชั่วคราว)"}
          </span>
        </div>

        {!loading && !isFirestore && (
          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-900">
            <p className="font-semibold">หมายเหตุสถานะฐานข้อมูล</p>
            <p className="mt-0.5">
              ขณะนี้แอปทำงานบน Memory Store ชั่วคราว (ข้อมูลที่แก้ไขจะรีเซ็ตเมื่อรีสตาร์ตเซิร์ฟเวอร์)
              เนื่องจากยังไม่ได้เปิดใช้งาน Cloud Firestore API บนโปรเจกต์ Firebase
              แต่สามารถกดทดสอบทุกฟีเจอร์ได้ครบทันที
            </p>
          </div>
        )}
      </section>

      <div className="space-y-3">
        <Link
          href="/staff-portal"
          data-testid="enter-staff-portal"
          className="block rounded-2xl border-2 border-[#006837]/20 bg-white p-4 shadow-sm transition hover:border-[#006837] active:scale-[0.99]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#006837] text-white">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-heading text-base font-bold text-[#0F172A]">
                  ระบบหลังบ้านบุคลากร (Staff Portal)
                </h2>
                <p className="text-xs text-[#475569]">
                  สกัดประกาศด้วย AI, อนุมัติข่าว, ดูช่องว่างคำถาม และปรับเวลาทำการ
                </p>
              </div>
            </div>
            <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-[#006837]" />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#F8FAFC] p-2">
              <p className="text-sm font-bold text-[#006837]">
                {loading ? "-" : overview?.staffDocsCount ?? 0}
              </p>
              <p className="text-[11px] text-[#64748B]">คลังความรู้</p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-2">
              <p className="text-sm font-bold text-amber-700">
                {loading ? "-" : overview?.pendingCount ?? 0}
              </p>
              <p className="text-[11px] text-[#64748B]">คิวรออนุมัติ</p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-2">
              <p className="text-sm font-bold text-rose-700">
                {loading ? "-" : overview?.unansweredCount ?? 0}
              </p>
              <p className="text-[11px] text-[#64748B]">AI ยังตอบไม่ได้</p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-[#334155]">
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[#006837]">
              <Sparkles className="h-3 w-3" />
              AI Ingest
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[#006837]">
              <FileCheck2 className="h-3 w-3" />
              คิวอนุมัติข่าว
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[#006837]">
              <Building2 className="h-3 w-3" />
              แก้เวลาเปิดอาคาร
            </span>
          </div>
        </Link>

        <Link
          href="/student-portal"
          data-testid="enter-student-portal"
          className="block rounded-2xl border-2 border-[#FDB913]/40 bg-white p-4 shadow-sm transition hover:border-[#D97706] active:scale-[0.99]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FDB913] text-[#0F172A]">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-heading text-base font-bold text-[#0F172A]">
                  พอร์ทัลนักศึกษา (Student Portal)
                </h2>
                <p className="text-xs text-[#475569]">
                  ติดตาม Deadline, นับชั่วโมงกิจกรรม 16/40 ชม. และส่งข่าวชมรม
                </p>
              </div>
            </div>
            <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-[#B45309]" />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#F8FAFC] p-2">
              <p className="text-sm font-bold text-[#0F172A]">
                {loading ? "-" : overview?.tasksCount ?? 0}
              </p>
              <p className="text-[11px] text-[#64748B]">งานที่บันทึกไว้</p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-2">
              <p className="text-sm font-bold text-[#006837]">
                {loading ? "-" : `${overview?.activitiesCount ?? 0}/16`}
              </p>
              <p className="text-[11px] text-[#64748B]">กิจกรรมจบฯ</p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-2">
              <p className="text-sm font-bold text-[#B45309]">
                {loading ? "-" : `${overview?.totalHours ?? 0}/40`}
              </p>
              <p className="text-[11px] text-[#64748B]">ชั่วโมงรวม</p>
            </div>
          </div>
        </Link>
      </div>

      <section className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs leading-relaxed text-[#475569]">
        <div className="flex items-start gap-2">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
          <div>
            <p className="font-semibold text-[#0F172A]">
              Demo Access vs Production Security
            </p>
            <p className="mt-0.5">
              เวอร์ชันทดลองเปิดให้กดเข้าได้ทันทีเพื่อให้กรรมการและผู้ทดสอบใช้งานได้ครบทุกขั้นตอน
              ส่วนระบบจริงจะบังคับล็อกอินผ่านอีเมลมหาวิทยาลัย (@mju.ac.th / Firebase Auth
              RBAC) และตรวจสอบสิทธิ์ฝั่งเซิร์ฟเวอร์ทุกคำขอ
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
