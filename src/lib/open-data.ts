import { TtlResponseCache } from "@/lib/cache-ratelimit";
import { getThaiHolidayOnDate } from "@/lib/time-aware";
import { getWorkspaceConfig } from "@/lib/workspaces";
import type { AppLanguage, WorkspaceId } from "@/types";

export type AqiLevel = "good" | "moderate" | "sensitive" | "unhealthy";
export type NearbyOsmCategory = "convenience" | "pharmacy" | "atm" | "cafe";

export interface WorkspaceWeatherAndAir {
  workspaceId: WorkspaceId;
  temperatureC: number;
  humidityPct: number;
  rainProbabilityPct: number;
  weatherCode: number;
  conditionLabel: Record<AppLanguage, string>;
  pm25: number;
  usAqi: number;
  aqiLevel: AqiLevel;
  aqiLabel: Record<AppLanguage, string>;
  source: "open-meteo" | "fallback";
  cached: boolean;
  fetchedAt: string;
}

export interface NearbyOsmPlace {
  id: string;
  name: string;
  category: NearbyOsmCategory;
  lat: number;
  lng: number;
  distanceMeters: number;
  openHours?: string;
}

export interface NearbyOsmResponse {
  workspaceId: WorkspaceId;
  category: NearbyOsmCategory;
  places: NearbyOsmPlace[];
  source: "openstreetmap" | "fallback";
  cached: boolean;
  fetchedAt: string;
}

const weatherCache = new TtlResponseCache<WorkspaceWeatherAndAir>({
  ttlMs: 10 * 60 * 1000,
  maxEntries: 12,
});

const osmNearbyCache = new TtlResponseCache<NearbyOsmResponse>({
  ttlMs: 15 * 60 * 1000,
  maxEntries: 36,
});

export function clearOpenDataCacheForTests(): void {
  weatherCache.clear();
  osmNearbyCache.clear();
}

export function isValidNearbyCategory(
  value: unknown
): value is NearbyOsmCategory {
  return (
    value === "convenience" ||
    value === "pharmacy" ||
    value === "atm" ||
    value === "cafe"
  );
}

function classifyUsAqi(aqi: number): {
  level: AqiLevel;
  label: Record<AppLanguage, string>;
} {
  if (aqi <= 50) {
    return {
      level: "good",
      label: { th: "อากาศดี", en: "Good Air", zh: "空气优良" },
    };
  }
  if (aqi <= 100) {
    return {
      level: "moderate",
      label: { th: "ปานกลาง", en: "Moderate", zh: "空气中等" },
    };
  }
  if (aqi <= 150) {
    return {
      level: "sensitive",
      label: { th: "เริ่มมีผลกระทบ", en: "Sensitive", zh: "轻度污染" },
    };
  }
  return {
    level: "unhealthy",
    label: { th: "ฝุ่นสูง ควรสวมหน้ากาก", en: "Unhealthy (Wear Mask)", zh: "空气污染请戴口罩" },
  };
}

function describeWmoWeatherCode(code: number): Record<AppLanguage, string> {
  if (code === 0) {
    return { th: "ท้องฟ้าโปร่ง", en: "Clear Sky", zh: "晴朗" };
  }
  if (code <= 3) {
    return { th: "มีเมฆบางส่วน", en: "Partly Cloudy", zh: "多云" };
  }
  if (code <= 48) {
    return { th: "มีหมอก/ฟ้าหลัว", en: "Hazy / Fog", zh: "薄雾" };
  }
  if (code <= 67 || (code >= 80 && code <= 82)) {
    return { th: "มีฝนตก", en: "Rain Showers", zh: "阵雨" };
  }
  if (code >= 95) {
    return { th: "พายุฝนฟ้าคะนอง", en: "Thunderstorm", zh: "雷阵雨" };
  }
  return { th: "อากาศปกติ", en: "Fair", zh: "天气平稳" };
}

const FALLBACK_WEATHER_BY_WORKSPACE: Record<
  WorkspaceId,
  { temp: number; humidity: number; rain: number; code: number; pm25: number; aqi: number }
> = {
  thailand_public: { temp: 31.0, humidity: 64, rain: 20, code: 2, pm25: 22.4, aqi: 72 },
  chiangmai_city: { temp: 26.5, humidity: 58, rain: 10, code: 1, pm25: 24.8, aqi: 78 },
  mju_campus: { temp: 25.8, humidity: 60, rain: 10, code: 1, pm25: 21.5, aqi: 70 },
};

async function fetchJsonWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetches live temperature, rain probability, and PM2.5 / US AQI from Open-Meteo (free, keyless)
 * with a 10-minute server cache and safe offline fallback.
 */
