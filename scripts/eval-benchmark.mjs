import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";

const ROOT = process.cwd();
const require = createRequire(import.meta.url);
const moduleCache = new Map();

/**
 * Lightweight CJS loader for executing TypeScript modules under src/ with @/* path resolution.
 */
function loadTsModule(requestPath) {
  let resolved = requestPath;
  if (requestPath.startsWith("@/")) {
    resolved = path.join(ROOT, "src", requestPath.slice(2));
  }

  const candidates = [
    resolved,
    `${resolved}.ts`,
    `${resolved}.tsx`,
    `${resolved}.json`,
    path.join(resolved, "index.ts"),
  ];

  const filePath = candidates.find((c) => fs.existsSync(c) && fs.statSync(c).isFile());
  if (!filePath) {
    throw new Error(`Cannot resolve module: ${requestPath}`);
  }

  if (moduleCache.has(filePath)) {
    return moduleCache.get(filePath).exports;
  }

  if (filePath.endsWith(".json")) {
    const jsonVal = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const mod = { exports: jsonVal };
    moduleCache.set(filePath, mod);
    return jsonVal;
  }

  const source = fs.readFileSync(filePath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
      resolveJsonModule: true,
    },
    fileName: filePath,
  });

  const mod = { exports: {} };
  moduleCache.set(filePath, mod);

  const localRequire = (spec) => {
    if (spec === "server-only") return {};
    if (spec.startsWith("@/")) return loadTsModule(spec);
    if (spec.startsWith("./") || spec.startsWith("../")) {
      return loadTsModule(path.resolve(path.dirname(filePath), spec));
    }
    return require(spec);
  };

  const fn = new Function("exports", "require", "module", "__filename", "__dirname", outputText);
  fn(mod.exports, localRequire, mod, filePath, path.dirname(filePath));
  return mod.exports;
}

const { retrieveContext } = loadTsModule("@/lib/rag");
const {
  getBuildingOpenStatus,
  getLocalizedLocationName,
  getLocalizedOpenHours,
  getLocationStatus,
} = loadTsModule("@/lib/time-aware");
const { formatActivityCategory } = loadTsModule("@/lib/i18n");
const { buildGoogleCalendarUrl, buildIcsContent } = loadTsModule("@/lib/calendar");
const {
  buildChatSystemPrompt,
  buildSnapSystemPrompt,
  FALLBACK_NO_DATA_MESSAGE,
  getFallbackNoDataMessage,
} = loadTsModule("@/lib/prompts");
const { TtlResponseCache, SlidingWindowRateLimiter } = loadTsModule(
  "@/lib/cache-ratelimit"
);
const { getNextTramDeparture, findTramLinesForDestination } = loadTsModule(
  "@/lib/tram"
);

const knowledgeData = loadTsModule("@/data/mju_knowledge.json");
const locationsData = loadTsModule("@/data/mju_locations.json");

const FIXED_NOW = new Date("2026-12-14T10:15:00+07:00"); // Regular working Monday in BKK

