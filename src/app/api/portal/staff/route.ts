import { NextResponse } from "next/server";
import { chatResponseCache } from "@/lib/cache-ratelimit";
import {
  addCustomLocation,
  getAllPortalDocs,
  getLocationsWithOverrides,
  getPendingSubmissions,
  getQueryAnalytics,
  isFirestoreConfigured,
  reviewSubmission,
  updateBuildingOverride,
  updateDocStatus,
  upsertKnowledgeDoc,
} from "@/lib/firestore-store";
import { resolveWorkspaceId } from "@/lib/workspaces";
import {
  enforcePortalWriteRateLimit,
  getStaffAuthMode,
  validateStaffPatchBody,
  validateStaffPostBody,
  verifyStaffAuth,
} from "@/lib/portal-security";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const workspaceId = resolveWorkspaceId(
    url.searchParams.get("workspace"),
    "mju_campus"
  );
  const [docs, pendingSubmissions, analytics, locationsData] =
    await Promise.all([
      getAllPortalDocs(workspaceId),
      getPendingSubmissions(),
      getQueryAnalytics(),
      getLocationsWithOverrides(workspaceId),
    ]);

  return NextResponse.json({
    workspaceId,
    storageMode: isFirestoreConfigured() ? "firestore" : "memory-demo",
    authMode: getStaffAuthMode(),
    docs,
    pendingSubmissions,
    analytics,
    buildings: locationsData.buildings,
  });
}

export async function POST(request: Request) {
  const rateLimited = enforcePortalWriteRateLimit(request, "staff");
  if (rateLimited) return rateLimited;

  const auth = verifyStaffAuth(request);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = validateStaffPostBody(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  if (parsed.data.action === "add_location") {
    const created = await addCustomLocation(
      parsed.data.location,
      parsed.data.workspaceId
    );
    chatResponseCache.clear();
    return NextResponse.json({ location: created }, { status: 201 });
  }

  const saved = await upsertKnowledgeDoc(parsed.data.doc);
  chatResponseCache.clear();
  return NextResponse.json({ doc: saved }, { status: 201 });
}

export async function PATCH(request: Request) {
  const rateLimited = enforcePortalWriteRateLimit(request, "staff");
  if (rateLimited) return rateLimited;

  const auth = verifyStaffAuth(request);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = validateStaffPatchBody(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const data = parsed.data;
  if (data.action === "set_doc_status") {
    const updated = await updateDocStatus(data.docId, data.status);
    if (!updated) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }
    chatResponseCache.clear();
    return NextResponse.json({ doc: updated });
  }

  if (data.action === "review_submission") {
    const reviewed = await reviewSubmission(data.submissionId, data.decision);
    if (!reviewed) {
      return NextResponse.json(
        { error: "Submission not found" },
        { status: 404 }
      );
    }
    chatResponseCache.clear();
    return NextResponse.json({ submission: reviewed });
  }

  const updated = await updateBuildingOverride(data.buildingId, data.override);
  if (!updated) {
    return NextResponse.json(
      { error: "Building not found" },
      { status: 404 }
    );
  }
  chatResponseCache.clear();
  return NextResponse.json({ building: updated });
}
