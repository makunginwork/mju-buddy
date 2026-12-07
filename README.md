# LocalOps AI — Smart Area & CampusOps Platform (MJU Pilot V2)

แพลตฟอร์มผู้ช่วย AI ปฏิบัติการพื้นที่อัจฉริยะ 3 ภาษา (**ไทย / English / 中文**) ที่นำร่องด้วยชุดข้อมูลจำลองภายใน **มหาวิทยาลัยแม่โจ้ (MJU Campus Pilot)** พร้อมสถาปัตยกรรมรองรับ **ร้านค้ารอบมหาวิทยาลัยและแหล่งท่องเที่ยวทั่วประเทศ**

> อัปเกรดจากเวอร์ชัน V1 (`v1.0` บนแท็ก Git `v1.0`) เป็น V2 (`LocalOps AI`) เพื่อแก้ปัญหาข้อมูลหมดอายุ การตอบข้อความลอยๆ แบบแชตบอตทั่วไป และกำแพงภาษาของป้ายไทยสำหรับผู้มาเยือนต่างชาติ

---

## ฟีเจอร์หลัก (V2 Highlights)

1. **3-Role Action Workspaces (`/`)**
   * **นักศึกษา (`student`):** Student Action Hub แสดงแถบความคืบหน้าเกณฑ์ **16 กิจกรรม / 40 ชั่วโมง**, งาน/Deadline ถัดไป พร้อมปุ่มลง **Google Calendar 1-Click** และทางลัดเข้าหน้าสแกน/พอร์ทัล
   * **บุคลากร / ผู้ดูแลสถานที่ (`staff`):** Operations Console แสดงยอดสดของคลังความรู้, คิวข่าวรออนุมัติ และคำถามที่ AI ยังไม่มีข้อมูล พร้อมปุ่มนำเข้าประกาศด่วนและแก้เวลาทำการ
   * **ผู้มาติดต่อ / นักท่องเที่ยว (`visitor`):** กระดานสถานะเปิด-ปิดสด Real-time ตามเวลาไทย (`UTC+7`) ตัวกรองโซน (`ทั้งหมด / ในมอ / รอบมอ & เที่ยว`) และปุ่มสแกนป้ายภาษาไทยแปลเป็น 3 ภาษา
2. **Cross-Lingual RAG & Action-First Snap (`/snap`)**
   * ถามเป็น **ไทย / อังกฤษ / จีน** เพื่อค้นหาคลังข้อมูลเดียวกัน และถ่ายรูปป้ายประกาศ/ใบคำร้อง มจ.16 เพื่อสรุป 3 ข้อ + **Checklist กดติ๊กได้** + **Google Calendar URL** + บันทึกลง **Student Portal** (ประมวลผลภาพใน RAM แบบ Zero Retention ตามแนวทาง PDPA)
3. **Time-Aware Smart Map & Live Shuttle (`/map`)**
   * แผนที่ Leaflet + OpenStreetMap พร้อมป้ายสถานะ `เปิดให้บริการอยู่ / ใกล้ปิดในอีก X นาที / ปิดทำการในขณะนี้`, เส้นทางรถรางไฟฟ้าจำลอง, และตัวกรองสลับดูจุดในมอ <-> ร้านค้ารอบมอ & ท่องเที่ยวเชียงใหม่
4. **1-Click Backend Portals (`/portal`, `/staff-portal`, `/student-portal`)**
   * **Staff Portal:** AI Document Ingestion (`/api/staff/ingest`) สกัดข้อความ/รูปประกาศพร้อมวันหมดอายุ (TTL), คิวอนุมัติข่าวชมรม (กันข้อมูลเท็จเข้า AI), Analytics ช่องว่างคำถาม และแก้ไขเวลาเปิด-ปิด/ประกาศชั่วคราวของอาคาร
   * **Student Portal:** จัดการ Deadline ที่บันทึกไว้, บันทึกชั่วโมงกิจกรรม (16/40 ชม.) และส่งข่าวชมรมเข้าคิวรอ Staff อนุมัติ

---

## Tech Stack (100% Google Stack)

* **Framework:** Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4
* **AI SDK & Model Routing:** `@google/genai`
  * `chat` -> `gemini-3.5-flash-lite` (500 RPD ฟรี) พร้อม fallback ไป `gemini-3.5-flash`
  * `vision` / `ingest` -> `gemini-3.5-flash` พร้อม fallback อัตโนมัติไป `gemini-3.5-flash-lite`
* **Database:** Firebase Cloud Firestore (`asia-southeast3`) ผ่าน `firebase-admin` พร้อม Memory Demo Fallback อัตโนมัติเมื่อยังไม่ได้เปิด Firestore API
* **Caching & Protection:** 5-minute TTL response cache (แยกตาม `role`, `lang`, `scope`) + Sliding-window rate limiter (`20 req/min/IP`)

---

## การติดตั้งและคำสั่งตรวจสอบ (Local Setup)

```bash
npm install
cp .env.example .env.local
# ใส่ GEMINI_API_KEY (จำเป็น) และ FIREBASE_* (ถ้าเปิด Cloud Firestore แล้ว)
npm run dev
```

คำสั่งตรวจสอบคุณภาพ:

```bash
npm test                     # Vitest unit & API route tests
npm run typecheck            # TypeScript strict check
npm run lint                 # ESLint check
npm run build                # Next.js production build
node scripts/eval-benchmark.mjs  # Automated RAG / Cross-lingual / TTL / Time-Aware benchmark
```

ดูรายละเอียดสถาปัตยกรรมและสถานะล่าสุดได้ที่ [LOCALOPS_V2_SUMMARY.md](./LOCALOPS_V2_SUMMARY.md)