export async function fetchWorkspaceWeatherAndAir(
  workspaceId: WorkspaceId
): Promise<WorkspaceWeatherAndAir> {
  const cached = weatherCache.get(workspaceId);
  if (cached) {
    return { ...cached, cached: true };
  }

  const ws = getWorkspaceConfig(workspaceId);
  const [lat, lng] = ws.mapCenter;

  const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code&timezone=Asia%2FBangkok`;
  const airUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=pm2_5,us_aqi&timezone=Asia%2FBangkok`;

  try {
    const [forecastRaw, airRaw] = await Promise.all([
      fetchJsonWithTimeout(
        forecastUrl,
        { headers: { Accept: "application/json", "User-Agent": "LocalOpsAI/3.0" } },
        4500
      ),
      fetchJsonWithTimeout(
        airUrl,
        { headers: { Accept: "application/json", "User-Agent": "LocalOpsAI/3.0" } },
        4500
      ),
    ]);

    const fc = (forecastRaw as { current?: Record<string, number> })?.current ?? {};
    const aq = (airRaw as { current?: Record<string, number> })?.current ?? {};

    const fb = FALLBACK_WEATHER_BY_WORKSPACE[workspaceId];
    const temperatureC =
      typeof fc.temperature_2m === "number" ? Number(fc.temperature_2m.toFixed(1)) : fb.temp;
    const humidityPct =
      typeof fc.relative_humidity_2m === "number" ? Math.round(fc.relative_humidity_2m) : fb.humidity;
    const rainProbabilityPct =
      typeof fc.precipitation_probability === "number"
        ? Math.round(fc.precipitation_probability)
        : fb.rain;
    const weatherCode =
      typeof fc.weather_code === "number" ? fc.weather_code : fb.code;
    const pm25 =
      typeof aq.pm2_5 === "number" ? Number(aq.pm2_5.toFixed(1)) : fb.pm25;
    const usAqi =
      typeof aq.us_aqi === "number" ? Math.round(aq.us_aqi) : fb.aqi;

    const aqiMeta = classifyUsAqi(usAqi);
    const result: WorkspaceWeatherAndAir = {
      workspaceId,
      temperatureC,
      humidityPct,
      rainProbabilityPct,
      weatherCode,
      conditionLabel: describeWmoWeatherCode(weatherCode),
      pm25,
      usAqi,
      aqiLevel: aqiMeta.level,
      aqiLabel: aqiMeta.label,
      source: "open-meteo",
      cached: false,
      fetchedAt: new Date().toISOString(),
    };

    weatherCache.set(workspaceId, result);
    return result;
  } catch {
    const fb = FALLBACK_WEATHER_BY_WORKSPACE[workspaceId];
    const aqiMeta = classifyUsAqi(fb.aqi);
    return {
      workspaceId,
      temperatureC: fb.temp,
      humidityPct: fb.humidity,
      rainProbabilityPct: fb.rain,
      weatherCode: fb.code,
      conditionLabel: describeWmoWeatherCode(fb.code),
      pm25: fb.pm25,
      usAqi: fb.aqi,
      aqiLevel: aqiMeta.level,
      aqiLabel: aqiMeta.label,
      source: "fallback",
      cached: false,
      fetchedAt: new Date().toISOString(),
    };
  }
}

function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

const FALLBACK_OSM_PLACES: Record<
  WorkspaceId,
  Record<NearbyOsmCategory, Array<{ id: string; name: string; lat: number; lng: number; openHours?: string }>>
