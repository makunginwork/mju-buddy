import { NextResponse } from "next/server";
import { getLocationsWithOverrides } from "@/lib/firestore-store";
import { resolveWorkspaceId } from "@/lib/workspaces";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const workspaceId = resolveWorkspaceId(
    url.searchParams.get("workspace"),
    "mju_campus"
  );
  const data = await getLocationsWithOverrides(workspaceId);
  return NextResponse.json({ ...data, workspaceId });
}