const tests = [];
function bench(category, name, fn) {
  tests.push({ category, name, fn });
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

// 1. Standard Thai RAG cases against actual mju_knowledge.json (doc-001..011) & mju_locations.json (loc-001..012)
const ragCases = [
  ["ยื่นคำร้อง มจ.16 ถอนรายวิชาทำยังไง", "student", ["loc-001", "doc-001"]],
  ["รถรางไฟฟ้าวิ่งกี่โมงบ้าง", "student", ["doc-004"]],
  ["อยากกู้ กยศ. ต้องติดต่อที่ไหน", "student", ["loc-001", "doc-003"]],
  ["ป่วยไม่สบาย หาหมอในมอได้ที่ไหน", "student", ["loc-005", "doc-006"]],
  ["ห้องสมุดเปิดถึงกี่โมง", "student", ["loc-002", "doc-005"]],
  ["หิวข้าว โรงอาหารเทิดกสิกรอยู่ไหน", "visitor", ["loc-003", "doc-011"]],
  ["กิจกรรมนักศึกษาต้องเก็บกี่ชั่วโมงถึงจะจบ", "student", ["doc-002"]],
  ["หอพักนักศึกษาในมอติดต่อยังไง", "student", ["doc-011"]],
  ["จองห้องประชุมออนไลน์และส่งสารบรรณ", "staff", ["doc-007", "loc-012"]],
  ["พิมพ์สลิปเงินเดือนและเบิกจ่ายกองคลัง MJU ERP", "staff", ["doc-008", "loc-012"]],
  ["ขอเบอร์โทรคณะวิทยาศาสตร์และ Call Center", "visitor", ["doc-009", "loc-007"]],
  ["ตึกเรียนรวม 80 ปี อยู่ตรงไหน", "student", ["loc-004"]],
  ["ผู้ปกครองมางานเกษตรแม่โจ้ จอดรถได้ที่ไหน", "visitor", ["doc-010", "loc-011"]],
  ["ศูนย์กีฬาและสระว่ายน้ำเปิดบริการเวลาใด", "visitor", ["loc-006"]],
  ["ติดต่อสำนักทะเบียนเรื่องลงทะเบียนเรียน", "student", ["loc-001", "doc-001"]],
  ["สนามกีฬาอินทนิล", "visitor", ["loc-006"]],
  ["อยากสอบถามเรื่องขอใบเกรดทรานสคริปต์ติดต่อที่ไหน", "student", ["loc-001", "doc-001"]],
  ["ทำบัตรนักศึกษาหายต้องไปติดต่อที่ไหนครับ", "student", ["loc-001", "doc-001"]],
  ["ที่จอดรถมอเตอร์ไซค์อยู่ตรงไหนได้บ้าง", "visitor", ["doc-010", "loc-011"]],
  ["หอพักในมหาวิทยาลัยแม่โจ้ติดต่อยังไง", "student", ["doc-011", "loc-001"]],
];

for (const [query, role, expectedIds] of ragCases) {
  bench("RAG-Thai", `${role}: ${query}`, () => {
    const res = retrieveContext(query, role, { now: FIXED_NOW });
    const ids = new Set([
      ...res.knowledge.map((d) => d.id),
      ...res.locations.map((l) => l.id),
    ]);
    const matched = expectedIds.some((id) => ids.has(id));
    assert(
      matched,
      `Expected one of [${expectedIds.join(", ")}], got [${[...ids].join(", ")}]`
    );
  });
}

// 2. Out-of-scope / Knowledge-Gap strict RAG cases (3 cases)
bench("RAG-Guardrail", "Out-of-scope query yields empty context", () => {
  const res = retrieveContext("ช่วยเขียนโปรแกรม Python บอกเลขหวยงวดนี้หน่อย", "student", {
    now: FIXED_NOW,
  });
  assert(
    res.contextText.startsWith("CONTEXT_EMPTY"),
    `Expected CONTEXT_EMPTY, got: ${res.contextText.slice(0, 60)}`
  );
});

bench("RAG-Guardrail", "Unseeded campus topic (email reset) accurately flags empty context", () => {
  const res = retrieveContext("ขอรีเซ็ตรหัสผ่านอีเมลนักศึกษามหาวิทยาลัย", "staff", {
    now: FIXED_NOW,
  });
  assert(
    res.contextText.startsWith("CONTEXT_EMPTY"),
    `Expected CONTEXT_EMPTY, got: ${res.contextText.slice(0, 80)}`
  );
});

bench("RAG-Guardrail", "Empty whitespace query returns CONTEXT_EMPTY", () => {
  const res = retrieveContext("   ??!! ", "visitor", { now: FIXED_NOW });
  assert(res.contextText.startsWith("CONTEXT_EMPTY"), "Expected CONTEXT_EMPTY");
});

// 3. TTL & Governance lifecycle cases (4 cases)
bench("Governance-TTL", "Expired expiresAt document is excluded", () => {
  const res = retrieveContext("ประกาศหมดอายุทดสอบทุน", "student", {
    now: FIXED_NOW,
    extraDocs: [
      {
        id: "doc-exp",
        category: "scholarship",
        roles: ["student"],
        title: "ประกาศหมดอายุทดสอบทุน",
        content: "ทุนหมดอายุแล้ว",
        source: "Test",
        sourceUrl: "https://erp.mju.ac.th",
        keywords: ["ประกาศหมดอายุทดสอบทุน"],
        status: "verified",
        expiresAt: "2026-11-30",
      },
    ],
  });
  assert(
    !res.knowledge.some((d) => d.id === "doc-exp"),
    "Expired doc must be filtered out"
  );
});

bench("Governance-TTL", "Future expiresAt document stays active", () => {
  const res = retrieveContext("ประกาศทุนใหม่ล่าสุดปี70", "student", {
    now: FIXED_NOW,
    extraDocs: [
      {
        id: "doc-future",
        category: "scholarship",
        roles: ["student"],
        title: "ประกาศทุนใหม่ล่าสุดปี70",
        content: "เปิดรับสมัครถึงปีหน้า",
        source: "Test",
        sourceUrl: "https://erp.mju.ac.th",
        keywords: ["ประกาศทุนใหม่ล่าสุดปี70"],
        status: "verified",
        expiresAt: "2027-02-01",
      },
    ],
  });
  assert(
    res.knowledge.some((d) => d.id === "doc-future"),
    "Future doc must be included"
  );
});

bench("Governance-Moderation", "Pending student submission is blocked from RAG", () => {
  const res = retrieveContext("ข่าวลือชมรมยังไม่ตรวจ", "student", {
    now: FIXED_NOW,
    extraDocs: [
      {
        id: "doc-pending",
        category: "activity",
        roles: ["student"],
        title: "ข่าวลือชมรมยังไม่ตรวจ",
        content: "รออนุมัติ",
        source: "Student Club",
        sourceUrl: "https://www.mju.ac.th",
        keywords: ["ข่าวลือชมรมยังไม่ตรวจ"],
        status: "pending",
      },
    ],
  });
  assert(
    !res.knowledge.some((d) => d.id === "doc-pending"),
    "Pending doc must never leak into RAG"
  );
});

bench("Governance-Status", "Manually expired doc is excluded from RAG", () => {
  const res = retrieveContext("เอกสารปิดใช้งานชั่วคราว", "staff", {
    now: FIXED_NOW,
    extraDocs: [
      {
        id: "doc-manual-exp",
        category: "staff",
        roles: ["staff"],
        title: "เอกสารปิดใช้งานชั่วคราว",
        content: "ถูกปรับเป็นหมดอายุ",
        source: "HR",
        sourceUrl: "https://www.mju.ac.th",
        keywords: ["เอกสารปิดใช้งานชั่วคราว"],
        status: "expired",
      },
    ],
  });
  assert(
    !res.knowledge.some((d) => d.id === "doc-manual-exp"),
    "Expired-status doc must be filtered out"
  );
});

// 4. Time-Aware Engine cases (5 cases)
bench("Time-Aware", "Weekday morning office status = open", () => {
  const s = getBuildingOpenStatus(
    "08:30 - 16:30 น. (จันทร์-ศุกร์)",
    new Date("2026-12-14T10:15:00+07:00")
  );
  assert(s.status === "open", `Expected open, got ${s.status}`);
});

bench("Time-Aware", "Closing soon within 30 mins = closing_soon", () => {
  const s = getBuildingOpenStatus(
    "08:30 - 16:30 น. (จันทร์-ศุกร์)",
    new Date("2026-12-14T16:15:00+07:00")
  );
  assert(
    s.status === "closing_soon" && s.minutesUntilClose === 15,
    `Expected closing_soon(15), got ${JSON.stringify(s)}`
  );
});

bench("Time-Aware", "After hours weekday = closed", () => {
  const s = getBuildingOpenStatus(
    "08:30 - 16:30 น. (จันทร์-ศุกร์)",
    new Date("2026-12-14T18:30:00+07:00")
  );
  assert(s.status === "closed", `Expected closed, got ${s.status}`);
});

bench("Time-Aware", "Library weekend window (ส-อา) open on Saturday afternoon", () => {
  const s = getBuildingOpenStatus(
    "จ-ศ 08:30 - 19:00 น. | ส-อา 10:00 - 18:00 น.",
    new Date("2026-12-05T14:00:00+07:00")
  );
  assert(s.status === "open", `Expected open, got ${s.status}`);
});

bench("Time-Aware", "Dotted Thai schedule จ.-ศ. closed on Sunday & temporary closed string", () => {
  const sun = getBuildingOpenStatus("จ.-ศ. 08:30-16:30", new Date("2026-12-06T11:00:00+07:00"));
  const temp = getBuildingOpenStatus("ปิดชั่วคราว", new Date("2026-12-14T10:00:00+07:00"));
  assert(sun.status === "closed" && temp.status === "closed", "Expected closed for both");
});

bench("Time-Aware-i18n", "getLocationStatus & location catalog have complete TH/EN/ZH labels with zero Thai leaks", () => {
  assert(locationsData.buildings.length === 23, `Expected 23 locations, got ${locationsData.buildings.length}`);
  for (const b of locationsData.buildings) {
    assert(b.nameEn && b.nameZh && b.openHoursEn && b.openHoursZh, `Missing i18n fields on ${b.id}`);
    assert(!/[\u0E00-\u0E7F]/.test(getLocalizedLocationName(b, "en")), `Thai leak in EN name for ${b.id}`);
    assert(!/[\u0E00-\u0E7F]/.test(getLocalizedLocationName(b, "zh")), `Thai leak in ZH name for ${b.id}`);
    assert(!/[\u0E00-\u0E7F]/.test(getLocalizedOpenHours(b, "en")), `Thai leak in EN hours for ${b.id}`);
    assert(!/[\u0E00-\u0E7F]/.test(getLocalizedOpenHours(b, "zh")), `Thai leak in ZH hours for ${b.id}`);
  }
  const loc = locationsData.buildings[0];
  assert(getLocationStatus(loc, FIXED_NOW, "en").statusLabel === "Open Now", "EN open label");
  assert(getLocationStatus(loc, FIXED_NOW, "zh").statusLabel === "营业中", "ZH open label");
  assert(!/[\u0E00-\u0E7F]/.test(formatActivityCategory("ด้านพัฒนาบุคลิกภาพ", "en")), "EN seeded activity category");
  assert(!/[\u0E00-\u0E7F]/.test(formatActivityCategory("ด้านพัฒนาบุคลิกภาพ", "zh")), "ZH seeded activity category");
  assert(!/[\u0E00-\u0E7F]/.test(formatActivityCategory("ด้านวิชาการและทักษะอาชีพ", "en")), "EN seeded academic activity");
  assert(!/[\u0E00-\u0E7F]/.test(formatActivityCategory("ด้านวิชาการและทักษะอาชีพ", "zh")), "ZH seeded academic activity");
});

// 5. Standard Thai Purity & Action Utilities (5 cases)
bench("Standard-Thai", "Prompts and fallback use Standard Thai without Kam Mueang", () => {
  const chatPrompt = buildChatSystemPrompt("student", "TEST_CTX", "10:15", "th", "all");
  const snapPrompt = buildSnapSystemPrompt("student", "th");
  const combined = `${chatPrompt}\n${snapPrompt}\n${FALLBACK_NO_DATA_MESSAGE}\n${JSON.stringify(knowledgeData)}\n${JSON.stringify(locationsData)}`;
  for (const banned of ["คำเมือง", "กำเมือง", "ตางใด", "กิ๋นข้าว", "แม่โจ้เฮา"]) {
    assert(!combined.includes(banned), `Found forbidden dialect phrase: ${banned}`);
  }
  assert(chatPrompt.includes("ภาษาไทยกลาง"), "Expected ภาษาไทยกลาง directive in chat prompt");
});

// 6. Cross-Lingual (EN / ZH) & External Tourism Scale cases (8 cases)
const multiLingualCases = [
  ["en", "campus", "visitor", "Where is the campus shuttle tram stop?", ["doc-004", "loc-003"]],
  ["en", "campus", "student", "When does Smart Library open?", ["doc-005", "loc-002"]],
  ["en", "external", "visitor", "How do I visit Doi Suthep temple?", ["doc-ext-004", "loc-ext-004"]],
  ["en", "external", "visitor", "When is Tha Phae Sunday Walking Street?", ["doc-ext-006", "loc-ext-006"]],
  ["zh", "campus", "student", "图书馆几点开门", ["doc-005", "loc-002"]],
  ["zh", "campus", "visitor", "校医院医务室在哪里", ["doc-006", "loc-005"]],
  ["zh", "external", "visitor", "素贴山双龙寺门票多少", ["doc-ext-004", "loc-ext-004"]],
  ["zh", "external", "visitor", "清迈长康路夜市几点开始", ["doc-ext-006", "loc-ext-006"]],
];

for (const [lang, scope, role, query, expectedIds] of multiLingualCases) {
  bench(`MultiLang-${lang.toUpperCase()}`, `${scope}/${role}: ${query}`, () => {
    const res = retrieveContext(query, role, { now: FIXED_NOW, scope });
    const ids = new Set([
      ...res.knowledge.map((d) => d.id),
      ...res.locations.map((l) => l.id),
    ]);
    const matched = expectedIds.some((id) => ids.has(id));
    assert(
      matched,
      `Expected [${expectedIds.join(", ")}] in scope=${scope}, got [${[...ids].join(", ")}]`
    );
  });
}

bench("MultiLang-Prompt", "Chat prompt & fallback adapt properly across TH/EN/ZH", () => {
  const enP = buildChatSystemPrompt("visitor", "CTX", "10:15", "en", "external");
  const zhP = buildChatSystemPrompt("visitor", "CTX", "10:15", "zh", "external");
  assert(enP.includes("English") && getFallbackNoDataMessage("en").includes("Sorry"), "EN check");
  assert(zhP.includes("简体中文") && getFallbackNoDataMessage("zh").includes("抱歉"), "ZH check");
});

bench("Scope-Isolation", "Campus scope strictly excludes external shops/tourism entries", () => {
  const campusOnly = retrieveContext("ดอยสุเทพ ม่อนแจ่ม ไนท์บาซาร์", "visitor", {
    now: FIXED_NOW,
    scope: "campus",
  });
  assert(
    campusOnly.contextText.startsWith("CONTEXT_EMPTY"),
    `Expected CONTEXT_EMPTY in campus-only scope, got ${campusOnly.knowledge.map((d) => d.id)}`
  );
});

bench("Calendar-URL", "Valid ISO deadline generates Google Calendar template URL", () => {
  const url = buildGoogleCalendarUrl({
    title: "ส่งคำร้อง มจ.16",
    dateIso: "2026-12-20",
    location: "อาคารอำนวย ยศสุข",
    details: "ยื่นเอกสารที่ชั้น 1",
  });
  assert(
    typeof url === "string" &&
      url.startsWith("https://calendar.google.com/calendar/render?action=TEMPLATE") &&
      url.includes("dates=20261220%2F20261221"),
    `Unexpected URL: ${url}`
  );
});

bench("Calendar-URL", "Invalid or empty deadline returns null", () => {
  assert(
    buildGoogleCalendarUrl({ title: "ไม่มีกำหนด", dateIso: null }) === null &&
      buildGoogleCalendarUrl({ title: "ผิดรูปแบบ", dateIso: "20-12-2026" }) === null,
    "Expected null for invalid dates"
  );
});

bench("Infra-Cache", "TTL cache returns value before expiration and null after expiry", () => {
  let fakeNow = 1_000_000;
  const cache = new TtlResponseCache({ ttlMs: 5000, nowFn: () => fakeNow });
  cache.set("student:hi", { reply: "สวัสดี" });
  assert(cache.get("student:hi")?.reply === "สวัสดี", "Expected cache hit");
  fakeNow += 6000;
  assert(cache.get("student:hi") === null, "Expected cache expiration");
});

bench("Infra-RateLimit", "SlidingWindowRateLimiter enforces per-key quota", () => {
  const now = 2_000_000;
  const limiter = new SlidingWindowRateLimiter({
    maxRequests: 2,
    windowMs: 60_000,
    nowFn: () => now,
  });
  assert(limiter.check("127.0.0.1").allowed === true, "1st allowed");
  assert(limiter.check("127.0.0.1").allowed === true, "2nd allowed");
  assert(limiter.check("127.0.0.1").allowed === false, "3rd blocked");
});

// Multi-Workspace Universal Public & Chiang Mai RAG + .ics Export benchmarks
bench("Workspace-Thailand-TH", "Thailand Public RAG matches passport & consular docs", () => {
  const res = retrieveContext("ทำพาสปอร์ตหนังสือเดินทางด่วนที่ไหน", "student", {
    workspaceId: "thailand_public",
  });
  assert(
    res.knowledge.some((d) => d.id === "doc-th-001"),
    "Expected doc-th-001 for passport query"
  );
});

bench("Workspace-Thailand-EN", "Thailand Public EN RAG matches 90-day immigration report", () => {
  const res = retrieveContext("90 day report immigration chaeng watthana", "visitor", {
    workspaceId: "thailand_public",
  });
  assert(
    res.knowledge.some((d) => d.id === "doc-th-007"),
    "Expected doc-th-007 for immigration query"
  );
});

bench("Workspace-Thailand-ZH", "Thailand Public ZH RAG matches Grand Palace opening hours", () => {
  const res = retrieveContext("大皇宫玉佛寺几点开放", "visitor", {
    workspaceId: "thailand_public",
  });
  assert(
    res.knowledge.some((d) => d.id === "doc-th-008"),
    "Expected doc-th-008 for Grand Palace query"
  );
});

bench("Workspace-ChiangMai-TH", "Chiang Mai RAG matches Warorot Market (Kad Luang)", () => {
  const res = retrieveContext("กาดหลวงซื้อไส้อั่วของฝากเปิดกี่โมง", "visitor", {
    workspaceId: "chiangmai_city",
  });
  assert(
    res.knowledge.some((d) => d.id === "doc-cm-005"),
    "Expected doc-cm-005 for Warorot Market query"
  );
});

bench("Workspace-Fallback", "Thailand Public fallback helpline does not leak MJU phone", () => {
  const msg = getFallbackNoDataMessage("th", "thailand_public");
  assert(msg.includes("1111") && !msg.includes("053-873000"), `Unexpected fallback: ${msg}`);
});

bench("Calendar-ICS", "RFC 5545 .ics export generates valid VCALENDAR block", () => {
  const ics = buildIcsContent({
    title: "ต่อใบขับขี่ DLT",
    dateIso: "2026-12-28",
    location: "จตุจักร",
  });
  assert(
    Boolean(ics && ics.includes("BEGIN:VCALENDAR") && ics.includes("DTSTART;VALUE=DATE:20261228")),
    "Expected valid VCALENDAR .ics output"
  );
});

// Dual Tram Lines, Thai Holidays & Open Data benchmarks
bench("Dual-Tram-Routes", "MJU has Red Line (8 stops) & Blue Line (13 stops) with interchange stops", () => {
  const lines = locationsData.tramLines || [];
  assert(lines.length === 2, `Expected 2 tram lines, got ${lines.length}`);
  const red = lines.find((l) => l.id === "red");
  const blue = lines.find((l) => l.id === "blue");
  assert(red?.stops.length === 8 && blue?.stops.length === 13, "Expected Red=8, Blue=13 stops");
  const xchg = findTramLinesForDestination("อาคารชูติวัตร", lines);
  assert(xchg.length === 2, "Expected Chutiwat to serve both Red and Blue lines");
});

bench("Dual-Tram-Timetable", "Official timetable computes 5-min peak and Red :10 vs Blue :15 off-peak departures", () => {
  const lines = locationsData.tramLines || [];
  const red = lines.find((l) => l.id === "red");
  const blue = lines.find((l) => l.id === "blue");
  const peak = getNextTramDeparture(red, new Date("2026-12-14T08:12:00+07:00"), "th");
  const offRed = getNextTramDeparture(red, new Date("2026-12-14T13:02:00+07:00"), "th");
  const offBlue = getNextTramDeparture(blue, new Date("2026-12-14T13:02:00+07:00"), "th");
  assert(peak.nextDeparture === "08:15" && peak.isRushHour, `Unexpected peak: ${JSON.stringify(peak)}`);
  assert(offRed.nextDeparture === "13:10", `Unexpected off-peak Red: ${JSON.stringify(offRed)}`);
  assert(offBlue.nextDeparture === "13:15", `Unexpected off-peak Blue: ${JSON.stringify(offBlue)}`);
});

bench("Thai-Holidays", "Thai public holiday closes Mon-Fri government offices while keeping daily venues open", () => {
  const songkran = new Date("2026-04-13T10:00:00+07:00");
  const office = getBuildingOpenStatus("08:30 - 16:30 น. (จันทร์-ศุกร์)", songkran, "th");
  const daily = getBuildingOpenStatus("06:30 - 20:00 น. (ทุกวัน)", songkran, "th");
  assert(office.status === "closed" && office.statusLabel.includes("วันหยุด"), `Unexpected office status: ${JSON.stringify(office)}`);
  assert(daily.status === "open", `Expected daily venue open, got ${daily.status}`);
});

bench("OpenData-Thailand", "Thailand Public RAG covers Chao Phraya Express Boat, BMA Express & PM2.5", () => {
  const boat = retrieveContext("เรือด่วนเจ้าพระยาธงส้ม BMA Express", "student", { workspaceId: "thailand_public" });
  const pm = retrieveContext("เช็กค่าฝุ่น PM2.5 และ AQI ควรใส่หน้ากาก N95", "student", { workspaceId: "thailand_public" });
  assert(boat.knowledge.some((d) => d.id === "doc-th-010"), "Expected doc-th-010");
  assert(pm.knowledge.some((d) => d.id === "doc-th-011"), "Expected doc-th-011");
});

bench("OpenData-ChiangMai", "Chiang Mai RAG covers Chiang Mai Railway Station & RTC City Bus R3", () => {
  const cm = retrieveContext("สถานีรถไฟเชียงใหม่และรถบัส RTC R3", "visitor", { workspaceId: "chiangmai_city" });
  assert(cm.knowledge.some((d) => d.id === "doc-cm-009"), "Expected doc-cm-009");
});

// Run all benchmarks
let passed = 0;
let failed = 0;

console.log("=== MJU Buddy V2 Automated Evaluation Benchmark ===");
for (const t of tests) {
  try {
    t.fn();
    passed++;
    console.log(`[PASS] (${t.category}) ${t.name}`);
  } catch (err) {
    failed++;
    console.error(`[FAIL] (${t.category}) ${t.name} -> ${err.message}`);
  }
}

const total = tests.length;
const pct = total > 0 ? ((passed / total) * 100).toFixed(1) : "0.0";
console.log("--------------------------------------------------");
console.log(`Summary: ${passed}/${total} passed (${pct}%), ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
