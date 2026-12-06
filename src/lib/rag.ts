import knowledgeJson from "@/data/mju_knowledge.json";
import locationsJson from "@/data/mju_locations.json";
import type {
  BuildingLocation,
  KnowledgeEntry,
  LocationsData,
  UserRole,
} from "@/types";

const knowledgeBase = knowledgeJson as KnowledgeEntry[];
const locationsData = locationsJson as LocationsData;

/**
 * Maps Northern Thai (คำเมือง) and campus slang phrases to standard search terms
 * so Thai substring matching handles regional dialects seamlessly.
 */
const KAM_MUEANG_SYNONYMS: Record<string, string[]> = {
  ตางใด: ["ทางไป", "เส้นทาง", "แผนที่", "นำทาง", "รถราง"],
  ตางไหน: ["ทางไป", "เส้นทาง", "แผนที่", "นำทาง"],
  จะใด: ["อย่างไร", "ยังไง", "ขั้นตอน"],
  จังใด: ["อย่างไร", "ยังไง", "ขั้นตอน"],
  ตี้ไหน: ["ที่ไหน", "อาคาร", "ตึก"],
  อู้: ["พูด", "ติดต่อ", "คำเมือง"],
  คำเมือง: ["ภาษาเหนือ", "ผู้มาติดต่อ", "นำทาง"],
  กิ๋นข้าว: ["ศูนย์อาหาร", "โรงอาหาร", "เทิดกสิกร", "กาด"],
  กิ๋น: ["อาหาร", "โรงอาหาร", "เทิดกสิกร"],
  เฮียน: ["เรียน", "อาคารเรียน", "ลงทะเบียน"],
  ป้อแม่: ["ผู้ปกครอง", "ผู้มาติดต่อ"],
  แอ่ว: ["งานเกษตรแม่โจ้", "ผู้มาติดต่อ", "จุดจอดรถ"],
  ยะหยัง: ["ทำอะไร", "ขั้นตอน"],
  ตึกอำนวย: ["อาคารอำนวย ยศสุข", "สำนักทะเบียน"],
  ดรอป: ["เพิ่ม-ถอน", "ถอนรายวิชา", "มจ.16"],
  "มจ16": ["มจ.16", "เพิ่ม-ถอน", "สำนักทะเบียน"],
  หอใน: ["หอพัก", "กองพัฒนานักศึกษา"],
  ไม่สบาย: ["สถานพยาบาล", "ห้องพยาบาล", "หาหมอ", "อนามัย"],
  เจ็บป่วย: ["สถานพยาบาล", "ห้องพยาบาล", "อนามัย"],
  กู้เรียน: ["กยศ", "ทุนการศึกษา"],
  ชั่วโมง: ["ชั่วโมงกิจกรรม", "กิจกรรมนักศึกษา"],
};

export interface RetrievedContext {
  knowledge: KnowledgeEntry[];
  locations: BuildingLocation[];
  contextText: string;
  validDocMap: Map<string, KnowledgeEntry>;
  validLocMap: Map<string, BuildingLocation>;
}

/**
 * Normalizes user text and expands Northern Thai / campus slang terms.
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
  for (const [dialectPhrase, standardTerms] of Object.entries(
    KAM_MUEANG_SYNONYMS
  )) {
    if (normalized.includes(dialectPhrase.toLowerCase())) {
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
  const pattern = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(term)}(?:$|[^a-z0-9])`, "i");
  return pattern.test(haystack);
}

function scoreTermMatch(haystack: string, expandedQuery: string, tokens: string[]): number {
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
    if (token.length < 2) continue;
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

/**
 * Retrieves the top matching knowledge entries and building locations for a query and role.
 */
export function retrieveContext(
  query: string,
  role: UserRole,
  options?: { maxDocs?: number; maxLocations?: number }
): RetrievedContext {
  const maxDocs = options?.maxDocs ?? 5;
  const maxLocations = options?.maxLocations ?? 3;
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

  const scoredDocs = knowledgeBase
    .map((entry) => {
      let score = 0;

      for (const kw of entry.keywords) {
        score += scoreTermMatch(kw, expandedText, tokens);
      }

      score += scoreTermMatch(entry.title, expandedText, tokens);

      for (const token of tokens) {
        if (entry.content.toLowerCase().includes(token)) {
          score += 1;
        }
      }

      // Only apply role bonus when there is at least a semantic/keyword hit
      if (score > 0 && entry.roles.includes(role)) {
        score += 3;
      }

      return { entry, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxDocs)
    .map((item) => item.entry);

  const scoredLocations = locationsData.buildings
    .map((loc) => {
      let score = 0;
      score += scoreTermMatch(loc.name, expandedText, tokens);

      for (const alias of loc.aliases) {
        score += scoreTermMatch(alias, expandedText, tokens) * 1.5;
      }

      if (loc.description) {
        for (const token of tokens) {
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
      `[LOC: ${l.id}] อาคาร: ${l.name}\nเวลาทำการ: ${l.openHours} | โทร: ${l.phone} | พิกัด: ${l.lat}, ${l.lng}\nรายละเอียด: ${l.description ?? "-"}`
  );

  const combined = [...docLines, ...locLines];
  const contextText =
    combined.length > 0
      ? combined.join("\n\n")
      : "CONTEXT_EMPTY: ไม่พบข้อมูลที่ตรงกับคำถามในฐานข้อมูล MJU Buddy";

  return {
    knowledge: scoredDocs,
    locations: scoredLocations,
    contextText,
    validDocMap,
    validLocMap,
  };
}

export function getAllBuildings(): BuildingLocation[] {
  return locationsData.buildings;
}

export function getBuildingById(id: string): BuildingLocation | undefined {
  return locationsData.buildings.find((b) => b.id === id);
}

export function getTramRoute() {
  return locationsData.tramRoute;
}