> = {
  mju_campus: {
    convenience: [
      { id: "osm-fb-mju-c1", name: "7-Eleven หน้า ม.แม่โจ้ (สาขาหนองหาร)", lat: 18.8942, lng: 99.0086, openHours: "24 ชม." },
      { id: "osm-fb-mju-c2", name: "7-Eleven ปตท. แม่โจ้", lat: 18.8926, lng: 99.0079, openHours: "24 ชม." },
      { id: "osm-fb-mju-c3", name: "Lotus's go fresh แม่โจ้", lat: 18.8951, lng: 99.0081, openHours: "06:00-23:00" },
    ],
    pharmacy: [
      { id: "osm-fb-mju-p1", name: "ร้านยาหน้า ม.แม่โจ้ (โซนกาดหน้ามอ)", lat: 18.8946, lng: 99.0084, openHours: "08:30-21:00" },
      { id: "osm-fb-mju-p2", name: "คลินิกเวชกรรมหนองหาร แม่โจ้", lat: 18.8935, lng: 99.0082, openHours: "09:00-20:00" },
    ],
    atm: [
      { id: "osm-fb-mju-a1", name: "ตู้ ATM กรุงไทย / กสิกรไทย (อาคารเทิดกสิกร)", lat: 18.8984, lng: 99.0098, openHours: "24 ชม." },
      { id: "osm-fb-mju-a2", name: "ตู้ ATM ธนาคารไทยพาณิชย์ (อาคารอำนวย ยศสุข)", lat: 18.8994, lng: 99.0125, openHours: "24 ชม." },
    ],
    cafe: [
      { id: "osm-fb-mju-f1", name: "Café Amazon ปตท. หน้า ม.แม่โจ้", lat: 18.8927, lng: 99.008, openHours: "06:30-20:00" },
      { id: "osm-fb-mju-f2", name: "Cow & Coffee หน้า ม.แม่โจ้", lat: 18.8958, lng: 99.0089, openHours: "07:30-18:00" },
    ],
  },
  chiangmai_city: {
    convenience: [
      { id: "osm-fb-cm-c1", name: "7-Eleven ประตูท่าแพ (คูเมือง)", lat: 18.7879, lng: 98.9931, openHours: "24 ชม." },
      { id: "osm-fb-cm-c2", name: "7-Eleven อนุสาวรีย์สามกษัตริย์", lat: 18.7901, lng: 98.9874, openHours: "24 ชม." },
    ],
    pharmacy: [
      { id: "osm-fb-cm-p1", name: "ร้านยา Boots ท่าแพ เชียงใหม่", lat: 18.7882, lng: 98.9926, openHours: "09:00-22:00" },
      { id: "osm-fb-cm-p2", name: "Peera Pharmacy คูเมืองเชียงใหม่", lat: 18.7889, lng: 98.9858, openHours: "08:30-21:00" },
    ],
    atm: [
      { id: "osm-fb-cm-a1", name: "ธนาคารกรุงเทพ / ATM ถนนท่าแพ", lat: 18.7881, lng: 98.9942, openHours: "24 ชม." },
      { id: "osm-fb-cm-a2", name: "ตู้ ATM กสิกรไทย คูเมืองกลาง", lat: 18.7894, lng: 98.9869, openHours: "24 ชม." },
    ],
    cafe: [
      { id: "osm-fb-cm-f1", name: "Akha Ama Phrasingh (วัดพระสิงห์)", lat: 18.7887, lng: 98.9822, openHours: "08:00-17:30" },
      { id: "osm-fb-cm-f2", name: "Graph Cafe คูเมืองเชียงใหม่", lat: 18.7916, lng: 98.9905, openHours: "09:00-17:30" },
    ],
  },
  thailand_public: {
    convenience: [
      { id: "osm-fb-th-c1", name: "7-Eleven อนุสาวรีย์ชัยสมรภูมิ (เกาะพญาไท)", lat: 13.7644, lng: 100.5387, openHours: "24 ชม." },
      { id: "osm-fb-th-c2", name: "Lawson 108 สถานี BTS อนุสาวรีย์ชัยฯ", lat: 13.7629, lng: 100.5372, openHours: "06:00-23:00" },
    ],
    pharmacy: [
      { id: "osm-fb-th-p1", name: "Boots / Watsons Century The Movie Plaza", lat: 13.7618, lng: 100.5378, openHours: "10:00-21:30" },
      { id: "osm-fb-th-p2", name: "ร้านยาโรงพยาบาลราชวิถี (โซนพญาไท)", lat: 13.7649, lng: 100.5356, openHours: "08:00-20:00" },
    ],
    atm: [
      { id: "osm-fb-th-a1", name: "ตู้ ATM กรุงไทย / กสิกรไทย (BTS อนุสาวรีย์ชัยฯ)", lat: 13.7632, lng: 100.5374, openHours: "24 ชม." },
      { id: "osm-fb-th-a2", name: "ธนาคารไทยพาณิชย์ Center One", lat: 13.7652, lng: 100.5393, openHours: "10:30-19:30" },
    ],
    cafe: [
      { id: "osm-fb-th-f1", name: "Café Amazon อนุสาวรีย์ชัยฯ", lat: 13.7641, lng: 100.5389, openHours: "06:30-20:00" },
      { id: "osm-fb-th-f2", name: "Factory Coffee พญาไท", lat: 13.7573, lng: 100.5345, openHours: "08:00-16:00" },
    ],
  },
};

function buildOverpassQuery(
  lat: number,
  lng: number,
  radiusMeters: number,
  category: NearbyOsmCategory
): string {
  const filterByCat: Record<NearbyOsmCategory, string> = {
    convenience: `node["shop"="convenience"](around:${radiusMeters},${lat},${lng});way["shop"="convenience"](around:${radiusMeters},${lat},${lng});`,
    pharmacy: `node["amenity"~"^(pharmacy|clinic)$"](around:${radiusMeters},${lat},${lng});way["amenity"~"^(pharmacy|clinic)$"](around:${radiusMeters},${lat},${lng});`,
    atm: `node["amenity"~"^(atm|bank)$"](around:${radiusMeters},${lat},${lng});way["amenity"~"^(atm|bank)$"](around:${radiusMeters},${lat},${lng});`,
    cafe: `node["amenity"="cafe"](around:${radiusMeters},${lat},${lng});way["amenity"="cafe"](around:${radiusMeters},${lat},${lng});`,
  };
  return `[out:json][timeout:6];(${filterByCat[category]});out center 18;`;
}

