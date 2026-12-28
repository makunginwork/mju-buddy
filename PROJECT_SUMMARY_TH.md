# LocalOps AI — สรุปโปรเจกต์ฉบับสมบูรณ์ (Multi-Workspace Edition)

> **Live Production App:** [https://mju-buddy.vercel.app/](https://mju-buddy.vercel.app/)  
> **Health Diagnostics Endpoint:** [https://mju-buddy.vercel.app/api/health](https://mju-buddy.vercel.app/api/health)  
> **GitHub Repository:** [https://github.com/makunginwork/mju-buddy](https://github.com/makunginwork/mju-buddy)

---

## 1. ภาพรวมโปรเจกต์ (Project Overview)

**LocalOps AI** คือแพลตฟอร์มผู้ช่วยปฏิบัติการพื้นที่และบริการประชาชนอัจฉริยะ 3 ภาษา (**ไทย / English / 中文**) ที่พัฒนาจากต้นแบบ CampusOps ให้ **คนทั่วไปทุกคนใช้งานได้จริงทั่วประเทศไทย** โดยสามารถสลับพื้นที่ปฏิบัติการได้ทันที 3 โหมด:

1. **ทั่วไทย & ชีวิตประจำวัน (`thailand_public` — ค่าเริ่มต้น):** ข้อมูลพาสปอร์ต, ต่อบัตรประชาชน/ใบขับขี่ (DLT), ประกันสังคม/บัตรทอง, ยื่นภาษีออนไลน์, รถไฟฟ้า BTS/MRT/Airport Rail Link, รายงานตัว 90 วัน ตม., สายด่วนฉุกเฉิน (`1669 / 191 / 1441 / 1155 / 1111`), และแลนด์มาร์กท่องเที่ยว (วัดพระแก้ว, จตุจักร, เยาวราช, สนามบินสุวรรณภูมิ)
2. **เชียงใหม่ Smart City (`chiangmai_city`):** ดอยสุเทพ, ประตูท่าแพ, One Nimman, กาดหลวง, ม่อนแจ่ม, สนามบิน CNX, รพ.สวนดอก และ ตม. เชียงใหม่
3. **ม.แม่โจ้ Campus Pilot (`mju_campus`):** ข้อมูลลงทะเบียน มจ.16, กยศ., หอสมุด, แผนที่ 23 สถานที่, **รถบริการไฟฟ้า 2 สายจริง (`สายสีแดง 8 ป้าย · 07:30–17:50 น.` และ `สายสีน้ำเงิน 13 ป้าย · 07:30–17:45 น.`) พร้อมตารางเวลาออกรถจริงและจุดเปลี่ยนสาย (`อาคารวุฒากาศ` / `อาคารชูติวัตร`)** และพอร์ทัลบันทึกชั่วโมงกิจกรรม
4. **3 ฐานข้อมูลเปิดฟรีบนอินเทอร์เน็ต (Keyless Open Data + Server Cache & Fallback):**
   - **Open-Meteo Weather & Air Quality API** (`/api/open-data`): อุณหภูมิ สภาพอากาศ และค่าฝุ่น **PM2.5 / US AQI สด** แสดงบนหน้าแรก-แผนที่และป้อนเข้า AI Chat
   - **OpenStreetMap Overpass API** (`/api/open-data?nearby=...`): ดึงจุดบริการจริงรอบตัว (`ร้านสะดวกซื้อ`, `ร้านยา/คลินิก`, `ธนาคาร/ATM`, `คาเฟ่`) ครบทั้ง 3 พื้นที่
   - **ฐานข้อมูลวันหยุดราชการไทย (`thai_holidays.json`):** แจ้งเตือนปิดทำการวันหยุดนักขัตฤกษ์อัตโนมัติบนสถานที่ราชการที่เปิดเฉพาะจันทร์–ศุกร์

---

## 2. สถาปัตยกรรมระบบ (Architecture)

```mermaid
flowchart LR
  U["ผู้ใช้ (TH / EN / ZH)\nDesktop 1440px & Mobile 390px"] --> WS["Multi-Workspace UI\nทั่วไทย · เชียงใหม่ · ม.แม่โจ้"]
  WS -->|อัปโหลดภาพ / ภาพตัวอย่าง 1 คลิก| SNAP["POST /api/snap\nGemini Vision + 12s Timeout Guard"]
  SNAP --> ACT["Checklist + Google Calendar + ไฟล์ .ics"]
  WS -->|แชตถาม-ตอบ| CHAT["POST /api/chat\nRate Limit + TTL Cache"]
  CHAT --> RAG["Trilingual RAG\nIntl.Segmenter TH + TTL + Verified Filter"]
  RAG --> STORE["Dual-Layer Store\nCloud Firestore + In-Memory Fallback"]
  WS -->|ปักหมุดใหม่ / อัปเดตประกาศ| OPS["/api/portal/staff\nTiming-Safe Secret + Validation"]
  OPS --> STORE
```

---

## 3. โครงสร้างไฟล์สำคัญ (Code Map)

### UI & Design System (Universal Web UI Playbook)
* [src/app/globals.css](./src/app/globals.css) & [src/app/layout.tsx](./src/app/layout.tsx) — Semantic CSS Tokens 3 ระดับ (`--paper`, `--sheet`, `--paper-subtle`), ฟอนต์ `Anuphan` (`line-height: 1.75`) + `JetBrains Mono` (`.font-numeric`), `@media (prefers-reduced-motion: reduce)`, และ Responsive Desktop (`max-w-5xl`) + Mobile Shell
* [src/components/Header.tsx](./src/components/Header.tsx) & [src/components/BottomNav.tsx](./src/components/BottomNav.tsx) — Sticky Clean Navbar (`h-16`), แถบสลับ 3 พื้นที่ × 3 บทบาท × 3 ภาษา, ปุ่ม Primary CTA `สแกนป้าย` (`h-10`)
* [src/components/ChatInterface.tsx](./src/components/ChatInterface.tsx) — แชต RAG 3 ภาษา รองรับเสียงพูด (Speech/TTS) การ์ดสถานที่ Time-Aware และปุ่มทางออก Beginner Rescue
* [src/components/SnapUploader.tsx](./src/components/SnapUploader.tsx) — สแกนป้ายไทยด้วย Gemini Vision, ภาพตัวอย่าง 1 คลิก, Non-Overlapping Lightbox Toolbar (`h-14`), ปุ่ม Google Calendar และดาวน์โหลด `.ics`
* [src/components/CampusMap.tsx](./src/components/CampusMap.tsx) — แผนที่ Leaflet + SVG Vector Markers, ปรับศูนย์กลางตามพื้นที่อัตโนมัติ, แสดงสถานะเปิด-ปิด `UTC+7`, และปุ่มล้างตัวกรอง
* [src/app/portal/page.tsx](./src/app/portal/page.tsx), [src/app/staff-portal/page.tsx](./src/app/staff-portal/page.tsx), [src/app/student-portal/page.tsx](./src/app/student-portal/page.tsx) — พอร์ทัล 3 ภาษาแบบ Single-Focus Tabs พร้อมฟอร์มปักหมุดสถานที่ใหม่ (`add_location`) และดาวน์โหลด `.ics`

### Backend API & Core Libraries
* [src/lib/workspaces.ts](./src/lib/workspaces.ts) — Multi-Workspace Registry และชุดข้อมูล `thailand_public`, `chiangmai_city`, `mju_campus`
* [src/lib/open-data.ts](./src/lib/open-data.ts) & [src/app/api/open-data/route.ts](./src/app/api/open-data/route.ts) — เชื่อมต่อ Open-Meteo Weather/PM2.5 และ OpenStreetMap Overpass Nearby POI พร้อม TTL Cache และ Fallback
* [src/data/thai_holidays.json](./src/data/thai_holidays.json) & [src/lib/tram.ts](./src/lib/tram.ts) — ฐานข้อมูลวันหยุดราชการไทย 2569–2570 และโมเดลตารางเดินรถไฟฟ้า ม.แม่โจ้ 2 สายจริง (`getNextTramDeparture`, `getMultiLineTramStates`)
* [src/app/api/health/route.ts](./src/app/api/health/route.ts) — Endpoint ตรวจสุขภาพระบบ (`GET /api/health`)
* [src/app/api/chat/route.ts](./src/app/api/chat/route.ts), [src/app/api/snap/route.ts](./src/app/api/snap/route.ts), [src/app/api/locations/route.ts](./src/app/api/locations/route.ts), [src/app/api/staff/ingest/route.ts](./src/app/api/staff/ingest/route.ts)
* [src/app/api/portal/staff/route.ts](./src/app/api/portal/staff/route.ts) & [src/app/api/portal/student/route.ts](./src/app/api/portal/student/route.ts)
* [src/lib/rag.ts](./src/lib/rag.ts), [src/lib/time-aware.ts](./src/lib/time-aware.ts), [src/lib/calendar.ts](./src/lib/calendar.ts), [src/lib/gemini-runner.ts](./src/lib/gemini-runner.ts), [src/lib/firestore-store.ts](./src/lib/firestore-store.ts), [src/lib/portal-security.ts](./src/lib/portal-security.ts), [src/lib/cache-ratelimit.ts](./src/lib/cache-ratelimit.ts)
* [.github/workflows/ci.yml](./.github/workflows/ci.yml) & [next.config.ts](./next.config.ts) — GitHub Actions CI และ HTTP Security Headers

---

## 4. สถานะการทดสอบและคุณภาพ (Verification Results)

* **Unit & API Tests (`npm test`):** ผ่าน **22 ไฟล์ / 106 tests (0 failed)** ครอบคลุม Dual Tram Lines & Timetable, Open-Meteo & OSM Open Data, Thai Public Holidays, Workspace Hygiene, Security/Auth/Session Isolation, `.ics` Export, Add-Pin API, `/api/health`, UI Playbook Compliance และ Repo Readiness
* **AI Retrieval, Dual Tram & Holiday Eval (`node scripts/eval-benchmark.mjs`):** **59/59 passed (100.0%)** ครอบคลุมทั้ง 3 พื้นที่ × 3 ภาษา
* **TypeScript & ESLint (`npm run typecheck && npm run lint`):** **0 errors / 0 warnings**
* **Next.js Production Build (`npm run build`):** ผ่าน **17/17 routes**
* **Browser UI Quality Gate (`1440x900` & `390x844`):** `0px` Horizontal Overflow ทุกหน้า, ปุ่มกรองสายรถไฟฟ้าไม่ตัดคำ (`ทั้ง 2 สาย` / `แดง (8)` / `น้ำเงิน (13)`), แสดงครบ 21 ป้ายรถราง, ดึงหมุด OpenStreetMap ใกล้เคียงและอากาศ/PM2.5 สด, และทดสอบ `/snap` ด้วยภาพป้ายรถไฟฟ้าจริงตอบกลับใน `6.2 วิ` (`matchedLocationId: loc-004`)
