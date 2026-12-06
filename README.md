# MJU Buddy — Multimodal Inclusive Smart Campus Assistant

ผู้ช่วย AI อัจฉริยะประจำ **มหาวิทยาลัยแม่โจ้ (Maejo University)** สำหรับทุกคนในรั้วแม่โจ้ (นักศึกษา, บุคลากร/อาจารย์, ผู้มาติดต่อ/เกษตรกร/ผู้ปกครอง) พัฒนาสำหรับรายการ **AI for Future Workforce Competition (Track 1: Education, Campus Life & Productivity)**

## ฟีเจอร์หลัก (Core Features)

1. **3-Role Personalization:** สลับโหมดบทบาท (`student` / `staff` / `visitor`) เพื่อปรับปุ่มลัดและโทนคำตอบ AI อัตโนมัติ
2. **Smart RAG Chat + Voice (คำเมือง):** แชตถาม-ตอบอ้างอิงเอกสารและข้อมูลหน่วยงานจริงของ ม.แม่โจ้ (Strict RAG) พร้อมรองรับคำเมือง (เช่น `ตางใด`, `กิ๋นข้าว`, `ตึกอำนวย`) และ Web Speech API (STT/TTS)
3. **Snap & Ask (Multimodal Vision):** ถ่ายภาพหรืออัปโหลดป้ายประกาศ/แบบฟอร์มคำร้อง (เช่น มจ.16) เพื่อสรุป 3 ข้อสำคัญ + ปุ่มนำทาง Google Maps โดยประมวลผลใน RAM แบบ Zero Retention (PDPA)
4. **Campus Map & True IoT Tram Simulation:** แผนที่ ม.แม่โจ้ (Leaflet + OpenStreetMap) พร้อมจำลองเส้นทางรถรางไฟฟ้าสวัสดิการแบบ Live NB-IoT GPS Concept และ Deep Link นำทาง Google Maps

## Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + `lucide-react`
- **AI SDK:** `@google/genai` (`gemini-3.5-flash` พร้อมระบบสำรองอัตโนมัติ `gemini-3.5-flash-lite`)
- **Map:** `leaflet` + `react-leaflet` v5 (OpenStreetMap)
- **Testing:** Vitest

## การติดตั้งและรันบนเครื่อง (Local Setup)

```bash
# 1. ติดตั้ง Dependencies
npm install

# 2. สร้างไฟล์ Environment
cp .env.example .env.local
# ใส่ GEMINI_API_KEY ของคุณใน .env.local (ห้าม Commit ขึ้น Git)

# 3. รัน Development Server
npm run dev
```

## เอกสารโครงการ (Docs)

- [CONTEXT.md](./CONTEXT.md) — สเปกสถาปัตยกรรมและ API Contract (Single Source of Truth)
- [ROADMAP.md](./ROADMAP.md) — แผนพัฒนาสู่ V2 (ปรับภาษากลาง, ระบบหลังบ้านบุคลากร/นักศึกษา, Business Model และข้อวิพากษ์กรรมการ)

## คำสั่งตรวจสอบและทดสอบ

```bash
npm run test       # รัน Unit Tests ด้วย Vitest
npm run typecheck  # ตรวจสอบ TypeScript
npm run lint       # ตรวจสอบ ESLint
npm run build      # ทดสอบ Build Production
```
