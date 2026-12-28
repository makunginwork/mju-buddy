import {
  getWorkspaceInitialDocs,
  getWorkspaceInitialLocations,
} from "@/lib/workspaces";
import type {
  BuildingLocation,
  KnowledgeEntry,
  ScopeZone,
  UserRole,
  WorkspaceId,
} from "@/types";

/**
 * Maps common Thai, English, and Chinese campus/tourism terms to canonical search terms.
 */
const CAMPUS_SYNONYMS: Record<string, string[]> = {
  ทางไหน: ["ทางไป", "เส้นทาง", "แผนที่", "นำทาง", "รถราง"],
  อยู่ที่ไหน: ["ที่ตั้ง", "อาคาร", "พิกัด", "แผนที่"],
  โรงอาหาร: ["ศูนย์อาหาร", "เทิดกสิกร", "อาหาร"],
  กินข้าว: ["ศูนย์อาหาร", "โรงอาหาร", "เทิดกสิกร"],
  ตึกอำนวย: ["อาคารอำนวย ยศสุข", "สำนักทะเบียน"],
  ห้องสมุด: ["สำนักหอสมุด", "หอสมุด"],
  คืนหนังสือ: ["สำนักหอสมุด", "book drop", "อาคารเรียนรวม 80 ปี"],
  ยืมหนังสือ: ["สำนักหอสมุด", "หอสมุด"],
  ดรอป: ["เพิ่ม-ถอน", "ถอนรายวิชา", "มจ.16"],
  เพิ่มถอน: ["เพิ่ม-ถอน", "มจ.16", "ถอนรายวิชา", "ลงทะเบียน"],
  เปลี่ยนกลุ่ม: ["เพิ่ม-ถอน", "มจ.16", "สำนักทะเบียน", "ลงทะเบียน"],
  ลงทะเบียนล่าช้า: ["ลงทะเบียน", "มจ.16", "สำนักทะเบียน", "อาคารอำนวย ยศสุข"],
  "เกรด w": ["มจ.16", "ถอนรายวิชา", "สำนักทะเบียน"],
  "ติด w": ["มจ.16", "ถอนรายวิชา", "สำนักทะเบียน"],
  "มจ16": ["มจ.16", "เพิ่ม-ถอน", "สำนักทะเบียน", "ลงทะเบียน"],
  "มจ.16": ["มจ.16", "เพิ่ม-ถอน", "สำนักทะเบียน", "ลงทะเบียน"],
  ขอใบเกรด: ["สำนักทะเบียน", "อาคารอำนวย ยศสุข", "ลงทะเบียน"],
  ใบเกรด: ["สำนักทะเบียน", "อาคารอำนวย ยศสุข", "ลงทะเบียน"],
  ทรานสคริปต์: ["สำนักทะเบียน", "อาคารอำนวย ยศสุข", "ลงทะเบียน"],
  ใบแสดงผลการศึกษา: ["สำนักทะเบียน", "อาคารอำนวย ยศสุข", "ลงทะเบียน"],
  ใบรายงานผลการศึกษา: ["สำนักทะเบียน", "อาคารอำนวย ยศสุข", "ลงทะเบียน"],
  ทำบัตรนักศึกษาหาย: ["สำนักทะเบียน", "กองพัฒนานักศึกษา", "อาคารอำนวย ยศสุข", "ลงทะเบียน"],
  บัตรนักศึกษาหาย: ["สำนักทะเบียน", "กองพัฒนานักศึกษา", "อาคารอำนวย ยศสุข", "ลงทะเบียน"],
  ทำบัตรนักศึกษา: ["สำนักทะเบียน", "กองพัฒนานักศึกษา", "อาคารอำนวย ยศสุข", "ลงทะเบียน"],
  บัตรนักศึกษา: ["สำนักทะเบียน", "กองพัฒนานักศึกษา", "อาคารอำนวย ยศสุข"],
  บัตรหาย: ["สำนักทะเบียน", "กองพัฒนานักศึกษา", "อาคารอำนวย ยศสุข"],
  ที่จอดรถมอเตอร์ไซค์: ["จุดจอดรถ", "จอดรถ", "อาคารเรียนรวม", "ศูนย์ประชุมนานาชาติ", "parking"],
  มอเตอร์ไซค์: ["จุดจอดรถ", "จอดรถ", "parking"],
  ที่จอดรถ: ["จุดจอดรถ", "จอดรถ", "ศูนย์ประชุมนานาชาติ", "parking"],
  ลานจอดรถ: ["จุดจอดรถ", "จอดรถ", "ศูนย์ประชุมนานาชาติ", "parking"],
  หอพักใน: ["หอพัก", "หอใน", "กองพัฒนานักศึกษา", "อาคารอำนวย ยศสุข", "dormitory"],
  หอใน: ["หอพัก", "กองพัฒนานักศึกษา", "อาคารอำนวย ยศสุข"],
  หอนอก: ["หอพักเอกชน", "รอบมอ", "dorm near campus"],
  ไม่สบาย: ["สถานพยาบาล", "ห้องพยาบาล", "หาหมอ", "อนามัย"],
  เจ็บป่วย: ["สถานพยาบาล", "ห้องพยาบาล", "อนามัย"],
  กู้เรียน: ["กยศ", "ทุนการศึกษา", "กองพัฒนานักศึกษา"],
  กู้กยศ: ["กยศ", "ทุนการศึกษา", "กองพัฒนานักศึกษา", "อาคารอำนวย ยศสุข"],
  "กู้ กยศ": ["กยศ", "ทุนการศึกษา", "กองพัฒนานักศึกษา", "อาคารอำนวย ยศสุข"],
  ชั่วโมง: ["ชั่วโมงกิจกรรม", "กิจกรรมนักศึกษา"],
  รับน้อง: ["กิจกรรมนักศึกษา", "ชั่วโมงกิจกรรม", "กองพัฒนานักศึกษา"],
  สระว่ายน้ำ: ["ศูนย์กีฬา", "สนามกีฬาอินทนิล"],
  ฟิตเนส: ["ศูนย์กีฬา", "สนามกีฬาอินทนิล", "ออกกำลังกาย"],
  รถรับส่ง: ["รถราง", "รถไฟฟ้า", "รถบริการไฟฟ้า", "สายสีแดง", "สายสีน้ำเงิน", "เทิดกสิกร"],
  รถกอล์ฟ: ["รถราง", "รถไฟฟ้า", "shuttle", "สายสีแดง", "สายสีน้ำเงิน"],
  ตารางรถราง: ["รถราง", "รถบริการไฟฟ้า", "สายสีแดง", "สายสีน้ำเงิน", "รอบสุดท้าย"],
  สายสีแดง: ["รถราง", "รถบริการไฟฟ้า", "อาคารวุฒากาศ", "อาคารเรียนรวม 80 ปี", "อาคารชูติวัตร"],
  สายสีน้ำเงิน: ["รถราง", "รถบริการไฟฟ้า", "กรีนแคนทีน", "คณะเทคโนโลยีการประมง", "อาคารชูติวัตร"],
  กรีนแคนทีน: ["โรงอาหาร กรีนแคนทีน", "สายสีน้ำเงิน", "รถราง", "ศูนย์อาหาร"],
  "green canteen": ["กรีนแคนทีน", "สายสีน้ำเงิน", "shuttle", "canteen"],
  "red line": ["สายสีแดง", "รถราง", "shuttle", "tram"],
  "blue line": ["สายสีน้ำเงิน", "รถราง", "shuttle", "tram"],
  红线: ["สายสีแดง", "校车", "รถราง", "shuttle"],
  蓝线: ["สายสีน้ำเงิน", "校车", "รถราง", "shuttle"],
  วุฒากาศ: ["อาคารวุฒากาศ", "จุดเปลี่ยนสาย", "สายสีแดง", "สายสีน้ำเงิน"],
  ชูติวัตร: ["อาคารชูติวัตร", "จุดเปลี่ยนสาย", "สายสีแดง", "สายสีน้ำเงิน"],
  สลิปเงินเดือน: ["erp", "กองคลัง", "เบิกจ่าย", "payroll"],
  transcript: ["สำนักทะเบียน", "อาคารอำนวย ยศสุข", "registration"],
  "student id": ["สำนักทะเบียน", "กองพัฒนานักศึกษา", "registrar", "student affairs"],
  "lost id": ["สำนักทะเบียน", "กองพัฒนานักศึกษา", "registrar", "student affairs"],
  motorcycle: ["จุดจอดรถ", "จอดรถ", "parking"],
  "on-campus dorm": ["หอพัก", "หอใน", "กองพัฒนานักศึกษา", "dormitory"],
  shuttle: ["รถราง", "tram", "campus bus"],
  tram: ["รถราง", "รถไฟฟ้า", "shuttle"],
  library: ["หอสมุด", "สำนักหอสมุด", "ห้องสมุด"],
  hospital: ["สถานพยาบาล", "ห้องพยาบาล", "clinic"],
  clinic: ["สถานพยาบาล", "ห้องพยาบาล"],
  canteen: ["ศูนย์อาหาร", "เทิดกสิกร", "โรงอาหาร"],
  scholarship: ["ทุนการศึกษา", "กยศ"],
  registration: ["ลงทะเบียน", "มจ.16", "เพิ่ม-ถอน"],
  "add drop": ["มจ.16", "เพิ่ม-ถอน", "ลงทะเบียน"],
  "doi suthep": ["ดอยสุเทพ", "วัดพระธาตุดอยสุเทพ", "temple"],
  "night market": ["ไนท์บาซาร์", "ถนนคนเดิน", "กาดหน้ามอ", "ตลาดกลางคืน"],
  "walking street": ["ถนนคนเดิน", "ท่าแพ"],
  "mon jam": ["ม่อนแจ่ม", "แม่ริม"],
  cafe: ["คาเฟ่", "ร้านกาแฟ", "co-working"],
  coffee: ["คาเฟ่", "ร้านกาแฟ", "co-working"],
  校车: ["รถราง", "shuttle", "รถรับส่ง"],
  摆渡车: ["รถราง", "shuttle"],
  图书馆: ["หอสมุด", "library"],
  校医院: ["สถานพยาบาล", "clinic"],
  医务室: ["สถานพยาบาล", "ห้องพยาบาล"],
  医院: ["สถานพยาบาล", "clinic"],
  食堂: ["ศูนย์อาหาร", "เทิดกสิกร", "canteen"],
  吃饭: ["ศูนย์อาหาร", "กาดหน้ามอ", "อาหาร"],
  宿舍: ["หอพัก", "หอพักเอกชน", "dormitory"],
  成绩单: ["สำนักทะเบียน", "อาคารอำนวย ยศสุข", "registration"],
  学生证: ["สำนักทะเบียน", "กองพัฒนานักศึกษา", "อาคารอำนวย ยศสุข"],
  摩托车: ["จุดจอดรถ", "จอดรถ", "parking"],
  奖学金: ["ทุนการศึกษา", "กยศ", "scholarship"],
  选课: ["ลงทะเบียน", "มจ.16"],
  退课: ["เพิ่ม-ถอน", "มจ.16", "ถอนรายวิชา"],
  素贴山: ["ดอยสุเทพ", "วัดพระธาตุดอยสุเทพ", "doi suthep"],
  双龙寺: ["วัดพระธาตุดอยสุเทพ", "ดอยสุเทพ"],
  蒙占山: ["ม่อนแจ่ม", "แม่ริม", "mon jam"],
  塔佩门: ["ประตูท่าแพ", "ถนนคนเดิน", "tha phae"],
  夜市: ["ไนท์บาซาร์", "ถนนคนเดิน", "กาดหน้ามอ", "night market"],
  咖啡: ["คาเฟ่", "ร้านกาแฟ", "cafe"],
  หนังสือเดินทาง: ["พาสปอร์ต", "กงสุล", "passport"],
  พาสปอร์ต: ["หนังสือเดินทาง", "กงสุล", "passport"],
  ใบขับขี่: ["กรมการขนส่ง", "ต่อใบขับขี่", "driving license"],
  บัตรประชาชน: ["ต่อบัตรประชาชน", "สำนักงานเขต", "id card"],
  ตม: ["ตรวจคนเข้าเมือง", "วีซ่า", "รายงานตัว 90 วัน", "immigration"],
  วีซ่า: ["ตรวจคนเข้าเมือง", "รายงานตัว 90 วัน", "visa", "immigration"],
  บัญชีม้า: ["1441", "มิจฉาชีพ", "แจ้งความ", "ฉุกเฉิน"],
  ประกันสังคม: ["1506", "ทำฟัน", "รักษาพยาบาล", "social security"],
  บัตรทอง: ["1330", "สปสช", "รักษาพยาบาล"],
  รถไฟฟ้า: ["bts", "mrt", "airport link", "เดินทาง"],
  passport: ["พาสปอร์ต", "หนังสือเดินทาง", "consular"],
  "driving license": ["ใบขับขี่", "กรมการขนส่ง", "dlt"],
  immigration: ["ตรวจคนเข้าเมือง", "วีซ่า", "รายงานตัว 90 วัน", "visa"],
  "90 day": ["รายงานตัว 90 วัน", "วีซ่า", "immigration"],
  "grand palace": ["วัดพระแก้ว", "พระบรมมหาราชวัง", "wat phra kaew"],
  护照: ["พาสปอร์ต", "หนังสือเดินทาง", "passport"],
  签证: ["วีซ่า", "ตรวจคนเข้าเมือง", "immigration"],
  驾照: ["ใบขับขี่", "กรมการขนส่ง", "driving license"],
  大皇宫: ["วัดพระแก้ว", "พระบรมมหาราชวัง", "grand palace"],
  玉佛寺: ["วัดพระแก้ว", "พระบรมมหาราชวัง"],
  恰图恰: ["จตุจักร", "chatuchak"],
  唐人街: ["เยาวราช", "yaowarat", "chinatown"],
  轻轨: ["รถไฟฟ้า", "bts", "skytrain"],
  地铁: ["รถไฟฟ้า", "mrt", "subway"],
};

