import type {
  AppLanguage,
  TramLineDefinition,
  TramLineId,
  TramPathPoint,
  TramStop,
} from "@/types";

export interface TramSimulationState {
  lat: number;
  lng: number;
  currentStop: TramStop;
  nextStop: TramStop;
  currentStopIndex: number;
  nextStopIndex: number;
  etaMinutes: number;
  isAtStop: boolean;
}

export interface TramScheduleStatus {
  inService: boolean;
  isRushHour: boolean;
  nextDeparture: string;
  minutesUntilDeparture: number | null;
  frequencyLabel: string;
  statusLabel: string;
}

export interface MultiLineTramState extends TramSimulationState {
  lineId: TramLineId;
  lineName: string;
  color: string;
  serviceHours: string;
  totalStops: number;
  schedule: TramScheduleStatus;
}

function parseHHMM(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

function formatHHMM(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function getBangkokMinutes(now: Date): number {
  const bkk = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return bkk.getUTCHours() * 60 + bkk.getUTCMinutes();
}

export function getLocalizedTramLineName(
  line: Pick<TramLineDefinition, "name" | "nameEn" | "nameZh">,
  lang: AppLanguage = "th"
): string {
  if (lang === "en") return line.nameEn || line.name;
  if (lang === "zh") return line.nameZh || line.name;
  return line.name;
}

function buildDailyDepartureMinutes(line: TramLineDefinition): {
  departures: Array<{ minute: number; isRushHour: boolean; headway: number }>;
  firstMinute: number;
  lastMinute: number;
} {
  const bands = line.scheduleBands ?? [];
  const list: Array<{ minute: number; isRushHour: boolean; headway: number }> =
    [];

  if (bands.length === 0) {
    const start = parseHHMM("07:30");
    const end = parseHHMM("17:45");
    const step = Math.max(1, line.headwayMinutes || 10);
    for (let m = start; m <= end; m += step) {
      list.push({ minute: m, isRushHour: false, headway: step });
    }
  } else {
    const seen = new Set<number>();
    for (const band of bands) {
      if (band.departures && band.departures.length > 0) {
        const sorted = band.departures.map(parseHHMM).sort((a, b) => a - b);
        const approxHeadway =
          sorted.length >= 2 ? sorted[1] - sorted[0] : line.headwayMinutes;
        for (const m of sorted) {
          if (!seen.has(m)) {
            seen.add(m);
            list.push({ minute: m, isRushHour: false, headway: approxHeadway });
          }
        }
      } else if (band.headwayMinutes && band.headwayMinutes > 0) {
        const start = parseHHMM(band.startTime);
        const end = parseHHMM(band.endTime);
        const step = band.headwayMinutes;
        const isRush = step <= 5;
        // Generate rush-hour departures up to endTime (inclusive if on grid, unless next band starts right at end)
        for (let m = start; m < end; m += step) {
          if (!seen.has(m)) {
            seen.add(m);
            list.push({ minute: m, isRushHour: isRush, headway: step });
          }
        }
      }
    }
    list.sort((a, b) => a.minute - b.minute);
  }

  const firstMinute = list[0]?.minute ?? parseHHMM("07:30");
  const lastMinute = list[list.length - 1]?.minute ?? parseHHMM("17:45");
  return { departures: list, firstMinute, lastMinute };
}

/**
 * Computes the next scheduled electric shuttle departure from the official MJU timetable (UTC+7).
 */
export function getNextTramDeparture(
  line: TramLineDefinition,
  now: Date = new Date(),
  lang: AppLanguage = "th"
): TramScheduleStatus {
  const { departures, firstMinute, lastMinute } =
    buildDailyDepartureMinutes(line);
  const nowMin = getBangkokMinutes(now);

  if (nowMin < firstMinute || nowMin > lastMinute) {
    const firstStr = formatHHMM(firstMinute);
    return {
      inService: false,
      isRushHour: false,
      nextDeparture: firstStr,
      minutesUntilDeparture: null,
      frequencyLabel:
        lang === "en"
          ? `Service ${line.serviceHours}`
          : lang === "zh"
            ? `运营时间 ${line.serviceHours}`
            : `วิ่ง ${line.serviceHours} น.`,
      statusLabel:
        lang === "en"
          ? `Off-service · Next ${firstStr}`
          : lang === "zh"
            ? `已停运 · 首班 ${firstStr}`
            : `ปิดบริการ · เริ่ม ${firstStr} น.`,
    };
  }

  const next =
    departures.find((d) => d.minute >= nowMin) ??
    departures[departures.length - 1];
  const wait = Math.max(0, next.minute - nowMin);
  const nextStr = formatHHMM(next.minute);

  const frequencyLabel = next.isRushHour
    ? lang === "en"
      ? `Every ${next.headway} min (Peak)`
      : lang === "zh"
        ? `高峰每 ${next.headway} 分钟一班`
        : `ออกทุก ${next.headway} นาที (เร่งด่วน)`
    : lang === "en"
      ? `Every ${next.headway} min`
      : lang === "zh"
        ? `每 ${next.headway} 分钟一班`
        : `ออกทุก ${next.headway} นาที`;

  const statusLabel =
    wait === 0
      ? lang === "en"
        ? `Departing now (${nextStr})`
        : lang === "zh"
          ? `正在发车 (${nextStr})`
          : `กำลังออกรอบ ${nextStr} น.`
      : lang === "en"
        ? `Next ${nextStr} (in ${wait} min)`
        : lang === "zh"
          ? `下一班 ${nextStr} (${wait} 分钟后)`
          : `รอบถัดไป ${nextStr} น. (อีก ${wait} นาที)`;

  return {
    inService: true,
    isRushHour: next.isRushHour,
    nextDeparture: nextStr,
    minutesUntilDeparture: wait,
    frequencyLabel,
    statusLabel,
  };
}

/**
 * Computes independent live positions and timetable status for every tram line (Red & Blue).
 */
export function getMultiLineTramStates(
  lines: TramLineDefinition[],
  tick: number,
  now: Date = new Date(),
  lang: AppLanguage = "th"
): MultiLineTramState[] {
  return lines
    .map((line, lineIdx) => {
      // Offset Blue Line tick slightly so both shuttles don't overlap on the same tick
      const lineTick = tick + lineIdx * 5;
      const baseState =
        line.path && line.path.length > 0
          ? getRoadTramSimulationState(line.path, lineTick)
          : getTramSimulationState(line.stops, lineTick, 3);

      if (!baseState) return null;

      return {
        ...baseState,
        lineId: line.id,
        lineName: getLocalizedTramLineName(line, lang),
        color: line.color,
        serviceHours: line.serviceHours,
        totalStops: line.stops.length,
        schedule: getNextTramDeparture(line, now, lang),
      };
    })
    .filter((item): item is MultiLineTramState => item !== null);
}

/**
 * Finds which tram lines (Red, Blue, or both at interchange stops) serve a given stop or keyword.
 */
export function findTramLinesForDestination(
  queryOrStop: string,
  lines: TramLineDefinition[]
): TramLineDefinition[] {
  const q = queryOrStop.trim().toLowerCase();
  if (!q) return [];

  return lines.filter((line) =>
    line.stops.some((stop) => {
      const names = [stop.stopName, stop.stopNameEn, stop.stopNameZh]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return names.includes(q) || q.includes(stop.stopName.toLowerCase());
    })
  );
}

/**
 * Computes the simulated NB-IoT tram GPS position and ETA along a road-snapped polyline.
 */
export function getRoadTramSimulationState(
  path: TramPathPoint[],
  tick: number
): TramSimulationState | null {
  if (path.length === 0) return null;

  const totalPoints = path.length;
  const idx = ((tick % totalPoints) + totalPoints) % totalPoints;
  const point = path[idx];

  const stopIndices: number[] = [];
  for (let i = 0; i < totalPoints; i++) {
    if (path[i].stopName) {
      stopIndices.push(i);
    }
  }

  if (stopIndices.length === 0) {
    const fallbackStop: TramStop = {
      stopName: "สายหลัก ม.แม่โจ้",
      lat: point.lat,
      lng: point.lng,
    };
    return {
      lat: point.lat,
      lng: point.lng,
      currentStop: fallbackStop,
      nextStop: fallbackStop,
      currentStopIndex: 0,
      nextStopIndex: 0,
      etaMinutes: 1,
      isAtStop: false,
    };
  }

  let currentStopPos = stopIndices.length - 1;
  for (let s = 0; s < stopIndices.length; s++) {
    if (stopIndices[s] <= idx) {
      currentStopPos = s;
    }
  }

  const nextStopPos = (currentStopPos + 1) % stopIndices.length;
  const currentPathIdx = stopIndices[currentStopPos];
  const nextPathIdx = stopIndices[nextStopPos];

  const isAtStop = Boolean(point.stopName);
  const hopsToNext =
    nextPathIdx > idx
      ? nextPathIdx - idx
      : totalPoints - idx + nextPathIdx;

  const etaMinutes = Math.max(1, Math.ceil(hopsToNext / 4));

  const currentPoint = path[currentPathIdx];
  const nextPoint = path[nextPathIdx];

  return {
    lat: point.lat,
    lng: point.lng,
    currentStop: {
      stopName: currentPoint.stopName || "จุดจอดรถราง",
      lat: currentPoint.lat,
      lng: currentPoint.lng,
    },
    nextStop: {
      stopName: nextPoint.stopName || "จุดจอดถัดไป",
      lat: nextPoint.lat,
      lng: nextPoint.lng,
    },
    currentStopIndex: currentStopPos,
    nextStopIndex: nextStopPos,
    etaMinutes,
    isAtStop,
  };
}

/**
 * Computes the simulated NB-IoT tram GPS position and ETA along stop nodes.
 * Each stop-to-stop segment is divided into `subStepsPerSegment` ticks (default 3 -> 7.5s per segment at 2.5s interval).
 */
export function getTramSimulationState(
  stops: TramStop[],
  tick: number,
  subStepsPerSegment = 3
): TramSimulationState | null {
  if (stops.length === 0) return null;

  if (stops.length === 1) {
    return {
      lat: stops[0].lat,
      lng: stops[0].lng,
      currentStop: stops[0],
      nextStop: stops[0],
      currentStopIndex: 0,
      nextStopIndex: 0,
      etaMinutes: 0,
      isAtStop: true,
    };
  }

  const safeSteps = Math.max(1, subStepsPerSegment);
  const totalTicks = stops.length * safeSteps;
  const normalizedTick = ((tick % totalTicks) + totalTicks) % totalTicks;

  const currentStopIndex = Math.floor(normalizedTick / safeSteps);
  const nextStopIndex = (currentStopIndex + 1) % stops.length;
  const stepInSegment = normalizedTick % safeSteps;

  const currentStop = stops[currentStopIndex];
  const nextStop = stops[nextStopIndex];

  const progress = stepInSegment / safeSteps;
  const lat = currentStop.lat + (nextStop.lat - currentStop.lat) * progress;
  const lng = currentStop.lng + (nextStop.lng - currentStop.lng) * progress;

  const isAtStop = stepInSegment === 0;
  const remainingSteps = safeSteps - stepInSegment;
  const etaMinutes = isAtStop ? safeSteps : remainingSteps;

  return {
    lat,
    lng,
    currentStop,
    nextStop,
    currentStopIndex,
    nextStopIndex,
    etaMinutes,
    isAtStop,
  };
}

export function buildGoogleMapsCoordsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

export function buildGoogleMapsQueryUrl(query: string): string {
  const safeQuery = query.trim() || "มหาวิทยาลัยแม่โจ้ เชียงใหม่";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(safeQuery)}`;
}
