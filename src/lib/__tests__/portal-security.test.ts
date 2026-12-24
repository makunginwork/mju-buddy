import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase-admin", () => ({
  getFirestoreDb: () => null,
}));

import { portalWriteRateLimiter } from "@/lib/cache-ratelimit";
import { resetMemoryStoreForTests } from "@/lib/firestore-store";
import {
  getOrCreateStudentSession,
  isSafeEntityId,
  isValidHttpUrl,
  PORTAL_LIMITS,
} from "@/lib/portal-security";
import {
  GET as staffGet,
  PATCH as staffPatch,
  POST as staffPost,
} from "@/app/api/portal/staff/route";
import {
  DELETE as studentDelete,
  GET as studentGet,
  PATCH as studentPatch,
  POST as studentPost,
} from "@/app/api/portal/student/route";

function extractCookiePair(setCookieHeader: string | null): string {
  expect(setCookieHeader).toBeTruthy();
  return String(setCookieHeader).split(";")[0];
}

describe("Portal Security & Route Hardening", () => {
  const originalSecret = process.env.STAFF_ADMIN_SECRET;

  beforeEach(() => {
    delete process.env.STAFF_ADMIN_SECRET;
    portalWriteRateLimiter.clear();
    resetMemoryStoreForTests();
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.STAFF_ADMIN_SECRET;
    } else {
      process.env.STAFF_ADMIN_SECRET = originalSecret;
    }
  });

  describe("Staff authMode & STAFF_ADMIN_SECRET", () => {
    it("reports demo-open when STAFF_ADMIN_SECRET is unset and allows writes", async () => {
      const getRes = await staffGet(new Request("http://localhost/api/portal/staff"));
      expect(getRes.status).toBe(200);
      const getBody = await getRes.json();
      expect(getBody.authMode).toBe("demo-open");

      const postRes = await staffPost(
        new Request("http://localhost/api/portal/staff", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "10.0.0.1",
          },
          body: JSON.stringify({
            action: "publish_doc",
            doc: {
              title: "ประกาศทดสอบ Demo",
              content: "รายละเอียดทดสอบ",
              category: "academic",
              zone: "campus",
              roles: ["student"],
            },
          }),
        })
      );
      expect(postRes.status).toBe(201);
    });

    it("enforces timing-safe x-staff-secret / Bearer auth on POST and PATCH when STAFF_ADMIN_SECRET is set", async () => {
      process.env.STAFF_ADMIN_SECRET = "mju-super-secret-2026";

      const getRes = await staffGet(new Request("http://localhost/api/portal/staff"));
      expect((await getRes.json()).authMode).toBe("token-protected");

      // Missing credentials -> 401
      const noAuthPost = await staffPost(
        new Request("http://localhost/api/portal/staff", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "10.0.0.2",
          },
          body: JSON.stringify({
            action: "publish_doc",
            doc: { title: "Test", content: "Body" },
          }),
        })
      );
      expect(noAuthPost.status).toBe(401);

      // Wrong length credential -> 401 (never throws RangeError)
      const wrongLenPatch = await staffPatch(
        new Request("http://localhost/api/portal/staff", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-staff-secret": "short",
            "x-forwarded-for": "10.0.0.2",
          },
          body: JSON.stringify({
            action: "set_doc_status",
            docId: "doc-001",
            status: "expired",
          }),
        })
      );
      expect(wrongLenPatch.status).toBe(401);

      // Valid x-staff-secret -> 201
      const validHeaderPost = await staffPost(
        new Request("http://localhost/api/portal/staff", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-staff-secret": "mju-super-secret-2026",
            "x-forwarded-for": "10.0.0.2",
          },
          body: JSON.stringify({
            action: "publish_doc",
            doc: { title: "Protected Doc", content: "Protected Content" },
          }),
        })
      );
      expect(validHeaderPost.status).toBe(201);

      // Valid Authorization: Bearer -> 200
      const validBearerPatch = await staffPatch(
        new Request("http://localhost/api/portal/staff", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            authorization: "Bearer mju-super-secret-2026",
            "x-forwarded-for": "10.0.0.2",
          },
          body: JSON.stringify({
            action: "set_doc_status",
            docId: "doc-001",
            status: "expired",
          }),
        })
      );
      expect(validBearerPatch.status).toBe(200);
    });
  });

  describe("Per-IP Rate Limiting (429 + Retry-After)", () => {
    it("rate limits staff POST/PATCH at 30 writes/min per IP", async () => {
      for (let i = 0; i < 30; i++) {
        const res = await staffPatch(
          new Request("http://localhost/api/portal/staff", {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "x-forwarded-for": "192.168.10.50",
            },
            body: JSON.stringify({
              action: "set_doc_status",
              docId: "doc-001",
              status: "verified",
            }),
          })
        );
        expect(res.status).toBe(200);
      }

      const blocked = await staffPost(
        new Request("http://localhost/api/portal/staff", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "192.168.10.50",
          },
          body: JSON.stringify({
            action: "publish_doc",
            doc: { title: "Overflow", content: "Overflow" },
          }),
        })
      );
      expect(blocked.status).toBe(429);
      expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThan(0);

      // Different IP is still allowed
      const otherIp = await staffPost(
        new Request("http://localhost/api/portal/staff", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "192.168.10.51",
          },
          body: JSON.stringify({
            action: "publish_doc",
            doc: { title: "Other IP", content: "Allowed" },
          }),
        })
      );
      expect(otherIp.status).toBe(201);
    });

    it("rate limits student POST/PATCH/DELETE at 30 writes/min per IP", async () => {
      for (let i = 0; i < 30; i++) {
        const res = await studentPatch(
          new Request("http://localhost/api/portal/student", {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "x-forwarded-for": "192.168.20.1",
              cookie: "localops_sid=rl-session",
            },
            body: JSON.stringify({
              action: "toggle_task",
              taskId: "task-seed-1",
            }),
          })
        );
        expect(res.status).toBe(200);
      }

      const blockedDelete = await studentDelete(
        new Request("http://localhost/api/portal/student?taskId=task-seed-1", {
          method: "DELETE",
          headers: {
            "x-forwarded-for": "192.168.20.1",
            cookie: "localops_sid=rl-session",
          },
        })
      );
      expect(blockedDelete.status).toBe(429);
      expect(
        Number(blockedDelete.headers.get("Retry-After"))
      ).toBeGreaterThan(0);
    });
  });

  describe("Staff Input Allowlists, URL Checks & Length Caps", () => {
    it("validates HTTP/HTTPS URLs and rejects javascript:/data: schemes", async () => {
      expect(isValidHttpUrl("https://www.mju.ac.th/news")).toBe(true);
      expect(isValidHttpUrl("http://reg.mju.ac.th")).toBe(true);
      expect(isValidHttpUrl("javascript:alert(1)")).toBe(false);
      expect(isValidHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(
        false
      );

      for (const badUrl of [
        "javascript:alert(1)",
        "data:text/html;base64,SGVsbG8=",
        "ftp://files.example.com/a.pdf",
      ]) {
        const res = await staffPost(
          new Request("http://localhost/api/portal/staff", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-forwarded-for": "10.1.1.1",
            },
            body: JSON.stringify({
              action: "publish_doc",
              doc: {
                title: "URL Test",
                content: "Content",
                sourceUrl: badUrl,
              },
            }),
          })
        );
        expect(res.status).toBe(400);
      }
    });

    it("rejects disallowed category, zone, roles, status, and actions", async () => {
      const badCases = [
        { action: "drop_database" },
        {
          action: "publish_doc",
          doc: { title: "t", content: "c", category: "not_a_category" },
        },
        {
          action: "publish_doc",
          doc: { title: "t", content: "c", zone: "mars" },
        },
        {
          action: "publish_doc",
          doc: { title: "t", content: "c", roles: ["superadmin"] },
        },
        {
          action: "publish_doc",
          doc: { title: "t", content: "c", status: "archived" },
        },
      ];

      for (const payload of badCases) {
        const res = await staffPost(
          new Request("http://localhost/api/portal/staff", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-forwarded-for": "10.1.1.2",
            },
            body: JSON.stringify(payload),
          })
        );
        expect(res.status).toBe(400);
      }

      const badPatch = await staffPatch(
        new Request("http://localhost/api/portal/staff", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "10.1.1.2",
          },
          body: JSON.stringify({
            action: "set_doc_status",
            docId: "doc-001",
            status: "bogus",
          }),
        })
      );
      expect(badPatch.status).toBe(400);
    });

    it("rejects unsafe Firestore entity/session IDs (., .., leading/trailing dots, __reserved__)", async () => {
      expect(isSafeEntityId("doc-001")).toBe(true);
      expect(isSafeEntityId("doc.v1")).toBe(true);
      for (const badId of [
        ".",
        "..",
        ".hidden",
        "trailing.",
        "a..b",
        "__users__",
        "__name__",
        "a/b",
      ]) {
        expect(isSafeEntityId(badId)).toBe(false);

        const staffBad = await staffPatch(
          new Request("http://localhost/api/portal/staff", {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "x-forwarded-for": "10.1.1.9",
            },
            body: JSON.stringify({
              action: "set_doc_status",
              docId: badId,
              status: "expired",
            }),
          })
        );
        expect(staffBad.status).toBe(400);

        const studentBad = await studentDelete(
          new Request(
            `http://localhost/api/portal/student?taskId=${encodeURIComponent(badId)}`,
            {
              method: "DELETE",
              headers: {
                cookie: "localops_sid=valid-sess",
                "x-forwarded-for": "10.1.1.9",
              },
            }
          )
        );
        expect(studentBad.status).toBe(400);
      }

      // Reserved __users__ session cookie must be replaced with a fresh UUID
      const reservedSession = getOrCreateStudentSession(
        new Request("http://localhost/api/portal/student", {
          headers: { cookie: "localops_sid=__users__" },
        })
      );
      expect(reservedSession.isNew).toBe(true);
      expect(reservedSession.sessionId).not.toBe("__users__");
    });

    it("caps title, content, source, keywords, openHours, phone, and temporaryNotice", async () => {
      const resPost = await staffPost(
        new Request("http://localhost/api/portal/staff", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "10.1.1.3",
          },
          body: JSON.stringify({
            action: "publish_doc",
            doc: {
              title: "T".repeat(300),
              content: "C".repeat(4000),
              source: "S".repeat(250),
              keywords: Array.from({ length: 20 }, (_, i) =>
                `kw-${i}-${"x".repeat(90)}`
              ),
              category: "shop",
              zone: "external",
              roles: ["visitor", "student"],
            },
          }),
        })
      );
      expect(resPost.status).toBe(201);
      const postData = await resPost.json();
      expect(postData.doc.title.length).toBe(PORTAL_LIMITS.TITLE_MAX);
      expect(postData.doc.content.length).toBe(PORTAL_LIMITS.CONTENT_MAX);
      expect(postData.doc.source.length).toBe(PORTAL_LIMITS.SOURCE_MAX);
      expect(postData.doc.keywords).toHaveLength(
        PORTAL_LIMITS.KEYWORDS_MAX_ITEMS
      );
      expect(
        postData.doc.keywords.every(
          (k: string) => k.length <= PORTAL_LIMITS.KEYWORD_MAX_LEN
        )
      ).toBe(true);

      const resPatch = await staffPatch(
        new Request("http://localhost/api/portal/staff", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "10.1.1.3",
          },
          body: JSON.stringify({
            action: "override_building",
            buildingId: "loc-001",
            openHours: "H".repeat(250),
            phone: "P".repeat(120),
            temporaryNotice: "N".repeat(600),
          }),
        })
      );
      expect(resPatch.status).toBe(200);
      const patchData = await resPatch.json();
      expect(patchData.building.openHours.length).toBe(
        PORTAL_LIMITS.OPEN_HOURS_MAX
      );
      expect(patchData.building.phone.length).toBe(PORTAL_LIMITS.PHONE_MAX);
      expect(patchData.building.temporaryNotice.length).toBe(
        PORTAL_LIMITS.TEMPORARY_NOTICE_MAX
      );
    });
  });

  describe("Student Session Cookies, Isolation, Bounds & 404 Delete", () => {
    it("issues HttpOnly localops_sid cookie and isolates tasks/activities across sessions", async () => {
      const sessionCheck = getOrCreateStudentSession(
        new Request("http://localhost/api/portal/student")
      );
      expect(sessionCheck.isNew).toBe(true);
      expect(sessionCheck.sessionId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      );

      // Session A GET issues Set-Cookie
      const getA = await studentGet(
        new Request("http://localhost/api/portal/student")
      );
      expect(getA.status).toBe(200);
      const setCookieA = getA.headers.get("Set-Cookie");
      expect(setCookieA).toContain("localops_sid=");
      expect(setCookieA).toContain("Path=/");
      expect(setCookieA).toContain("HttpOnly");
      expect(setCookieA).toContain("SameSite=Lax");
      expect(setCookieA).toContain("Max-Age=2592000");

      const cookieA = extractCookiePair(setCookieA);

      // Session B GET issues a different Set-Cookie
      const getB = await studentGet(
        new Request("http://localhost/api/portal/student")
      );
      const cookieB = extractCookiePair(getB.headers.get("Set-Cookie"));
      expect(cookieB).not.toBe(cookieA);

      // Session A adds a task and an activity
      const addTaskRes = await studentPost(
        new Request("http://localhost/api/portal/student", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            cookie: cookieA,
            "x-forwarded-for": "10.2.2.1",
          },
          body: JSON.stringify({
            action: "add_task",
            title: "Task Only For A",
          }),
        })
      );
      expect(addTaskRes.status).toBe(201);
      // Existing cookie must not be re-issued
      expect(addTaskRes.headers.get("Set-Cookie")).toBeNull();
      const { task: taskA } = await addTaskRes.json();

      await studentPost(
        new Request("http://localhost/api/portal/student", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            cookie: cookieA,
            "x-forwarded-for": "10.2.2.1",
          },
          body: JSON.stringify({
            action: "add_activity",
            title: "Activity Only For A",
            hours: 4,
          }),
        })
      );

      // Session B must NOT see Session A's task or activity
      const checkB = await studentGet(
        new Request("http://localhost/api/portal/student", {
          headers: { cookie: cookieB },
        })
      );
      const bodyB = await checkB.json();
      expect(bodyB.tasks.some((t: { id: string }) => t.id === taskA.id)).toBe(
        false
      );
      expect(
        bodyB.activities.some(
          (a: { title: string }) => a.title === "Activity Only For A"
        )
      ).toBe(false);

      // Session B cannot delete Session A's task -> 404
      const crossDelete = await studentDelete(
        new Request(
          `http://localhost/api/portal/student?taskId=${encodeURIComponent(taskA.id)}`,
          {
            method: "DELETE",
            headers: {
              cookie: cookieB,
              "x-forwarded-for": "10.2.2.2",
            },
          }
        )
      );
      expect(crossDelete.status).toBe(404);

      // Session A deletes its own task -> 200, second delete -> 404
      const ownDelete = await studentDelete(
        new Request(
          `http://localhost/api/portal/student?taskId=${encodeURIComponent(taskA.id)}`,
          {
            method: "DELETE",
            headers: {
              cookie: cookieA,
              "x-forwarded-for": "10.2.2.1",
            },
          }
        )
      );
      expect(ownDelete.status).toBe(200);

      const repeatDelete = await studentDelete(
        new Request(
          `http://localhost/api/portal/student?taskId=${encodeURIComponent(taskA.id)}`,
          {
            method: "DELETE",
            headers: {
              cookie: cookieA,
              "x-forwarded-for": "10.2.2.1",
            },
          }
        )
      );
      expect(repeatDelete.status).toBe(404);
    });

    it("rejects invalid add_activity hours (<= 0, > 24, NaN) and validates submit_notice", async () => {
      for (const badHours of [0, -3, 24.5, 100, "not-a-number", null]) {
        const res = await studentPost(
          new Request("http://localhost/api/portal/student", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              cookie: "localops_sid=bounds-sess",
              "x-forwarded-for": "10.3.3.1",
            },
            body: JSON.stringify({
              action: "add_activity",
              title: "Test Activity",
              hours: badHours,
            }),
          })
        );
        expect(res.status).toBe(400);
      }

      // Valid boundary 24 hours succeeds & caps long title/category
      const validAct = await studentPost(
        new Request("http://localhost/api/portal/student", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            cookie: "localops_sid=bounds-sess",
            "x-forwarded-for": "10.3.3.1",
          },
          body: JSON.stringify({
            action: "add_activity",
            title: "A".repeat(250),
            category: "C".repeat(150),
            hours: 24,
          }),
        })
      );
      expect(validAct.status).toBe(201);
      const actBody = await validAct.json();
      expect(actBody.activity.hours).toBe(24);
      expect(actBody.activity.title.length).toBe(PORTAL_LIMITS.TITLE_MAX);
      expect(actBody.activity.category.length).toBe(
        PORTAL_LIMITS.ACTIVITY_CATEGORY_MAX
      );

      // submit_notice rejects invalid category & invalid expiresAt
      const badCategoryNotice = await studentPost(
        new Request("http://localhost/api/portal/student", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            cookie: "localops_sid=bounds-sess",
            "x-forwarded-for": "10.3.3.1",
          },
          body: JSON.stringify({
            action: "submit_notice",
            title: "ข่าวชมรม",
            content: "รายละเอียด",
            category: "invalid_cat",
          }),
        })
      );
      expect(badCategoryNotice.status).toBe(400);

      const badDateNotice = await studentPost(
        new Request("http://localhost/api/portal/student", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            cookie: "localops_sid=bounds-sess",
            "x-forwarded-for": "10.3.3.1",
          },
          body: JSON.stringify({
            action: "submit_notice",
            title: "ข่าวชมรม",
            content: "รายละเอียด",
            category: "activity",
            expiresAt: "not-a-date",
          }),
        })
      );
      expect(badDateNotice.status).toBe(400);

      // Valid submit_notice caps text lengths
      const okNotice = await studentPost(
        new Request("http://localhost/api/portal/student", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            cookie: "localops_sid=bounds-sess",
            "x-forwarded-for": "10.3.3.1",
          },
          body: JSON.stringify({
            action: "submit_notice",
            title: "T".repeat(200),
            content: "D".repeat(3000),
            category: "activity",
            submitterName: "N".repeat(200),
            expiresAt: "2026-12-30",
          }),
        })
      );
      expect(okNotice.status).toBe(201);
      const noticeData = await okNotice.json();
      expect(noticeData.submission.title.length).toBe(PORTAL_LIMITS.TITLE_MAX);
      expect(noticeData.submission.content.length).toBe(
        PORTAL_LIMITS.CONTENT_MAX
      );
      expect(noticeData.submission.submitterName.length).toBe(
        PORTAL_LIMITS.SUBMITTER_NAME_MAX
      );
    });
  });
});
