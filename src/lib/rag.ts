import knowledgeJson from "@/data/mju_knowledge.json";
import locationsJson from "@/data/mju_locations.json";
import type {
  BuildingLocation,
  KnowledgeEntry,
  LocationsData,
  ScopeZone,
  UserRole,
} from "@/types";

const baseKnowledgeBase = knowledgeJson as KnowledgeEntry[];
const baseLocationsData = locationsJson as LocationsData;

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
  ดรอป: ["เพิ่ม-ถอน", "ถอนรายวิชา", "มจ.16"],
  "มจ16": ["มจ.16", "เพิ่ม-ถอน", "สำนักทะเบียน"],
  หอใน: ["หอพัก", "กองพัฒนานักศึกษา"],
  ไม่สบาย: ["สถานพยาบาล", "ห้องพยาบาล", "หาหมอ", "อนามัย"],
  เจ็บป่วย: ["สถานพยาบาล", "ห้องพยาบาล", "อนามัย"],
  กู้เรียน: ["กยศ", "ทุนการศึกษา"],
  ชั่วโมง: ["ชั่วโมงกิจกรรม", "กิจกรรมนักศึกษา"],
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
  奖学金: ["ทุนการศึกษา", "กยศ", "scholarship"],
  选课: ["ลงทะเบียน", "มจ.16"],
  退课: ["เพิ่ม-ถอน", "มจ.16", "ถอนรายวิชา"],
  素贴山: ["ดอยสุเทพ", "วัดพระธาตุดอยสุเทพ", "doi suthep"],
  双龙寺: ["วัดพระธาตุดอยสุเทพ", "ดอยสุเทพ"],
  蒙占山: ["ม่อนแจ่ม", "แม่ริม", "mon jam"],
  塔佩门: ["ประตูท่าแพ", "ถนนคนเดิน", "tha phae"],
  夜市: ["ไนท์บาซาร์", "ถนนคนเดิน", "กาดหน้ามอ", "night market"],
  咖啡: ["คาเฟ่", "ร้านกาแฟ", "cafe"],
};

export interface RetrievedContext {
  knowledge: KnowledgeEntry[];
  locations: BuildingLocation[];
  contextText: string;
  validDocMap: Map<string, KnowledgeEntry>;
  validLocMap: Map<string, BuildingLocation>;
}

/**
 * Normalizes user text and expands standard Thai campus abbreviations.
 */
export function normalizeAndExpandQuery(rawQuery: string): {
  normalized: string;
  expandedText: string;
  tokens: string[];
} {
  const normalized = rawQuery
    .toLowerCase()
    .replace(/[?!.,'"()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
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

  const tokens = expandedText
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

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

const GENERIC_STOPWORDS = new Set([
  "มหาวิทยาลัย",
  "แม่โจ้",
  "เชียงใหม่",
  "นักศึกษา",
  "บุคลากร",
  "บริการ",
  "ข้อมูล",
  "ติดต่อ",
  "ระบบ",
  "อาคาร",
  "mju",
  "maejo",
  "university",
  "chiang",
  "mai",
]);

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
    now?: Date;
  }
): RetrievedContext {
  const maxDocs = options?.maxDocs ?? 5;
  const maxLocations = options?.maxLocations ?? 3;
  const scope = options?.scope ?? "all";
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

  const candidateDocs = options?.docsOverride
    ? options.docsOverride
    : [...baseKnowledgeBase, ...(options?.extraDocs ?? [])];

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

      for (const token of tokens) {
        if (GENERIC_STOPWORDS.has(token)) continue;
        if (entry.content.toLowerCase().includes(token)) {
          score += 1;
        }
      }

      if (score > 0 && entry.roles.includes(role)) {
        score += 3;
      }

      return { entry, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxDocs)
    .map((item) => item.entry);

  const allBuildings = options?.buildingsOverride ?? baseLocationsData.buildings;
  const buildings =
    scope === "all"
      ? allBuildings
      : allBuildings.filter((b) => (b.zone ?? "campus") === scope);

  const scoredLocations = buildings
    .map((loc) => {
      let score = 0;
      score += scoreTermMatch(loc.name, expandedText, tokens);

      for (const alias of loc.aliases) {
        score += scoreTermMatch(alias, expandedText, tokens) * 1.5;
      }

      if (loc.description) {
        for (const token of tokens) {
          if (GENERIC_STOPWORDS.has(token)) continue;
          if (loc.description.toLowerCase().includes(token)) {
            score += 1;
          }
        }
      }

      return { loc, score };
    })
    .filter((item) => item.score > 0)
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

export function getAllBuildings(scope: ScopeZone = "all"): BuildingLocation[] {
  if (scope === "all") return baseLocationsData.buildings;
  return baseLocationsData.buildings.filter((b) => (b.zone ?? "campus") === scope);
}

export function getBuildingById(id: string): BuildingLocation | undefined {
  return baseLocationsData.buildings.find((b) => b.id === id);
}

export function getTramRoute() {
  return baseLocationsData.tramRoute;
}
