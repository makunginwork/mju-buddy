# LocalOps AI — Multi-Workspace Smart Area & Civic Operations Platform

[![CI](https://github.com/makunginwork/mju-buddy/actions/workflows/ci.yml/badge.svg)](https://github.com/makunginwork/mju-buddy/actions/workflows/ci.yml)
![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Gemini Vision](https://img.shields.io/badge/Google_Gemini-Vision_%26_RAG-4285F4?logo=google)
![Vitest](https://img.shields.io/badge/Vitest-106%2F106_Passing-6E9F18?logo=vitest&logoColor=white)

> **Live Production App:** [https://mju-buddy.vercel.app/](https://mju-buddy.vercel.app/)  
> **Live Open Data Endpoint:** [GET /api/open-data](https://mju-buddy.vercel.app/api/open-data?workspace=mju_campus)  
> **Live Health Endpoint:** [GET /api/health](https://mju-buddy.vercel.app/api/health)  
> **Detailed Thai Documentation:** [PROJECT_SUMMARY_TH.md](./PROJECT_SUMMARY_TH.md)

**LocalOps AI** is a trilingual (**Thai / English / Simplified Chinese**) AI civic, travel, and campus operations platform built for **everyday users across Thailand** — not locked to a single institution. Users can switch instantly between **Thailand Public & Everyday Life**, **Chiang Mai Smart City**, and **Maejo University (MJU Campus Pilot)**, scan any Thai sign or notice into an actionable checklist + calendar event (Google Calendar & RFC 5545 `.ics`), and explore real-time `UTC+7` open/closing/closed maps.

---

## System Architecture

```mermaid
flowchart LR
  U["User (TH / EN / ZH)\nDesktop 1440px & Mobile 390px"] --> WS["Multi-Workspace UI\nThailand Public · Chiang Mai · MJU Campus"]
  WS -->|Image Upload / 1-Click Sample| SNAP["POST /api/snap\nGemini Vision + responseSchema + 22s timeout"]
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
2. **Free Keyless Internet Open Databases ([open-data.ts](./src/lib/open-data.ts), [open-data/route.ts](./src/app/api/open-data/route.ts), [thai_holidays.json](./src/data/thai_holidays.json)):**
   - **Open-Meteo Weather & Air Quality API** (10-min TTL cache + fallback): live temperature, rain probability, and **PM2.5 / US AQI** displayed on Home & Map and grounded into AI Chat responses.
   - **OpenStreetMap Overpass API** (15-min TTL cache + curated OSM fallback): on-demand nearby convenience stores (`7-Eleven`), pharmacies/clinics, ATMs/banks, and cafés across all 3 workspaces.
   - **Thai Official Public Holidays Calendar (2026–2027):** integrated into [time-aware.ts](./src/lib/time-aware.ts) so Mon–Fri government offices (Consular Affairs, DLT, Immigration, MJU Registrar) automatically report holiday closures while daily venues remain open.
3. **Real MJU Dual Electric Shuttle System ([tram.ts](./src/lib/tram.ts), [mju_locations.json](./src/data/mju_locations.json), [CampusMap.tsx](./src/components/CampusMap.tsx)):**
   - Complete **Red Line (8 stops, `#DC2626`, `07:30–17:50`)** and **Blue Line (13 stops, `#2563EB`, `07:30–17:45`)** with real OSM coordinates, numbered markers, interchange badges (`Wutthakat` & `Chutiwat`), line filter controls, and exact official timetable computation (5-min peak `07:30–09:00` & `11:00–13:00`, off-peak Red `:10/:20/:30/:40/:50` vs Blue `:00/:15/:30/:45`).
4. **Action-First Snap Sign Pipeline ([SnapUploader.tsx](./src/components/SnapUploader.tsx), [snap/route.ts](./src/app/api/snap/route.ts)):**
   - Routes vision calls to `gemini-3.5-flash-lite` primary with `gemini-3.5-flash` fallback, `1024px` client-side JPEG compression, and `22,000ms` Vision timeout guard (`GeminiTimeoutError` → HTTP `504`).
   - Converts Thai notices/menus/bus signs into trilingual structured JSON (`whatToDo`, `whereToSubmit`, Buddhist Era → CE `deadlineIso`, `checklist`), **Google Calendar** deep links, and **RFC 5545 `.ics`** downloads ([calendar.ts](./src/lib/calendar.ts)), plus 1-click sample images and a non-overlapping image inspection lightbox.
5. **Trilingual Time-Aware RAG & Security ([rag.ts](./src/lib/rag.ts), [portal-security.ts](./src/lib/portal-security.ts), [health/route.ts](./src/app/api/health/route.ts)):**
   - Uses Node's built-in `Intl.Segmenter("th", { granularity: "word" })` with synonym expansion across TH/EN/ZH, strict `verified`-only & TTL expiration filtering, timing-safe SHA-256 `STAFF_ADMIN_SECRET`, per-IP sliding-window rate limiting, HttpOnly `localops_sid` session cookie isolation, HTTP security headers in [next.config.ts](./next.config.ts), and `GET /api/health`.
6. **Calm Human-First Responsive UI ([globals.css](./src/app/globals.css), [Header.tsx](./src/components/Header.tsx)):**
   - Semantic 3-level surface tokens (`--paper`, `--sheet`, `--paper-subtle`), `Anuphan` (`line-height: 1.75`) + `JetBrains Mono` (`.font-numeric` tabular-nums), zero decorative emoji/AI-slop, `>= 40px` mobile touch targets, `0px` horizontal overflow across `1440x900` & `390x844`, and single-focus tabbed portals.

---

## Verification Metrics

| Check | Command | Latest Result |
|---|---|---|
| **TypeScript Strict Check** | `npm run typecheck` | `0 errors` |
| **ESLint Check** | `npm run lint` | `0 warnings / 0 errors` |
| **Automated Unit & API Tests (Vitest)** | `npm test` + `npm run test:repo` | **22 test files · 89 unit/API + 17 repo guards (106/106 passed)** |
| **AI Retrieval, Dual Tram & Holiday Eval** | `node scripts/eval-benchmark.mjs` | **59/59 passed (100.0%)** |
| **Next.js Production Build** | `npm run build` | **17/17 routes compiled cleanly** |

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
