# สรุปผลการพัฒนา LocalOps AI (MJU Buddy V2)

เอกสารนี้สรุปการอัปเกรดระบบจาก **V1 (`v1.0` บน branch `main`)** สู่ **V2 (`LocalOps AI` บน branch `v2`)** พร้อมหลักฐานการทดสอบ ข้อจำกัดปัจจุบัน และสิ่งที่ต้องดำเนินการต่ออย่างตรงไปตรงมา

---

## 1. การรีแบรนด์และสเกลระดับประเทศ (Rebranding & Nationwide Scale)
* **ชื่อผลงาน:** **LocalOps AI — Smart Area & CampusOps Platform** (นำร่องด้วย Mock-up Dataset ของมหาวิทยาลัยแม่โจ้ เพื่อรองรับการขยายสู่ร้านค้ารอบมหาวิทยาลัยและแหล่งท่องเที่ยวทั่วไทย)
* **โลโก้ใหม่:** เปลี่ยนจากไอคอนหน้าหุ่นยนต์เป็นหมุดพิกัด + คลื่นสัญญาณสด + ใบไม้สีทองบนพื้นเขียว `#006837`
  * ไฟล์: `public/icons/icon-192x192.png`, `public/icons/icon-512x512.png`, `public/icons/icon.svg`
  * อัปเดต `public/manifest.json`, `src/app/layout.tsx`, `src/components/Header.tsx`, `src/app/portal/page.tsx`, `src/lib/calendar.ts`
* **3 ภาษา (`ไทย / EN / 中文`) + Cross-Lingual RAG:**
  * ยกเลิกคำเมือง (Northern Thai) และเปลี่ยนเป็นภาษากลางทั้งหมด พร้อมเพิ่มสวิตช์สลับภาษาใน Header (`ไทย | EN | 中文`)
  * อัปเดต `src/lib/rag.ts`, `src/lib/prompts.ts`, `src/lib/i18n.ts`, `src/app/api/chat/route.ts`, `src/app/api/snap/route.ts` ให้ผู้ใช้ถามเป็นภาษาอังกฤษหรือจีนแล้วค้นหาข้อมูลจากฐานไทย-อังกฤษ-จีน และให้ Gemini ตอบกลับเป็นภาษาที่เลือก
  * เพิ่มข้อมูลจำลองโซนภายนอก (`zone: "external"`) ใน `src/data/mju_knowledge.json` และ `src/data/mju_locations.json` อีก 6 ชุด (กาดหน้ามอ, คาเฟ่ Co-working, ร้านถ่ายเอกสาร/ซักอบรีด, วัดพระธาตุดอยสุเทพ, ม่อนแจ่ม-แม่ริม, ประตูท่าแพ & ไนท์บาซาร์)

---

## 2. การปรับ UX และ Action-First Workflows
* **Header บางลง:** ตัดแถบสวิตช์ชั้นที่ 3 ออกจาก `src/components/Header.tsx` แล้วย้ายตัวกรองโซน (`ทั้งหมด / ในมอ (Pilot) / รอบมอ & เที่ยว`) ไปอยู่ในโหมดผู้มาติดต่อและด้านบนของ `src/components/CampusMap.tsx`
* **หน้าแรก (`/`) แยกเป็น 3 Role Action Workspaces ใน `src/components/ChatInterface.tsx`:**
  1. **นักศึกษา (`student`):** แสดงแถบกิจกรรม `X/16 กิจกรรม • Y/40h`, งาน/Deadline ถัดไป + ปุ่ม `Google Calendar`, ปุ่มสแกนประกาศ และปุ่มเข้า Student Portal
  2. **บุคลากร (`staff`):** แสดงตัวเลขสด (`คลังความรู้ / คิวรออนุมัติ / คำถามที่ AI ยังตอบไม่ได้`) + ปุ่มลัดเข้า Staff AI Ingest และแก้เวลาเปิด-ปิดอาคาร
  3. **ผู้มาติดต่อ/ท่องเที่ยว (`visitor`):** แสดงตัวกรองโซน + กระดานสถานะเปิด-ปิดสด Real-time (`open / closing_soon / closed`) + ปุ่มสแกนป้ายภาษาไทยแปลเป็น EN/ZH/TH
* **ระบบหลังบ้าน 1-Click Demo Mode (ไม่ต้องสร้างบัญชีล่วงหน้า):**
  * `/portal` (`src/app/portal/page.tsx`): ศูนย์รวมเข้า Staff Portal / Student Portal พร้อมป้ายแสดงสถานะฐานข้อมูล (`Cloud Firestore` vs `Memory Demo Mode`)
  * `/staff-portal` (`src/app/staff-portal/page.tsx`):
    * **AI Document Ingestion** (`/api/staff/ingest`): วางประกาศ/อัปโหลดรูป -> AI สกัดหัวข้อ หมวดหมู่ โซน คีย์เวิร์ด วันหมดอายุ (TTL) -> เผยแพร่ลงคลัง
    * **คิวรออนุมัติ & คลังข้อมูล:** อนุมัติ/ปฏิเสธข่าวจากนักศึกษา และปรับสถานะเอกสาร (`verified` / `expired`)
    * **สถิติ & ช่องว่างคำถาม:** ดูคำถามที่ AI ยังไม่มีข้อมูลและกดเติมข้อมูลแก้ช่องว่างได้
    * **เวลาเปิด-ปิดอาคาร:** แก้ไขเวลาทำการและประกาศชั่วคราว (ซิงก์กับหน้า `/map` และแชตทันที)
  * `/student-portal` (`src/app/student-portal/page.tsx`):
    * **Deadline & งาน:** บันทึกจาก `/snap` หรือเพิ่มเอง + ลิงก์ Google Calendar + ติ๊ก/ลบรายการ
    * **กิจกรรม 16/40 ชม.:** บันทึกกิจกรรมและคำนวณแถบความคืบหน้า
    * **ส่งข่าวชมรม:** ส่งข่าวเข้าคิวรอ Staff อนุมัติ (กันข่าวลือเข้า AI โดยตรง)