/**
 * Fetches real nearby POIs (7-Eleven, pharmacies, ATMs/banks, cafes) from OpenStreetMap Overpass API
 * with 15-minute caching and curated OSM fallback records when Overpass is slow or unavailable.
 */
export async function fetchNearbyOsmPlaces(
  workspaceId: WorkspaceId,
  category: NearbyOsmCategory
): Promise<NearbyOsmResponse> {
  const cacheKey = `${workspaceId}::${category}`;
  const cached = osmNearbyCache.get(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const ws = getWorkspaceConfig(workspaceId);
  const [centerLat, centerLng] = ws.mapCenter;
  const radius = workspaceId === "mju_campus" ? 1500 : 1200;

  try {
    const query = buildOverpassQuery(centerLat, centerLng, radius, category);
    const raw = await fetchJsonWithTimeout(
      "https://overpass-api.de/api/interpreter",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
          "User-Agent": "LocalOpsAI/3.0 (https://mju-buddy.vercel.app)",
        },
        body: `data=${encodeURIComponent(query)}`,
      },
      5000
    );

    const elements =
      (raw as {
        elements?: Array<{
          type: string;
          id: number;
          lat?: number;
          lon?: number;
          center?: { lat: number; lon: number };
          tags?: Record<string, string>;
        }>;
      })?.elements ?? [];

    const dedup = new Map<string, NearbyOsmPlace>();
    for (const el of elements) {
      const lat = el.lat ?? el.center?.lat;
      const lng = el.lon ?? el.center?.lon;
      if (typeof lat !== "number" || typeof lng !== "number") continue;

      const tags = el.tags ?? {};
      const name =
        tags["name:th"] ||
        tags.name ||
        tags["name:en"] ||
        tags.brand ||
        tags.operator;
      if (!name) continue;

      const key = name.trim().toLowerCase();
      if (dedup.has(key)) continue;

      dedup.set(key, {
        id: `osm-${el.type}-${el.id}`,
        name: name.trim(),
        category,
        lat,
        lng,
        distanceMeters: haversineMeters(centerLat, centerLng, lat, lng),
        ...(tags.opening_hours ? { openHours: tags.opening_hours } : {}),
      });
    }

    const places = Array.from(dedup.values())
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .slice(0, 12);

    if (places.length > 0) {
      const result: NearbyOsmResponse = {
        workspaceId,
        category,
        places,
        source: "openstreetmap",
        cached: false,
        fetchedAt: new Date().toISOString(),
      };
      osmNearbyCache.set(cacheKey, result);
      return result;
    }
  } catch {
    // Fall through cleanly to curated OSM fallback below
  }

  const fallbackPlaces: NearbyOsmPlace[] = (
    FALLBACK_OSM_PLACES[workspaceId]?.[category] ?? []
  ).map((item) => ({
    ...item,
    category,
    distanceMeters: haversineMeters(centerLat, centerLng, item.lat, item.lng),
  }));

  return {
    workspaceId,
    category,
    places: fallbackPlaces,
    source: "fallback",
    cached: false,
    fetchedAt: new Date().toISOString(),
  };
}

/**
 * Builds a concise live weather, PM2.5, and Thai public holiday note for AI chat grounding.
 */
export async function buildLiveEnvironmentContext(
  workspaceId: WorkspaceId,
  now: Date = new Date()
): Promise<string> {
  const holiday = getThaiHolidayOnDate(now);
  const weather = await fetchWorkspaceWeatherAndAir(workspaceId);

  const lines: string[] = [
    `สภาพอากาศและคุณภาพอากาศสด (Open-Meteo): อุณหภูมิ ${weather.temperatureC}°C (${weather.conditionLabel.th}) · โอกาสฝน ${weather.rainProbabilityPct}% · ฝุ่น PM2.5 = ${weather.pm25} µg/m³ (US AQI ${weather.usAqi} - ${weather.aqiLabel.th})`,
  ];

  if (holiday) {
    lines.push(
      `หมายเหตุวันหยุดราชการไทยวันนี้: ${holiday.nameTh} (${holiday.nameEn}) — สถานที่ราชการ/สำนักทะเบียน/กงสุล/ขนส่ง/ตม. ที่เปิดเฉพาะจันทร์-ศุกร์ อาจปิดทำการในวันนี้`
    );
  }

  return lines.join("\n");
}
