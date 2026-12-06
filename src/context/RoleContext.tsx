"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  getLocalizedRoleMeta,
  ROLE_CONFIGS,
  UI_COPY,
  type LocalizedUiCopy,
  type RoleMetadata,
} from "@/lib/i18n";
import type { AppLanguage, ScopeZone, UserRole } from "@/types";

export { ROLE_CONFIGS };
export type { RoleMetadata };

interface RoleContextValue {
  role: UserRole;
  setRole: (role: UserRole) => void;
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  scope: ScopeZone;
  setScope: (scope: ScopeZone) => void;
  roleMeta: RoleMetadata;
  ui: LocalizedUiCopy;
}

const RoleContext = createContext<RoleContextValue | null>(null);
const ROLE_STORAGE_KEY = "mju-buddy-role";
const LANG_STORAGE_KEY = "mju-buddy-lang";
const SCOPE_STORAGE_KEY = "mju-buddy-scope";

function isValidRole(value: string | null): value is UserRole {
  return value === "student" || value === "staff" || value === "visitor";
}

function isValidLang(value: string | null): value is AppLanguage {
  return value === "th" || value === "en" || value === "zh";
}

function isValidScope(value: string | null): value is ScopeZone {
  return value === "all" || value === "campus" || value === "external";
}

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<UserRole>("student");
  const [lang, setLangState] = useState<AppLanguage>("th");
  const [scope, setScopeState] = useState<ScopeZone>("all");

  useEffect(() => {
    try {
      const savedRole = window.localStorage.getItem(ROLE_STORAGE_KEY);
      if (isValidRole(savedRole)) setRoleState(savedRole);
      const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (isValidLang(savedLang)) setLangState(savedLang);
      const savedScope = window.localStorage.getItem(SCOPE_STORAGE_KEY);
      if (isValidScope(savedScope)) setScopeState(savedScope);
    } catch {
      // Ignore storage access failures in restricted browser modes
    }
  }, []);

  const setRole = (nextRole: UserRole) => {
    setRoleState(nextRole);
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, nextRole);
    } catch {
      // Ignore
    }
  };

  const setLang = (nextLang: AppLanguage) => {
    setLangState(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore
    }
  };

  const setScope = (nextScope: ScopeZone) => {
    setScopeState(nextScope);
    try {
      window.localStorage.setItem(SCOPE_STORAGE_KEY, nextScope);
    } catch {
      // Ignore
    }
  };

  return (
    <RoleContext.Provider
      value={{
        role,
        setRole,
        lang,
        setLang,
        scope,
        setScope,
        roleMeta: getLocalizedRoleMeta(role, lang, scope),
        ui: UI_COPY[lang] ?? UI_COPY.th,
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
