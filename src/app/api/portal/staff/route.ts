import { NextResponse } from "next/server";
import { chatResponseCache } from "@/lib/cache-ratelimit";
import {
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
import type {
  DomainZone,
  KnowledgeCategory,
  KnowledgeEntry,
  KnowledgeStatus,
  UserRole,
} from "@/types";

export async function GET() {
  const [docs, pendingSubmissions, analytics, locationsData] =
    await Promise.all([
      getAllPortalDocs(),
      getPendingSubmissions(),
      getQueryAnalytics(),
      getLocationsWithOverrides(),
    ]);

  return NextResponse.json({
    storageMode: isFirestoreConfigured() ? "firestore" : "memory-demo",
    docs,
    pendingSubmissions,
    analytics,
    buildings: locationsData.buildings,
  });
}

export async function POST(request: Request) {
  let body: {
    action?: string;
    doc?: {
      id?: string;
      zone?: DomainZone;
      title?: string;
      category?: KnowledgeCategory;
      roles?: UserRole[];
      content?: string;
      source?: string;
      sourceUrl?: string;
      keywords?: string[];
      expiresAt?: string | null;
    };
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (body.action === "publish_doc" && body.doc) {
    const title = body.doc.title?.trim();
    const content = body.doc.content?.trim();
    if (!title || !content) {
      return NextResponse.json(
        { error: "กรุณาระบุหัวข้อและรายละเอียดประกาศ" },
        { status: 400 }
      );
    }

    const entry: KnowledgeEntry = {
      id: body.doc.id?.trim() || `doc-staff-${Date.now()}`,
      zone: body.doc.zone === "external" ? "external" : "campus",
      category: body.doc.category ?? "academic",
      roles:
        body.doc.roles && body.doc.roles.length > 0
          ? body.doc.roles
          : ["student"],
      title,
      content,
      source: body.doc.source?.trim() || "เจ้าหน้าที่ ม.แม่โจ้ (Staff Portal)",
      sourceUrl: body.doc.sourceUrl?.trim() || "https://www.mju.ac.th",
      keywords:
        body.doc.keywords && body.doc.keywords.length > 0
          ? body.doc.keywords
          : [title],
      status: "verified",
      sourceType: "official",
      expiresAt: body.doc.expiresAt ?? null,
    };

    const saved = await upsertKnowledgeDoc(entry);
    chatResponseCache.clear();
    return NextResponse.json({ doc: saved }, { status: 201 });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}

export async function PATCH(request: Request) {
  let body: {
    action?: string;
    docId?: string;
    status?: KnowledgeStatus;
    submissionId?: string;
    decision?: "approved" | "rejected";
    buildingId?: string;
    openHours?: string;
    phone?: string;
    temporaryNotice?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (body.action === "set_doc_status" && body.docId && body.status) {
    const updated = await updateDocStatus(body.docId, body.status);
    if (!updated) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }
    chatResponseCache.clear();
    return NextResponse.json({ doc: updated });
  }

  if (
    body.action === "review_submission" &&
    body.submissionId &&
    (body.decision === "approved" || body.decision === "rejected")
  ) {
    const reviewed = await reviewSubmission(body.submissionId, body.decision);
    if (!reviewed) {
      return NextResponse.json(
        { error: "Submission not found" },
        { status: 404 }
      );
    }
    chatResponseCache.clear();
    return NextResponse.json({ submission: reviewed });
  }

  if (body.action === "override_building" && body.buildingId) {
    const updated = await updateBuildingOverride(body.buildingId, {
      ...(body.openHours !== undefined ? { openHours: body.openHours.trim() } : {}),
      ...(body.phone !== undefined ? { phone: body.phone.trim() } : {}),
      ...(body.temporaryNotice !== undefined
        ? { temporaryNotice: body.temporaryNotice.trim() }
        : {}),
    });
    if (!updated) {
      return NextResponse.json(
        { error: "Building not found" },
        { status: 404 }
      );
    }
    chatResponseCache.clear();
    return NextResponse.json({ building: updated });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
