"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { UserRole } from "@/types";

export interface RoleMetadata {
  id: UserRole;
  label: string;
  shortLabel: string;
  badge: string;
  greeting: string;
  quickActions: string[];
}

export const ROLE_CONFIGS: Record<UserRole, RoleMetadata> = {
  student: {
    id: "student",
    label: "นักศึกษา",
    shortLabel: "นักศึกษา",
    badge: "โหมดรุ่นพี่แนะนำน้อง",
    greeting:
      "สวัสดีครับน้องแม่โจ้! อยากถามเรื่องลงทะเบียน เพิ่ม-ถอน มจ.16 ชั่วโมงกิจกรรม ทุน หรือทางไปตึกเรียน ถามพี่ Buddy ได้เลยครับ",
    quickActions: [
      "ปฏิทินลงทะเบียน และเพิ่ม-ถอน มจ.16 ทำยังไง?",
      "เช็กเกณฑ์ชั่วโมงกิจกรรมจบการศึกษา",
      "ข้อมูลทุนการศึกษาและ กยศ. ติดต่อที่ไหน?",
      "นั่งรถรางไปตึกเรียน / คณะวิทยาศาสตร์ยังไง?",
    ],
  },
  staff: {
    id: "staff",
    label: "บุคลากร/อาจารย์",
    shortLabel: "บุคลากร",
    badge: "โหมดข้อมูลงานราชการ & ระบบภายใน",
    greeting:
      "สวัสดีครับ ยินดีให้บริการข้อมูลระบบงานบุคลากร ม.แม่โจ้ การจองห้องประชุม การเบิกจ่ายกองคลัง และเบอร์ติดต่อหน่วยงานครับ",
    quickActions: [
      "ระบบจองห้องประชุมออนไลน์และงานสารบรรณกลาง",
      "ระบบ MJU ERP และเบิกจ่ายกองคลังเข้าที่ไหน?",
      "ขอเบอร์ติดต่อหน่วยงานและคณะภายใน ม.แม่โจ้",
      "เวลาเปิด-ปิดสำนักหอสมุดและสถานพยาบาล",
    ],
  },
  visitor: {
    id: "visitor",
    label: "ผู้มาติดต่อ/ทั่วไป",
    shortLabel: "ผู้มาติดต่อ",
    badge: "โหมดผู้ปกครอง เกษตรกร & คำเมือง",
    greeting:
      "สวัสดีเจ้า / สวัสดีครับ ยินดีต้อนรับสู่มหาวิทยาลัยแม่โจ้ พิมพ์หรือกดไมค์อู้คำเมืองถามทาง จุดจอดรถ หรืองานเกษตรแม่โจ้ได้เลยเน้อเจ้า",
    quickActions: [
      "จะไปตึกอำนวยยศสุขไปตางใดเจ้า?",
      "จุดจอดรถและงานเกษตรแม่โจ้ติดต่อตรงไหน?",
      "ศูนย์อาหารกลางและโรงอาหารอยู่ที่ไหน?",
      "ปวดหัวไม่สบาย ห้องพยาบาลอยู่ตางใด?",
    ],
  },
};

interface RoleContextValue {
  role: UserRole;
  setRole: (role: UserRole) => void;
  roleMeta: RoleMetadata;
}

const RoleContext = createContext<RoleContextValue | null>(null);

const STORAGE_KEY = "mju-buddy-role";

function isValidRole(value: string | null): value is UserRole {
  return value === "student" || value === "staff" || value === "visitor";
}

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<UserRole>("student");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (isValidRole(saved)) {
        setRoleState(saved);
      }
    } catch {
      // Ignore storage access failures in private browsing modes
    }
  }, []);

  const setRole = (nextRole: UserRole) => {
    setRoleState(nextRole);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextRole);
    } catch {
      // Ignore storage access failures
    }
  };

  return (
    <RoleContext.Provider
      value={{
        role,
        setRole,
        roleMeta: ROLE_CONFIGS[role],
      }}
    >
      {children}
    </RoleContext.Provider>
  );
}

export function useRole(): RoleContextValue {
  const ctx = useContext(RoleContext);
  if (!ctx) {
    throw new Error("useRole must be used within a RoleProvider");
  }
  return ctx;
}
