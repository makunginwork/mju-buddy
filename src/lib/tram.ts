import type { TramStop } from "@/types";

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
 * Computes the simulated NB-IoT tram GPS position and ETA along the campus loop.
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
