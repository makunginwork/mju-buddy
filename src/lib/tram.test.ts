import { describe, expect, it } from "vitest";
import locationsJson from "@/data/mju_locations.json";
import {
  buildGoogleMapsCoordsUrl,
  buildGoogleMapsQueryUrl,
  getRoadTramSimulationState,
  getTramSimulationState,
} from "./tram";
import type { LocationsData, TramPathPoint, TramStop } from "@/types";

const locationsData = locationsJson as LocationsData;

const SAMPLE_STOPS: TramStop[] = [
  { stopName: "ประตูหน้า ม.แม่โจ้", lat: 18.8938, lng: 99.011 },
  { stopName: "อาคารอำนวย ยศสุข", lat: 18.8965, lng: 99.0132 },
  { stopName: "อาคารเทิดกสิกร", lat: 18.898, lng: 99.0105 },
];

describe("Tram simulation & Google Maps URL helpers", () => {
  it("starts at stop 0 with ETA equal to subStepsPerSegment", () => {
    const state = getTramSimulationState(SAMPLE_STOPS, 0, 3);
    expect(state).not.toBeNull();
    expect(state?.isAtStop).toBe(true);
    expect(state?.currentStopIndex).toBe(0);
    expect(state?.nextStopIndex).toBe(1);
    expect(state?.etaMinutes).toBe(3);
  });

  it("interpolates coordinates and decrements ETA mid-segment", () => {
    const state = getTramSimulationState(SAMPLE_STOPS, 1, 3);
    expect(state?.isAtStop).toBe(false);
    expect(state?.etaMinutes).toBe(2);
    expect(state?.lat).toBeGreaterThan(18.8938);
    expect(state?.lat).toBeLessThan(18.8965);
  });

  it("wraps smoothly back to stop 0 at end of route", () => {
    const totalTicks = SAMPLE_STOPS.length * 3;
    const state = getTramSimulationState(SAMPLE_STOPS, totalTicks, 3);
    expect(state?.currentStopIndex).toBe(0);
    expect(state?.isAtStop).toBe(true);
  });

  it("builds valid Google Maps deep links", () => {
    expect(buildGoogleMapsCoordsUrl(18.8965, 99.0132)).toBe(
      "https://www.google.com/maps/search/?api=1&query=18.8965,99.0132"
    );
    expect(buildGoogleMapsQueryUrl("อาคารอำนวย ยศสุข")).toContain(
      "https://www.google.com/maps/search/?api=1&query="
    );
  });

  it("moves strictly along road-snapped tramPath waypoints without backtracks", () => {
    const path: TramPathPoint[] = locationsData.tramPath ?? [];
    expect(path.length).toBeGreaterThan(20);

    const s0 = getRoadTramSimulationState(path, 0);
    expect(s0?.isAtStop).toBe(true);
    expect(s0?.currentStop.stopName).toBe(path[0].stopName);

    const s1 = getRoadTramSimulationState(path, 1);
    expect(s1?.isAtStop).toBe(false);
    expect(s1?.etaMinutes).toBeGreaterThanOrEqual(1);

    // Ensure no A -> B -> A backtracking along the road loop
    for (let i = 0; i < path.length - 2; i++) {
      const sameAsTwoAhead =
        path[i].lat === path[i + 2].lat && path[i].lng === path[i + 2].lng;
      expect(sameAsTwoAhead).toBe(false);
    }
  });
});
