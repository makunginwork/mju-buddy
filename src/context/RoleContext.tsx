"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  getLocalizedRoleMeta,
  ROLE_CONFIGS,
  UI_COPY,
  type LocalizedUiCopy,
  type RoleMetadata,
} from "@/lib/i18n";
import {
  DEFAULT_WORKSPACE_ID,
  getWorkspaceConfig,
  isValidWorkspaceId,
  type WorkspaceConfig,
} from "@/lib/workspaces";
import type { AppLanguage, ScopeZone, UserRole, WorkspaceId } from "@/types";

export { ROLE_CONFIGS };
export type { RoleMetadata };

interface RoleContextValue {
  workspaceId: WorkspaceId;
  setWorkspaceId: (workspaceId: WorkspaceId) => void;
  workspaceConfig: WorkspaceConfig;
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
const WORKSPACE_STORAGE_KEY = "localops-workspace";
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
  const [workspaceId, setWorkspaceIdState] =
    useState<WorkspaceId>(DEFAULT_WORKSPACE_ID);
  const [role, setRoleState] = useState<UserRole>("student");
  const [lang, setLangState] = useState<AppLanguage>("th");
  const [scope, setScopeState] = useState<ScopeZone>("all");

  useEffect(() => {
    try {
      const savedWorkspace = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
      if (isValidWorkspaceId(savedWorkspace)) {
        setWorkspaceIdState(savedWorkspace);
      }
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

  const setWorkspaceId = (nextWorkspace: WorkspaceId) => {
    setWorkspaceIdState(nextWorkspace);
    setScopeState("all");
    try {
      window.localStorage.setItem(WORKSPACE_STORAGE_KEY, nextWorkspace);
      window.localStorage.setItem(SCOPE_STORAGE_KEY, "all");
    } catch {
      // Ignore
    }
  };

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

  const workspaceConfig = getWorkspaceConfig(workspaceId);
  const baseRoleMeta = getLocalizedRoleMeta(role, lang, scope);
  const wsRoleOverride = workspaceConfig.roleLabels[lang]?.[role];
  const roleMeta: RoleMetadata = wsRoleOverride
    ? {
        ...baseRoleMeta,
        shortLabel: wsRoleOverride.shortLabel,
        label: wsRoleOverride.shortLabel,
        badge: wsRoleOverride.badge,
        greeting: wsRoleOverride.greeting,
        quickActions: wsRoleOverride.quickActions,
      }
    : baseRoleMeta;

  const baseUi = UI_COPY[lang] ?? UI_COPY.th;
  const wsScopeLabels = workspaceConfig.scopeLabels[lang];
  const ui: LocalizedUiCopy = {
    ...baseUi,
    scopeOptions: [
      { id: "all", label: wsScopeLabels.all },
      { id: "campus", label: wsScopeLabels.campus },
      { id: "external", label: wsScopeLabels.external },
    ],
  };

  return (
    <RoleContext.Provider
      value={{
        workspaceId,
        setWorkspaceId,
        workspaceConfig,
        role,
        setRole,
        lang,
        setLang,
        scope,
        setScope,
        roleMeta,
        ui,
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