---

## 3. วิศวกรรม AI, ฐานข้อมูล และความปลอดภัย
* **Model Routing (`src/lib/gemini.ts`, `src/lib/gemini-runner.ts`):**
  * `chat` -> `gemini-3.5-flash-lite` (500 RPD ฟรี, **ไม่ส่ง `thinkingConfig`** เพื่อเลี่ยง `400 INVALID_ARGUMENT`) พร้อม fallback ไป `gemini-3.5-flash`
  * `vision` / `ingest` -> `gemini-3.5-flash` พร้อม fallback อัตโนมัติไป `gemini-3.5-flash-lite`
* **Performance & Guardrails:**
  * `src/lib/cache-ratelimit.ts`: 5-minute TTL response cache (แยก key ตาม `role`, `lang`, `scope`) + rate limiter 20 req/min/IP
  * `src/lib/rag.ts`: กรอง generic Thai stopwords (`มหาวิทยาลัย`, `แม่โจ้`, `เชียงใหม่` ฯลฯ) และตัดเอกสารที่ `expiresAt` หมดอายุหรือ `status !== "verified"`
  * `src/lib/firebase-admin.ts` & `src/lib/firestore-store.ts`: รองรับ Cloud Firestore (`asia-southeast3`) และสลับใช้ In-Memory Store อัตโนมัติเมื่อ Firestore API ยังไม่เปิด
  * `firestore.rules`: ปิดสิทธิ์ write ตรงจากฝั่ง client

---

## 4. สไลด์นำเสนอ Canva และไฟล์พร้อมอัปโหลด
* **Canva Design ID:** `DAHc9za5uPU` (ลิงก์แก้ไข: https://canva.link/g8g0jj52vhue6r2)
* **ไฟล์พร้อมส่ง (ไม่เกิน 18 MB):** `LocalOps_AI_Canva_Deck.pdf` (ขนาด **11,552,300 bytes / ~11.02 MB**, 8 หน้า 16:9)
  * แก้ไขปัญหาตัวอักษร `135.7pt` ซ้อนทับกันในหน้า 7 ลงเหลือ `22pt` และแก้คำสะกดภาษาไทยที่ Canva AI เจนเพี้ยนในหน้า 1, 2, 3, 5, 8 พร้อมตรวจภาพตัวอย่างแล้ว

---

## 5. ผลการทดสอบที่รันจริงในรอบนี้
* **Unit & API Route Tests (`npm test`):** **39/39 ผ่าน** (`10 files`)
* **TypeScript & Lint & Build (`npm run typecheck`, `npm run lint`, `npm run build`):** **0 errors**
* **AI & RAG Benchmark (`node scripts/eval-benchmark.mjs`):** **43/43 ผ่าน (100.0%)** ครอบคลุม Thai RAG, Cross-lingual EN/ZH, Scope Isolation, TTL, Time-Aware, Calendar URL, Cache และ Rate Limit
* **Live Mobile Browser QA (`localhost:3102` ที่ `390x844`):**
  * ตรวจสอบทั้ง 3 Workspaces ใหม่ (`workspace-student`, `workspace-staff`, `workspace-visitor`) และ `/map` โหมด `รอบมอ & เที่ยว`: แสดงผลครบ **0 console errors** และ **0 HTTP 4xx/5xx errors**
* **Git Version Control:**
  * Branch `main` คงแท็ก `v1.0` (`cd9baff`)
  * Branch `v2` (`2dd018e`) Push ขึ้น `origin/v2` เรียบร้อยแล้ว (`.env.local` และไฟล์ credential ไม่ถูก track)

---

## 6. ข้อจำกัดปัจจุบันและสิ่งที่ผู้ใช้ต้องทำต่อ
1. **Cloud Firestore API ยังไม่ได้เปิดใช้งานบนโปรเจกต์ `mju-buddy-4cd97`:** ปัจจุบันหลังบ้านรันบน Memory Demo Fallback (รีเซ็ตเมื่อเซิร์ฟเวอร์รีสตาร์ต) — ผู้ใช้ต้องเปิด API ที่ `https://console.developers.google.com/apis/api/firestore.googleapis.com/overview?project=mju-buddy-4cd97` และสร้าง Firestore Database โหมด Native (`asia-southeast3`)
2. **Vercel Preview Env Vars สำหรับ `v2`:** ต้องเพิ่ม `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` ใน Vercel Project Settings
3. **Demo Mode Security:** ปัจจุบันเปิดเข้าพอร์ทัล 1-Click เพื่อความสะดวกในการตรวจผลงาน หากใช้งานจริงต้องเพิ่ม Firebase Auth (`@mju.ac.th` / Partner RBAC)
4. **รายละเอียดเล็กน้อยใน UI/สไลด์:** บนหน้า `/map` เมื่อสลับเป็น `รอบมอ & เที่ยว` การ์ดรายละเอียดด้านล่างยังค้างสถานที่เดิมจนกว่าจะกดเลือกหมุดใหม่ และในหน้า 8 ของสไลด์ Canva สามารถเพิ่ม QR Code/ลิงก์เว็บทดลองใช้และชื่อทีมก่อนส่งได้ครับ