export interface RetrievedContext {
  knowledge: KnowledgeEntry[];
  locations: BuildingLocation[];
  contextText: string;
  validDocMap: Map<string, KnowledgeEntry>;
  validLocMap: Map<string, BuildingLocation>;
}

const GENERIC_STOPWORDS = new Set([
  // Domain-wide generic terms
  "มหาวิทยาลัย",
  "แม่โจ้",
  "เชียงใหม่",
  "นักศึกษา",
  "บุคลากร",
  "อาจารย์",
  "ผู้มาติดต่อ",
  "บริการ",
  "ข้อมูล",
  "รายละเอียด",
  "ติดต่อ",
  "สอบถาม",
  "ระบบ",
  "อาคาร",
  "ตึก",
  "งาน",
  "ฝ่าย",
  "กอง",
  "ศูนย์",
  "คณะ",
  "เรื่อง",
  "สถานที่",
  "เวลา",
  "วัน",
  "ปี",
  "เดือน",
  "ทาง",
  "จุด",
  "เลข",
  "คน",
  "ผู้",
  "mju",
  "maejo",
  "university",
  "chiang",
  "mai",
  // Thai particles, pronouns, question words & generic verbs
  "ครับ",
  "ค่ะ",
  "คะ",
  "หน่อย",
  "ด้วย",
  "และ",
  "หรือ",
  "แต่",
  "กับ",
  "ต่อ",
  "เพื่อ",
  "สำหรับ",
  "จาก",
  "ถึง",
  "ใน",
  "บน",
  "ล่าง",
  "ข้าง",
  "หน้า",
  "หลัง",
  "ใกล้",
  "รอบ",
  "ของ",
  "ที่",
  "ซึ่ง",
  "นี้",
  "นั้น",
  "ทุก",
  "บาง",
  "กัน",
  "เลย",
  "มาก",
  "น้อย",
  "กว่า",
  "สุด",
  "ก็",
  "จึง",
  "แล้ว",
  "อยู่",
  "เป็น",
  "คือ",
  "มี",
  "ได้",
  "จะ",
  "ต้อง",
  "ควร",
  "อาจ",
  "กำลัง",
  "ยัง",
  "ไม่",
  "ใช่",
  "ไหม",
  "มั้ย",
  "อะไร",
  "อย่างไร",
  "ยังไง",
  "ทำไม",
  "เมื่อไร",
  "เมื่อไหร่",
  "ที่ไหน",
  "ตรงไหน",
  "ไหน",
  "เท่าไร",
  "เท่าไหร่",
  "กี่",
  "บ้าง",
  "ขอ",
  "ช่วย",
  "บอก",
  "ถาม",
  "อยาก",
  "ทราบ",
  "รู้",
  "ดู",
  "เช็ก",
  "ทำ",
  "ใช้",
  "เปิด",
  "ปิด",
  "ไป",
  "มา",
  "เข้า",
  "ออก",
  "ส่ง",
  "รับ",
  "ให้",
  "เอา",
  "ผ่าน",
  "สามารถ",
  "ใหม่",
  "เก่า",
  "แบบ",
  "ตาม",
  // Common English stopwords
  "the",
  "and",
  "for",
  "are",
  "but",
  "not",
  "you",
  "all",
  "can",
  "how",
  "what",
  "when",
  "where",
  "which",
  "who",
  "why",
  "with",
  "from",
  "this",
  "that",
  "have",
  "will",
  "your",
  "does",
  "into",
  "is",
  "in",
  "at",
  "to",
  "of",
  "on",
  "it",
  "or",
  // Common Chinese stopwords / generic campus terms
  "什么",
  "怎么",
  "怎样",
  "如何",
  "哪里",
  "在哪",
  "请问",
  "多少",
  "几点",
  "可以",
  "需要",
  "大学",
  "清迈",
  "梅州",
]);

