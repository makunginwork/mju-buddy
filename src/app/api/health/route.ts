import { NextResponse } from "next/server";
import { isFirestoreConfigured } from "@/lib/firestore-store";
import { getStaffAuthMode } from "@/lib/portal-security";
import { DEFAULT_WORKSPACE_ID, WORKSPACE_LIST } from "@/lib/workspaces";

export async function GET() {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());

  return NextResponse.json({
    status: "ok",
    service: "localops-ai",
    version: "3.0.0",
    defaultWorkspace: DEFAULT_WORKSPACE_ID,
    workspaces: WORKSPACE_LIST.map((w) => w.id),
    storageMode: isFirestoreConfigured() ? "firestore" : "memory-demo",
    authMode: getStaffAuthMode(),
    geminiConfigured,
    timestamp: new Date().toISOString(),
  });
}
