import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getBuildingOpenStatus,
  getThaiHolidayOnDate,
  getUpcomingThaiHolidays,
} from "@/lib/time-aware";
import {
  clearOpenDataCacheForTests,
  fetchNearbyOsmPlaces,
  fetchWorkspaceWeatherAndAir,
} from "@/lib/open-data";
import { GET as openDataGet } from "@/app/api/open-data/route";
import { retrieveContext } from "@/lib/rag";

describe("Phase 2: Free Open Databases (Thai Holidays + Open-Meteo Weather/PM2.5 + OSM Overpass Nearby)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    clearOpenDataCacheForTests();
  });

  it("detects Thai public holidays on weekdays and marks Mon-Fri government offices closed while keeping daily venues open", () => {
    // 2026-04-13 is Monday (Songkran Day) at 10:00 BKK
    const songkranMorning = new Date("2026-04-13T10:00:00+07:00");
    const holiday = getThaiHolidayOnDate(songkranMorning);
    expect(holiday).not.toBeNull();
    expect(holiday?.nameTh).toContain("สงกรานต์");
    expect(holiday?.nameEn.toLowerCase()).toContain("songkran");

    // Mon-Fri government office should report holiday closure across TH/EN/ZH
    const officeTh = getBuildingOpenStatus(
      "08:30 - 16:30 น. (จันทร์-ศุกร์)",
      songkranMorning,
      "th"
    );
    const officeEn = getBuildingOpenStatus(
      "08:30 - 16:30 น. (จันทร์-ศุกร์)",
      songkranMorning,
      "en"
    );
    const officeZh = getBuildingOpenStatus(
      "08:30 - 16:30 น. (จันทร์-ศุกร์)",
      songkranMorning,
      "zh"
    );
    expect(officeTh.status).toBe("closed");
    expect(officeTh.statusLabel).toContain("วันหยุด");
    expect(officeEn.status).toBe("closed");
    expect(officeEn.statusLabel.toLowerCase()).toContain("holiday");
    expect(officeZh.status).toBe("closed");
    expect(officeZh.statusLabel).toContain("节假日");

    // Daily venue (e.g. airport / Grand Palace / canteen) stays OPEN on Songkran
    const dailyVenue = getBuildingOpenStatus(
      "06:30 - 20:00 น. (ทุกวัน)",
      songkranMorning,
      "th"
    );
    expect(dailyVenue.status).toBe("open");

    // Upcoming holidays helper returns upcoming entries sorted chronologically
    const upcoming = getUpcomingThaiHolidays(
      new Date("2026-04-01T09:00:00+07:00"),
      3
    );
    expect(upcoming.length).toBeGreaterThanOrEqual(2);
    expect(upcoming[0].date >= "2026-04-01").toBe(true);
  });

  it("fetches and caches Open-Meteo Weather & PM2.5 Air Quality and falls back safely on network timeout", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("air-quality-api.open-meteo.com")) {
        return new Response(
          JSON.stringify({
            current: { pm2_5: 42.6, us_aqi: 118 },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          current: {
            temperature_2m: 29.4,
            relative_humidity_2m: 62,
            precipitation_probability: 20,
            weather_code: 2,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    });

    const first = await fetchWorkspaceWeatherAndAir("chiangmai_city");
    expect(first.source).toBe("open-meteo");
    expect(first.temperatureC).toBe(29.4);
    expect(first.pm25).toBe(42.6);
    expect(first.usAqi).toBe(118);
    expect(first.aqiLevel).toBe("sensitive");

    // Second call should hit TTL cache without triggering extra fetch calls
    const callsBefore = fetchMock.mock.calls.length;
    const second = await fetchWorkspaceWeatherAndAir("chiangmai_city");
    expect(second.cached).toBe(true);
    expect(fetchMock.mock.calls.length).toBe(callsBefore);

    // Network failure must return graceful fallback (never throw 500)
    clearOpenDataCacheForTests();
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Network down"));
    const fallback = await fetchWorkspaceWeatherAndAir("mju_campus");
    expect(fallback.source).toBe("fallback");
    expect(typeof fallback.temperatureC).toBe("number");
    expect(typeof fallback.pm25).toBe("number");
  });

  it("fetches nearby OpenStreetMap Overpass POIs and falls back cleanly on error", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          elements: [
            {
              type: "node",
              id: 1001,
              lat: 18.8942,
              lon: 99.0088,
              tags: {
                name: "7-Eleven หน้า ม.แม่โจ้",
                shop: "convenience",
                opening_hours: "24/7",
              },
            },
            {
              type: "node",
              id: 1002,
              lat: 18.8951,
              lon: 99.0091,
              tags: {
                name: "ร้านยาหนองหาร",
                amenity: "pharmacy",
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const liveResult = await fetchNearbyOsmPlaces("mju_campus", "convenience");
    expect(liveResult.source).toBe("openstreetmap");
    expect(liveResult.places.length).toBeGreaterThanOrEqual(2);
    expect(liveResult.places.some((p) => p.name.includes("7-Eleven"))).toBe(true);
    expect(liveResult.places[0].distanceMeters).toBeLessThanOrEqual(
      liveResult.places[1].distanceMeters
    );

    // Overpass outage -> deterministic OSM fallback data (never empty or crash)
    clearOpenDataCacheForTests();
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("Overpass 504"));
    const fallbackResult = await fetchNearbyOsmPlaces("mju_campus", "pharmacy");
    expect(fallbackResult.source).toBe("fallback");
    expect(fallbackResult.places.length).toBeGreaterThanOrEqual(1);
  });

  it("serves GET /api/open-data with weather, holidays, and optional nearby OSM places", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Offline test"));
    const req = new Request(
      "http://localhost/api/open-data?workspace=mju_campus&nearby=pharmacy"
    );
    const res = await openDataGet(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.workspaceId).toBe("mju_campus");
    expect(json.weather).toBeDefined();
    expect(typeof json.weather.pm25).toBe("number");
    expect(Array.isArray(json.upcomingHolidays)).toBe(true);
    expect(Array.isArray(json.nearbyPlaces)).toBe(true);
    expect(json.nearbyPlaces.length).toBeGreaterThanOrEqual(1);
  });

  it("retrieves enriched Thai public & Chiang Mai open-data knowledge (Chao Phraya Boat, BMA Express, Chiang Mai RTC/Train, PM2.5)", () => {
    const thBoat = retrieveContext("เรือด่วนเจ้าพระยาธงส้ม และจุดบริการด่วนมหานคร BMA Express", "student", {
      workspaceId: "thailand_public",
    });
    expect(thBoat.knowledge.length).toBeGreaterThanOrEqual(1);
    expect(thBoat.contextText).toContain("เรือด่วนเจ้าพระยา");

    const cmTransit = retrieveContext("สถานีรถไฟเชียงใหม่และรถบัส RTC เชียงใหม่", "visitor", {
      workspaceId: "chiangmai_city",
    });
    expect(cmTransit.knowledge.length).toBeGreaterThanOrEqual(1);
    expect(cmTransit.contextText).toContain("สถานีรถไฟเชียงใหม่");
  });
});