let cachedThaiSegmenter: Intl.Segmenter | null | undefined;

function getThaiSegmenter(): Intl.Segmenter | null {
  if (cachedThaiSegmenter !== undefined) return cachedThaiSegmenter;
  try {
    if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
      cachedThaiSegmenter = new Intl.Segmenter("th", { granularity: "word" });
    } else {
      cachedThaiSegmenter = null;
    }
  } catch {
    cachedThaiSegmenter = null;
  }
  return cachedThaiSegmenter;
}

function effectiveTokenLength(token: string): number {
  // Strip Thai combining marks/vowels/tone marks so single-consonant syllables like "สุ" or "ที่"
  // do not masquerade as multi-character search tokens and trigger false substring matches.
  return token.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, "").length;
}

/**
 * Segments normalized text into word tokens using Node built-in Intl.Segmenter("th")
 * with a safe whitespace/delimiter fallback when Intl.Segmenter is unavailable.
 */
export function tokenizeText(text: string, useSegmenter = true): string[] {
  const chunks = text
    .split(/[\s/\\]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const segmenter = useSegmenter ? getThaiSegmenter() : null;
  const tokenSet = new Set<string>();

  for (const chunk of chunks) {
    if (isPureAsciiTerm(chunk)) {
      if (chunk.length >= 2 && !GENERIC_STOPWORDS.has(chunk)) {
        tokenSet.add(chunk);
      }
      if (/[-._]/.test(chunk)) {
        for (const sub of chunk.split(/[-._]+/)) {
          if (sub.length >= 2 && !GENERIC_STOPWORDS.has(sub)) {
            tokenSet.add(sub);
          }
        }
      }
      continue;
    }

    // Preserve short compound non-ASCII tokens with dots/hyphens (e.g. มจ.16, เพิ่ม-ถอน)
    if (chunk.length >= 2 && chunk.length <= 16 && /[.-]/.test(chunk)) {
      if (!GENERIC_STOPWORDS.has(chunk)) {
        tokenSet.add(chunk);
      }
    }

    if (segmenter) {
      try {
        for (const part of segmenter.segment(chunk)) {
          if (!part.isWordLike) continue;
          const word = part.segment.trim();
          if (
            word.length >= 2 &&
            effectiveTokenLength(word) >= 2 &&
            !GENERIC_STOPWORDS.has(word)
          ) {
            tokenSet.add(word);
          }
        }
        continue;
      } catch {
        // Fall through to safe fallback below
      }
    }

    // Safe fallback when Intl.Segmenter is unavailable
    for (const part of chunk.split(/[./\\\-_]+/)) {
      const word = part.trim();
      if (
        word.length >= 2 &&
        effectiveTokenLength(word) >= 2 &&
        !GENERIC_STOPWORDS.has(word)
      ) {
        tokenSet.add(word);
      }
    }
  }

  return Array.from(tokenSet);
}

/**
 * Normalizes user text and expands standard Thai/EN/ZH campus synonyms.
 */
export function normalizeAndExpandQuery(rawQuery: string): {
  normalized: string;
  expandedText: string;
  tokens: string[];
} {
  const normalized = rawQuery
    .toLowerCase()
    .replace(/[?!.,'"()[\]{}]/g, (ch) => (ch === "." ? "." : " "))
    .replace(/\s+/g, " ")
    .replace(/\.+$/g, "")
    .trim();

  const expansions = new Set<string>();
  for (const [phrase, standardTerms] of Object.entries(CAMPUS_SYNONYMS)) {
    if (normalized.includes(phrase.toLowerCase())) {
      for (const term of standardTerms) {
        expansions.add(term.toLowerCase());
      }
    }
  }

  const expandedText = [normalized, ...Array.from(expansions)]
    .filter(Boolean)
    .join(" ");

  const tokens = tokenizeText(expandedText);

  return { normalized, expandedText, tokens };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isPureAsciiTerm(value: string): boolean {
  return /^[a-z0-9.\-_ ]+$/i.test(value);
}

function containsWholeAsciiTerm(haystack: string, term: string): boolean {
  const pattern = new RegExp(
    `(?:^|[^a-z0-9])${escapeRegExp(term)}(?:$|[^a-z0-9])`,
    "i"
  );
  return pattern.test(haystack);
}

function scoreTermMatch(
  haystack: string,
  expandedQuery: string,
  tokens: string[]
): number {
  const lower = haystack.toLowerCase().trim();
  if (!lower) return 0;

  let score = 0;
  if (isPureAsciiTerm(lower)) {
    if (containsWholeAsciiTerm(expandedQuery, lower)) {
      score += 6;
    }
  } else if (expandedQuery.includes(lower)) {
    score += 6;
  }

  for (const token of tokens) {
    if (token.length < 2 || GENERIC_STOPWORDS.has(token)) continue;
    if (isPureAsciiTerm(token)) {
      if (containsWholeAsciiTerm(lower, token)) {
        score += 2;
      }
    } else if (lower.includes(token)) {
      score += 2;
    }
  }
  return score;
}

function isDocEligible(doc: KnowledgeEntry, now: Date): boolean {
  if ((doc.status ?? "verified") !== "verified") return false;
  if (!doc.expiresAt) return true;
  const expiryTime = Date.parse(
    /^\d{4}-\d{2}-\d{2}$/.test(doc.expiresAt)
      ? `${doc.expiresAt}T23:59:59+07:00`
      : doc.expiresAt
  );
  if (Number.isNaN(expiryTime)) return true;
  return expiryTime >= now.getTime();
}

function scoreBodyTokens(body: string | undefined, tokens: string[]): number {
  if (!body) return 0;
  const lower = body.toLowerCase();
  let score = 0;
  for (const token of tokens) {
    if (token.length < 2 || GENERIC_STOPWORDS.has(token)) continue;
    if (isPureAsciiTerm(token)) {
      if (containsWholeAsciiTerm(lower, token)) {
        score += 1;
      }
    } else if (lower.includes(token)) {
      score += 1;
    }
  }
  return score;
}

/**
 * Retrieves the top matching verified, non-expired knowledge entries and building locations.
 */
export function retrieveContext(
  query: string,
  role: UserRole,
  options?: {
    maxDocs?: number;
    maxLocations?: number;
    extraDocs?: KnowledgeEntry[];
    docsOverride?: KnowledgeEntry[];
    buildingsOverride?: BuildingLocation[];
    scope?: ScopeZone;
    workspaceId?: WorkspaceId;
    now?: Date;
  }
): RetrievedContext {
  const maxDocs = options?.maxDocs ?? 5;
  const maxLocations = options?.maxLocations ?? 3;
  const scope = options?.scope ?? "all";
  const workspaceId: WorkspaceId = options?.workspaceId ?? "mju_campus";
  const now = options?.now ?? new Date();
  const { normalized, expandedText, tokens } = normalizeAndExpandQuery(query);

  if (!normalized) {
    return {
      knowledge: [],
      locations: [],
      contextText: "CONTEXT_EMPTY: ไม่พบคำค้นหา",
      validDocMap: new Map(),
      validLocMap: new Map(),
    };
  }

  const defaultDocs = getWorkspaceInitialDocs(workspaceId);
  const candidateDocs = options?.docsOverride
    ? options.docsOverride
    : [...defaultDocs, ...(options?.extraDocs ?? [])];

  const eligibleDocs = candidateDocs.filter((d) => {
    if (!isDocEligible(d, now)) return false;
    if (scope !== "all" && (d.zone ?? "campus") !== scope) return false;
    return true;
  });

  const scoredDocs = eligibleDocs
    .map((entry) => {
      let score = 0;

      for (const kw of entry.keywords) {
        score += scoreTermMatch(kw, expandedText, tokens);
      }

      score += scoreTermMatch(entry.title, expandedText, tokens);
      score += scoreBodyTokens(entry.content, tokens);

      // Require >= 2 score before applying role bonus so a single incidental token hit in content cannot leak unrelated docs.
      if (score < 2) {
        return { entry, score: 0 };
      }

      if (entry.roles.includes(role)) {
        score += 3;
      }

      return { entry, score };
    })
    .filter((item) => item.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxDocs)
    .map((item) => item.entry);

  const allBuildings =
    options?.buildingsOverride ??
    getWorkspaceInitialLocations(workspaceId).buildings;
  const buildings =
    scope === "all"
      ? allBuildings
      : allBuildings.filter((b) => (b.zone ?? "campus") === scope);

  const scoredLocations = buildings
    .map((loc) => {
      let score = 0;
      score += scoreTermMatch(loc.name, expandedText, tokens);
      if (loc.nameEn) score += scoreTermMatch(loc.nameEn, expandedText, tokens);
      if (loc.nameZh) score += scoreTermMatch(loc.nameZh, expandedText, tokens);

      for (const alias of loc.aliases) {
        score += scoreTermMatch(alias, expandedText, tokens) * 1.5;
      }

      score += scoreBodyTokens(loc.description, tokens);

      return { loc, score };
    })
    .filter((item) => item.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxLocations)
    .map((item) => item.loc);

  const validDocMap = new Map<string, KnowledgeEntry>(
    scoredDocs.map((d) => [d.id, d])
  );
  const validLocMap = new Map<string, BuildingLocation>(
    scoredLocations.map((l) => [l.id, l])
  );

  const docLines = scoredDocs.map(
    (d) =>
      `[DOC: ${d.id}] หัวข้อ: ${d.title}\nแหล่งอ้างอิง: ${d.source} (${d.sourceUrl})\nรายละเอียด: ${d.content}`
  );

  const locLines = scoredLocations.map(
    (l) =>
      `[LOC: ${l.id}] อาคาร: ${l.name}\nเวลาทำการ: ${l.openHours} | โทร: ${l.phone} | พิกัด: ${l.lat}, ${l.lng}\nรายละเอียด: ${l.description ?? "-"}${l.temporaryNotice ? ` | ประกาศเพิ่มเติม: ${l.temporaryNotice}` : ""}`
  );

  const combined = [...docLines, ...locLines];
  const contextText =
    combined.length > 0
      ? combined.join("\n\n")
      : "CONTEXT_EMPTY: ไม่พบข้อมูลที่ตรงกับคำถามในฐานข้อมูล LocalOps AI";

  return {
    knowledge: scoredDocs,
    locations: scoredLocations,
    contextText,
    validDocMap,
    validLocMap,
  };
}

export function getAllBuildings(
  scope: ScopeZone = "all",
  workspaceId: WorkspaceId = "mju_campus"
): BuildingLocation[] {
  const buildings = getWorkspaceInitialLocations(workspaceId).buildings;
  if (scope === "all") return buildings;
  return buildings.filter((b) => (b.zone ?? "campus") === scope);
}

export function getBuildingById(
  id: string,
  workspaceId?: WorkspaceId
): BuildingLocation | undefined {
  if (workspaceId) {
    return getWorkspaceInitialLocations(workspaceId).buildings.find(
      (b) => b.id === id
    );
  }
  for (const wsId of ["thailand_public", "chiangmai_city", "mju_campus"] as const) {
    const found = getWorkspaceInitialLocations(wsId).buildings.find(
      (b) => b.id === id
    );
    if (found) return found;
  }
  return undefined;
}

export function getTramRoute(workspaceId: WorkspaceId = "mju_campus") {
  return getWorkspaceInitialLocations(workspaceId).tramRoute;
}
