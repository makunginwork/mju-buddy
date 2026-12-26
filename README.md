# LocalOps AI — Multi-Workspace Smart Area & Civic Operations Platform

[![CI](https://github.com/makunginwork/mju-buddy/actions/workflows/ci.yml/badge.svg)](https://github.com/makunginwork/mju-buddy/actions/workflows/ci.yml)
![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Gemini Vision](https://img.shields.io/badge/Google_Gemini-Vision_%26_RAG-4285F4?logo=google)
![Vitest](https://img.shields.io/badge/Vitest-93%2F93_Passing-6E9F18?logo=vitest&logoColor=white)

> **Live Production App:** [https://mju-buddy.vercel.app/](https://mju-buddy.vercel.app/)  
> **Live Health Endpoint:** [GET /api/health](https://mju-buddy.vercel.app/api/health)  
> **Detailed Thai Documentation:** [PROJECT_SUMMARY_TH.md](./PROJECT_SUMMARY_TH.md)

**LocalOps AI** is a trilingual (**Thai / English / Simplified Chinese**) AI civic, travel, and campus operations platform built for **everyday users across Thailand** — not locked to a single institution. Users can switch instantly between **Thailand Public & Everyday Life**, **Chiang Mai Smart City**, and **Maejo University (MJU Campus Pilot)**, scan any Thai sign or notice into an actionable checklist + calendar event (Google Calendar & RFC 5545 `.ics`), and explore real-time `UTC+7` open/closing/closed maps.

---

## System Architecture

```mermaid
flowchart LR
  U["User (TH / EN / ZH)\nDesktop 1440px & Mobile 390px"] --> WS["Multi-Workspace UI\nThailand Public · Chiang Mai · MJU Campus"]
  WS -->|Image Upload / 1-Click Sample| SNAP["POST /api/snap\nGemini Vision + 12s Per-Attempt Guard"]
  SNAP --> ACT["Structured Action\nChecklist · Google Calendar · .ics Download"]
  WS -->|Question + Scope + Workspace| CHAT["POST /api/chat\nRate Limiter + 5m TTL Cache"]
  CHAT --> RAG["Trilingual Lexical RAG\nIntl.Segmenter TH + TTL Expiry + Verified Filter"]
  RAG --> STORE["Dual-Layer Store\nCloud Firestore Primary + In-Memory Fallback"]
  WS -->|Staff Ops & Add Pin| OPS["POST / PATCH /api/portal/staff\nTiming-Safe Secret + Input Validation"]
  OPS --> STORE
  WS -->|Personal Tasks| STU["/api/portal/student\nHttpOnly Cookie Session Isolation (localops_sid)"]
  STU --> STORE
```

---

## Core Engineering Highlights

1. **Multi-Workspace Tenant Architecture ([workspaces.ts](./src/lib/workspaces.ts)):**
   - Instant switching between `thailand_public` (default for general public: passports, driver's licenses, BTS/MRT/ARL, 90-day immigration reports, emergency hotlines `1669/1441/1155`, Grand Palace, Chatuchak, Yaowarat), `chiangmai_city`, and `mju_campus`.
   - Workspace-isolated RAG knowledge, map centers, custom venue pins (`POST /api/portal/staff` `action: "add_location"`), and regional fallback helplines.
2. **Action-First Snap Sign Pipeline ([SnapUploader.tsx](./src/components/SnapUploader.tsx), [snap/route.ts](./src/app/api/snap/route.ts)):**
   - Routes vision calls to `gemini-3.5-flash-lite` primary with `gemini-3.5-flash` fallback and a `12,000ms` per-attempt timeout guard (`GeminiTimeoutError` → HTTP `504`).
   - Converts Thai notices/menus into trilingual structured JSON (`whatToDo`, `whereToSubmit`, Buddhist Era → CE `deadlineIso`, `checklist`), **Google Calendar** deep links, and **RFC 5545 `.ics`** downloads ([calendar.ts](./src/lib/calendar.ts)), plus 1-click sample images and a non-overlapping image inspection lightbox.
3. **Trilingual Time-Aware RAG ([rag.ts](./src/lib/rag.ts), [time-aware.ts](./src/lib/time-aware.ts)):**
   - Uses Node's built-in `Intl.Segmenter("th", { granularity: "word" })` with synonym expansion across TH/EN/ZH, strict `verified`-only & TTL expiration filtering, verified source-ID stripping, and real-time `Asia/Bangkok (UTC+7)` open/closing/closed badges.
4. **Security, Session Isolation & Observability ([portal-security.ts](./src/lib/portal-security.ts), [health/route.ts](./src/app/api/health/route.ts)):**
   - Timing-safe SHA-256 `STAFF_ADMIN_SECRET` verification (`x-staff-secret` / `Bearer`), per-IP sliding-window rate limiting (`30 writes/min`), strict allowlists/bounds, `http(s)://` URL validation, HttpOnly `localops_sid` session cookie isolation (500-session LRU cap), HTTP security headers in [next.config.ts](./next.config.ts), and `GET /api/health`.
5. **Calm Human-First Responsive UI ([globals.css](./src/app/globals.css), [Header.tsx](./src/components/Header.tsx)):**
   - Semantic 3-level surface tokens (`--paper`, `--sheet`, `--paper-subtle`), `Anuphan` (`line-height: 1.75`) + `JetBrains Mono` (`.font-numeric` tabular-nums), zero decorative emoji/AI-slop, `>= 40px` mobile touch targets, `0px` horizontal overflow across `1440x900` & `390x844`, and single-focus tabbed portals.

---

## Verification Metrics

| Check | Command | Latest Result |
|---|---|---|
| **TypeScript Strict Check** | `npm run typecheck` | `0 errors` |
| **ESLint Check** | `npm run lint` | `0 warnings / 0 errors` |
| **Automated Unit & API Tests (Vitest)** | `npm test` | **19 test files · 93/93 passed** |
| **AI Retrieval, Workspace & Time-Aware Eval** | `node scripts/eval-benchmark.mjs` | **54/54 passed (100.0%)** |
| **Next.js Production Build** | `npm run build` | **16/16 routes compiled cleanly** |

---

## Local Quickstart

```bash
git clone https://github.com/makunginwork/mju-buddy.git
cd mju-buddy
npm install
cp .env.example .env.local
# Set GEMINI_API_KEY in .env.local (FIREBASE_* and STAFF_ADMIN_SECRET are optional)
npm run dev
```

Run the full quality gate locally:

```bash
npm run typecheck && npm run lint && npm test && node scripts/eval-benchmark.mjs && npm run build
```
