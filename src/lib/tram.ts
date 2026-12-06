import type { TramPathPoint, TramStop } from "@/types";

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
