"use client";

import React, { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import {
  Bus,
  Calendar,
  Clock,
  CloudSun,
  Coffee,
  Cross,
  ExternalLink,
  Landmark,
  Loader2,
  MapPin,
  Phone,
  ShoppingBag,
  Wind,
} from "lucide-react";
import { useRole } from "@/context/RoleContext";
import { getWorkspaceInitialLocations } from "@/lib/workspaces";
import type {
  NearbyOsmCategory,
  NearbyOsmPlace,
  WorkspaceWeatherAndAir,
} from "@/lib/open-data";
import {
  getLocalizedHolidayName,
  getLocalizedLocationDescription,
  getLocalizedLocationName,
  getLocalizedOpenHours,
  getLocalizedTramStopName,
  getLocationStatus,
  type ThaiHoliday,
} from "@/lib/time-aware";
import {
  buildGoogleMapsCoordsUrl,
  getLocalizedTramLineName,
  getMultiLineTramStates,
  getRoadTramSimulationState,
  getTramSimulationState,
} from "@/lib/tram";
import type {
  BuildingCategory,
  BuildingLocation,
  LocationsData,
  TramLineDefinition,
  TramLineId,
} from "@/types";

interface OpenDataApiPayload {
  weather: WorkspaceWeatherAndAir | null;
  todayHoliday: ThaiHoliday | null;
  upcomingHolidays: ThaiHoliday[];
  nearbyCategory: NearbyOsmCategory | null;
  nearbySource: "openstreetmap" | "fallback" | null;
  nearbyPlaces: NearbyOsmPlace[];
}

function createBuildingIcon(isSelected: boolean): L.DivIcon {
  const bg = isSelected ? "#18181B" : "#006837";
  const border = "#FFFFFF";
  const size = isSelected ? 34 : 28;
  const svgPin = `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>`;

  return L.divIcon({
    className: "mju-building-pin",
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:2.5px solid ${border};display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(0,0,0,0.22);">${svgPin}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function createTramIcon(color: string): L.DivIcon {
  const svgBus = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/></svg>`;
  return L.divIcon({
    className: "mju-tram-pin",
    html: `<div style="width:34px;height:34px;border-radius:9999px;background:${color};border:2.5px solid #FFFFFF;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,0.28);">${svgBus}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

function createTramStopIcon(
  stopNumber: number,
  color: string,
  isInterchange: boolean
): L.DivIcon {
  const size = isInterchange ? 24 : 20;
  const ring = isInterchange
    ? `box-shadow:0 0 0 2px #18181B, 0 2px 6px rgba(0,0,0,0.25);`
    : `box-shadow:0 1px 4px rgba(0,0,0,0.25);`;
  return L.divIcon({
    className: "mju-tram-stop-pin",
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:2px solid #FFFFFF;color:#FFFFFF;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;line-height:1;${ring}">${stopNumber}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function createOsmNearbyIcon(): L.DivIcon {
  return L.divIcon({
    className: "osm-nearby-pin",
    html: `<div style="width:22px;height:22px;border-radius:9999px;background:#0D9488;border:2px solid #FFFFFF;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.24);"><div style="width:6px;height:6px;border-radius:9999px;background:#FFFFFF;"></div></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function MapFlyController({
  target,
  routeBounds,
}: {
  target: BuildingLocation | undefined;
  routeBounds: [number, number][];
}) {
  const map = useMap();

  useEffect(() => {
    if (target) {
      map.flyTo([target.lat, target.lng], 17, { duration: 0.7 });
      return;
    }
    if (routeBounds.length > 1) {
      map.fitBounds(routeBounds, { padding: [22, 22] });
    }
  }, [map, target, routeBounds]);

  return null;
}

function statusBadgeStyle(status: string): string {
  if (status === "open") return "bg-emerald-100 text-[#006837]";
  if (status === "closing_soon") return "bg-amber-100 text-amber-900";
  if (status === "closed") return "bg-red-100 text-red-700";
  return "bg-[var(--paper-subtle)] text-[var(--ink-muted)]";
}

function aqiBadgeStyle(level: WorkspaceWeatherAndAir["aqiLevel"]): string {
  if (level === "good") return "bg-emerald-100 text-[#006837]";
  if (level === "moderate") return "bg-[var(--paper-subtle)] text-[var(--ink)]";
  if (level === "sensitive") return "bg-amber-100 text-amber-900";
  return "bg-red-100 text-red-700";
}

const NEARBY_OPTIONS: Array<{
  id: NearbyOsmCategory;
  label: { th: string; en: string; zh: string };
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "convenience",
    label: { th: "ร้านสะดวกซื้อ", en: "7-Eleven / Mart", zh: "便利店" },
    Icon: ShoppingBag,
  },
  {
    id: "pharmacy",
    label: { th: "ร้านยา/คลินิก", en: "Pharmacy", zh: "药店/诊所" },
    Icon: Cross,
  },
  {
    id: "atm",
    label: { th: "ธนาคาร/ATM", en: "ATM / Bank", zh: "银行/ATM" },
    Icon: Landmark,
  },
  {
    id: "cafe",
    label: { th: "คาเฟ่", en: "Cafe", zh: "咖啡厅" },
    Icon: Coffee,
  },
];

export default function CampusMap({ focusId }: { focusId?: string | null }) {
  const { workspaceId, workspaceConfig, scope, setScope, lang, ui } = useRole();
  const [locationsData, setLocationsData] = useState<LocationsData>(() =>
    getWorkspaceInitialLocations(workspaceId)
  );
  const [now, setNow] = useState<Date>(() => new Date());
  const [selectedCategory, setSelectedCategory] = useState<
    "all" | BuildingCategory
  >("all");
  const [selectedTramLine, setSelectedTramLine] = useState<"all" | TramLineId>(
    "all"
  );
  const [weather, setWeather] = useState<WorkspaceWeatherAndAir | null>(null);
  const [todayHoliday, setTodayHoliday] = useState<ThaiHoliday | null>(null);
  const [nearbyCategory, setNearbyCategory] =
    useState<NearbyOsmCategory | null>(null);
  const [nearbyPlaces, setNearbyPlaces] = useState<NearbyOsmPlace[]>([]);
  const [nearbySource, setNearbySource] = useState<
    "openstreetmap" | "fallback" | null
  >(null);
  const [nearbyLoading, setNearbyLoading] = useState(false);

  const initialFocus =
    focusId && locationsData.buildings.some((b) => b.id === focusId)
      ? focusId
      : null;
  const [selectedId, setSelectedId] = useState<string>(
    initialFocus ?? locationsData.buildings[0]?.id ?? ""
  );
  const [flyToId, setFlyToId] = useState<string | null>(initialFocus);
  const [tramTick, setTramTick] = useState(0);

  useEffect(() => {
    const fallbackData = getWorkspaceInitialLocations(workspaceId);
    setLocationsData(fallbackData);
    setSelectedCategory("all");
    setSelectedTramLine("all");
    setNearbyCategory(null);
    setNearbyPlaces([]);
    setNearbySource(null);
    setFlyToId(null);
    setSelectedId(fallbackData.buildings[0]?.id ?? "");

    fetch(`/api/locations?workspace=${encodeURIComponent(workspaceId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LocationsData | null) => {
        if (data?.buildings?.length) {
          setLocationsData(data);
        }
      })
      .catch(() => {
        // Keep static workspace fallback
      });

    fetch(`/api/open-data?workspace=${encodeURIComponent(workspaceId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: OpenDataApiPayload | null) => {
        if (data?.weather) setWeather(data.weather);
        setTodayHoliday(data?.todayHoliday ?? null);
      })
      .catch(() => {});
  }, [workspaceId]);

  const toggleNearbyCategory = async (cat: NearbyOsmCategory) => {
    if (nearbyCategory === cat) {
      setNearbyCategory(null);
      setNearbyPlaces([]);
      setNearbySource(null);
      return;
    }

    setNearbyCategory(cat);
    setNearbyLoading(true);
    try {
      const res = await fetch(
        `/api/open-data?workspace=${encodeURIComponent(workspaceId)}&nearby=${encodeURIComponent(cat)}`
      );
      if (res.ok) {
        const data = (await res.json()) as OpenDataApiPayload;
        if (data.weather) setWeather(data.weather);
        setNearbyPlaces(Array.isArray(data.nearbyPlaces) ? data.nearbyPlaces : []);
        setNearbySource(data.nearbySource ?? null);
      }
    } catch {
      setNearbyPlaces([]);
    } finally {
      setNearbyLoading(false);
    }
  };

  useEffect(() => {
    if (focusId && locationsData.buildings.some((b) => b.id === focusId)) {
      setSelectedId(focusId);
      setFlyToId(focusId);
      setSelectedCategory("all");
    }
  }, [focusId, locationsData.buildings]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setTramTick((prev) => prev + 1);
    }, 2500);
    const clockId = window.setInterval(() => {
      setNow(new Date());
    }, 60_000);

    return () => {
      window.clearInterval(intervalId);
      window.clearInterval(clockId);
    };
  }, []);

  const scopeBuildings = useMemo(() => {
    if (scope === "all") return locationsData.buildings;
    return locationsData.buildings.filter(
      (b) => (b.zone ?? "campus") === scope
    );
  }, [scope, locationsData.buildings]);

  useEffect(() => {
    setFlyToId(null);
  }, [scope]);

  useEffect(() => {
    if (selectedCategory === "all") return;
    const stillHasCat = scopeBuildings.some(
      (b) => b.category === selectedCategory
    );
    if (!stillHasCat) setSelectedCategory("all");
  }, [scopeBuildings, selectedCategory]);

  const filteredBuildings = useMemo(() => {
    if (selectedCategory === "all") return scopeBuildings;
    return scopeBuildings.filter((b) => b.category === selectedCategory);
  }, [selectedCategory, scopeBuildings]);

  const visibleCategoryFilters = useMemo(() => {
    const present = new Set(scopeBuildings.map((b) => b.category));
    return ui.map.categories.filter(
      (cat) => cat.id === "all" || present.has(cat.id as BuildingCategory)
    );
  }, [scopeBuildings, ui.map.categories]);

  const selectedBuilding = useMemo(
    () =>
      filteredBuildings.find((b) => b.id === selectedId) ??
      filteredBuildings[0],
    [selectedId, filteredBuildings]
  );

  const selectedStatus = useMemo(
    () =>
      selectedBuilding ? getLocationStatus(selectedBuilding, now, lang) : null,
    [selectedBuilding, now, lang]
  );

  const selectedDescription = useMemo(
    () =>
      selectedBuilding
        ? getLocalizedLocationDescription(selectedBuilding, lang)
        : undefined,
    [selectedBuilding, lang]
  );

  const flyTarget = useMemo(
    () =>
      flyToId
        ? locationsData.buildings.find((b) => b.id === flyToId)
        : undefined,
    [flyToId, locationsData.buildings]
  );

  const selectBuilding = (id: string) => {
    setSelectedId(id);
    setFlyToId(id);
  };

  const tramLines: TramLineDefinition[] = useMemo(
    () => locationsData.tramLines ?? [],
    [locationsData.tramLines]
  );

  const visibleTramLines = useMemo(() => {
    if (selectedTramLine === "all") return tramLines;
    return tramLines.filter((line) => line.id === selectedTramLine);
  }, [tramLines, selectedTramLine]);

  const multiTramStates = useMemo(
    () => getMultiLineTramStates(tramLines, tramTick, now, lang),
    [tramLines, tramTick, now, lang]
  );

  const visibleTramStates = useMemo(() => {
    if (selectedTramLine === "all") return multiTramStates;
    return multiTramStates.filter((s) => s.lineId === selectedTramLine);
  }, [multiTramStates, selectedTramLine]);

  // Legacy single-line fallback when a workspace has tramRoute without tramLines
  const legacyTramState = useMemo(() => {
    if (tramLines.length > 0) return null;
    if (locationsData.tramPath && locationsData.tramPath.length > 0) {
      return getRoadTramSimulationState(locationsData.tramPath, tramTick);
    }
    return getTramSimulationState(locationsData.tramRoute, tramTick, 3);
  }, [tramLines.length, tramTick, locationsData]);

  const osmNearbyIcon = useMemo(() => createOsmNearbyIcon(), []);
  const redTramIcon = useMemo(() => createTramIcon("#DC2626"), []);
  const blueTramIcon = useMemo(() => createTramIcon("#2563EB"), []);
  const fallbackTramIcon = useMemo(() => createTramIcon("#18181B"), []);

  const mapBoundsPoints = useMemo(() => {
    if (
      workspaceConfig.hasShuttleSimulation &&
      scope !== "external" &&
      visibleTramLines.length > 0
    ) {
      const pts: [number, number][] = [];
      for (const line of visibleTramLines) {
        for (const stop of line.stops) {
          pts.push([stop.lat, stop.lng]);
        }
      }
      if (pts.length > 1) return pts;
    }
    const pts = filteredBuildings.map(
      (b) => [b.lat, b.lng] as [number, number]
    );
    return pts;
  }, [workspaceConfig.hasShuttleSimulation, scope, visibleTramLines, filteredBuildings]);

  const showDualShuttle =
    workspaceConfig.hasShuttleSimulation &&
    tramLines.length > 0 &&
    scope !== "external";

  return (
    <div className="flex flex-col gap-3 p-4">
      {/* Scope Switcher */}
      <div
        role="group"
        aria-label={ui.map.scopeAriaLabel}
        className="grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--paper-subtle)] p-1"
      >
        {ui.scopeOptions.map((opt) => {
          const active = scope === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              data-testid={`scope-${opt.id}`}
              onClick={() => setScope(opt.id)}
              aria-pressed={active}
              className={`min-h-[40px] rounded-lg px-2 text-xs font-semibold transition ${
                active
                  ? "bg-[var(--cta-brand)] text-white shadow-sm"
                  : "text-[var(--ink-muted)] hover:bg-[var(--sheet)] hover:text-[var(--ink)]"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Live Open-Meteo Weather, PM2.5 & Thai Public Holiday Bar */}
      <section
        data-testid="open-data-weather-bar"
        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--rule)] bg-[var(--sheet)] px-3.5 py-2.5 text-xs"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)]">
            <CloudSun className="h-4 w-4 text-[var(--cta-brand)]" />
            <span className="font-numeric">
              {weather ? `${weather.temperatureC}°C` : "--°C"}
            </span>
            {weather && (
              <span className="font-normal text-[var(--ink-muted)]">
                {weather.conditionLabel[lang]}
              </span>
            )}
          </span>
          <span
            aria-hidden="true"
            className="h-3.5 w-px bg-[var(--rule-strong)]"
          />
          <span className="inline-flex items-center gap-1.5">
            <Wind className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            <span className="font-numeric font-semibold text-[var(--ink)]">
              PM2.5 {weather ? weather.pm25 : "--"}
            </span>
            {weather && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${aqiBadgeStyle(
                  weather.aqiLevel
                )}`}
              >
                {weather.aqiLabel[lang]}
              </span>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
          {todayHoliday ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-900">
              <Calendar className="h-3 w-3" />
              {getLocalizedHolidayName(todayHoliday, lang)}
            </span>
          ) : (
            <span>Open-Meteo · OpenStreetMap</span>
          )}
        </div>
      </section>

      {/* MJU Dual Electric Shuttle Card (Red Line 8 Stops + Blue Line 13 Stops + Real Timetable) */}
      {showDualShuttle && (
        <section
          data-testid="dual-tram-panel"
          className="space-y-3 rounded-2xl border border-[var(--rule)] bg-[var(--sheet)] p-3.5 shadow-[var(--shadow-rest)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[var(--ink)]">
              <Bus className="h-4 w-4 text-[var(--cta-brand)]" />
              <span>
                {lang === "en"
                  ? "MJU Electric Shuttle (Red & Blue Lines)"
                  : lang === "zh"
                    ? "梅州大学免费电动摆渡车（红线与蓝线）"
                    : "รถบริการไฟฟ้า ม.แม่โจ้ (2 สายจริง)"}
              </span>
            </div>
            <span className="font-numeric text-[11px] font-medium text-[var(--ink-muted)]">
              {lang === "en"
                ? "Free · 07:30–17:50"
                : lang === "zh"
                  ? "免费 · 07:30–17:50"
                  : "ฟรี · 07:30–17:50 น."}
            </span>
          </div>

          {/* 3-Button Line Filter */}
          <div
            role="group"
            aria-label={
              lang === "en"
                ? "Filter shuttle lines"
                : lang === "zh"
                  ? "筛选校车线路"
                  : "เลือกดูสายรถไฟฟ้า"
            }
            className="grid grid-cols-3 gap-1.5"
          >
            <button
              type="button"
              data-testid="tram-filter-all"
              aria-pressed={selectedTramLine === "all"}
              onClick={() => setSelectedTramLine("all")}
              className={`min-h-[40px] rounded-xl border px-1.5 text-[11px] font-semibold transition sm:px-2 sm:text-xs ${
                selectedTramLine === "all"
                  ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                  : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--paper-subtle)]"
              }`}
            >
              {lang === "en"
                ? "Both Lines"
                : lang === "zh"
                  ? "全部2线"
                  : "ทั้ง 2 สาย"}
            </button>
            <button
              type="button"
              data-testid="tram-filter-red"
              aria-pressed={selectedTramLine === "red"}
              onClick={() => setSelectedTramLine("red")}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border px-1.5 text-[11px] font-semibold transition sm:gap-1.5 sm:px-2 sm:text-xs ${
                selectedTramLine === "red"
                  ? "border-[#DC2626] bg-[#DC2626] text-white"
                  : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--paper-subtle)]"
              }`}
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor:
                    selectedTramLine === "red" ? "#FFFFFF" : "#DC2626",
                }}
              />
              <span>
                {lang === "en"
                  ? "Red (8)"
                  : lang === "zh"
                    ? "红线 (8)"
                    : "แดง (8)"}
              </span>
            </button>
            <button
              type="button"
              data-testid="tram-filter-blue"
              aria-pressed={selectedTramLine === "blue"}
              onClick={() => setSelectedTramLine("blue")}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border px-1.5 text-[11px] font-semibold transition sm:gap-1.5 sm:px-2 sm:text-xs ${
                selectedTramLine === "blue"
                  ? "border-[#2563EB] bg-[#2563EB] text-white"
                  : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--paper-subtle)]"
              }`}
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor:
                    selectedTramLine === "blue" ? "#FFFFFF" : "#2563EB",
                }}
              />
              <span>
                {lang === "en"
                  ? "Blue (13)"
                  : lang === "zh"
                    ? "蓝线 (13)"
                    : "น้ำเงิน (13)"}
              </span>
            </button>
          </div>

          {/* Compact Dual Timetable Cards (<= 3 Data Points Each) */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {visibleTramStates.map((st) => (
              <div
                key={st.lineId}
                className="rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-3 py-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: st.color }}
                    />
                    {st.lineName}
                  </span>
                  <span className="font-numeric text-[11px] font-semibold text-[var(--ink-muted)]">
                    {st.schedule.frequencyLabel}
                  </span>
                </div>
                <p
                  suppressHydrationWarning
                  className="font-numeric mt-1 text-xs font-semibold text-[var(--ink)]"
                >
                  {st.schedule.statusLabel}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[var(--ink-muted)]">
                  {lang === "en"
                    ? "Interchange: Wutthakat · Chutiwat"
                    : lang === "zh"
                      ? "换乘站：乌塔卡大楼 · 朱蒂瓦大楼"
                      : "เปลี่ยนสาย: อาคารวุฒากาศ · อาคารชูติวัตร"}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Leaflet Map */}
      <section className="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--sheet)] shadow-[var(--shadow-rest)]">
        <div className="h-[340px] w-full">
          <MapContainer
            center={
              flyTarget
                ? [flyTarget.lat, flyTarget.lng]
                : workspaceConfig.mapCenter
            }
            zoom={flyTarget ? 16 : workspaceConfig.mapZoom}
            scrollWheelZoom={true}
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapFlyController target={flyTarget} routeBounds={mapBoundsPoints} />

            {/* Dual Tram Routes (Red Line #DC2626 & Blue Line #2563EB) */}
            {showDualShuttle &&
              visibleTramLines.map((line) => {
                const rawPts =
                  line.path && line.path.length > 0 ? line.path : line.stops;
                const positions = [...rawPts, rawPts[0]]
                  .filter(Boolean)
                  .map((p) => [p.lat, p.lng] as [number, number]);

                return (
                  <React.Fragment key={line.id}>
                    {positions.length > 1 && (
                      <Polyline
                        positions={positions}
                        pathOptions={{
                          color: line.color,
                          weight: 4,
                          opacity: 0.85,
                          dashArray: line.id === "blue" ? "8 5" : undefined,
                        }}
                      />
                    )}
                    {line.stops.map((stop, idx) => {
                      const stopNum = stop.stopNumber ?? idx + 1;
                      const isInterchange = Boolean(
                        stop.interchangeWith && stop.interchangeWith.length > 0
                      );
                      return (
                        <Marker
                          key={`${line.id}-stop-${stopNum}`}
                          position={[stop.lat, stop.lng]}
                          icon={createTramStopIcon(
                            stopNum,
                            line.color,
                            isInterchange
                          )}
                          zIndexOffset={isInterchange ? 500 : 300}
                        >
                          <Popup>
                            <div className="min-w-[170px] space-y-1 text-xs">
                              <p
                                className="font-bold"
                                style={{ color: line.color }}
                              >
                                {getLocalizedTramLineName(line, lang)} ·{" "}
                                {lang === "en"
                                  ? `Stop ${stopNum}`
                                  : lang === "zh"
                                    ? `第 ${stopNum} 站`
                                    : `ป้ายที่ ${stopNum}`}
                              </p>
                              <p className="font-bold text-[var(--ink)]">
                                {getLocalizedTramStopName(stop, lang)}
                              </p>
                              {isInterchange && (
                                <p className="rounded bg-[var(--paper-subtle)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--ink)]">
                                  {lang === "en"
                                    ? "Interchange: Red ↔ Blue Line"
                                    : lang === "zh"
                                      ? "红蓝线换乘站"
                                      : "จุดเปลี่ยนสาย (สายสีแดง ↔ สายสีน้ำเงิน)"}
                                </p>
                              )}
                              <a
                                href={buildGoogleMapsCoordsUrl(
                                  stop.lat,
                                  stop.lng
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-block font-semibold text-[var(--cta-brand)] underline"
                              >
                                {ui.map.openGoogleMaps}
                              </a>
                            </div>
                          </Popup>
                        </Marker>
                      );
                    })}
                  </React.Fragment>
                );
              })}

            {/* Moving Live Shuttle Markers for Red & Blue Lines */}
            {showDualShuttle &&
              visibleTramStates.map((st) => (
                <Marker
                  key={`shuttle-${st.lineId}`}
                  position={[st.lat, st.lng]}
                  icon={
                    st.lineId === "red"
                      ? redTramIcon
                      : st.lineId === "blue"
                        ? blueTramIcon
                        : fallbackTramIcon
                  }
                  zIndexOffset={1000}
                >
                  <Popup>
                    <div className="min-w-[170px] space-y-1 text-xs">
                      <p className="font-bold" style={{ color: st.color }}>
                        {st.lineName} ({st.serviceHours})
                      </p>
                      <p className="font-semibold text-[var(--ink)]">
                        {st.schedule.statusLabel}
                      </p>
                      <p className="text-[var(--ink-muted)]">
                        {ui.map.nextStop}:{" "}
                        {getLocalizedTramStopName(st.nextStop, lang)}
                      </p>
                    </div>
                  </Popup>
                </Marker>
              ))}

            {/* Legacy single tram fallback (if any future workspace uses tramRoute only) */}
            {!showDualShuttle &&
              workspaceConfig.hasShuttleSimulation &&
              scope !== "external" &&
              legacyTramState && (
                <Marker
                  position={[legacyTramState.lat, legacyTramState.lng]}
                  icon={fallbackTramIcon}
                  zIndexOffset={1000}
                />
              )}

            {/* OpenStreetMap Nearby Essential POIs */}
            {nearbyPlaces.map((place) => (
              <Marker
                key={place.id}
                position={[place.lat, place.lng]}
                icon={osmNearbyIcon}
                zIndexOffset={400}
              >
                <Popup>
                  <div className="min-w-[170px] space-y-1 text-xs">
                    <p className="font-bold text-[var(--ink)]">{place.name}</p>
                    <p className="font-numeric text-[var(--ink-muted)]">
                      ~{place.distanceMeters} m · OpenStreetMap
                    </p>
                    {place.openHours && (
                      <p className="text-[var(--ink-muted)]">
                        {place.openHours}
                      </p>
                    )}
                    <a
                      href={buildGoogleMapsCoordsUrl(place.lat, place.lng)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block font-semibold text-[var(--cta-brand)] underline"
                    >
                      {ui.map.openGoogleMaps}
                    </a>
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* Workspace Verified Buildings / Landmarks */}
            {filteredBuildings.map((building) => (
              <Marker
                key={building.id}
                position={[building.lat, building.lng]}
                icon={createBuildingIcon(selectedBuilding?.id === building.id)}
                eventHandlers={{
                  click: () => selectBuilding(building.id),
                }}
              >
                <Popup>
                  <div className="min-w-[180px] space-y-1 text-xs">
                    <p className="font-bold text-[var(--ink)]">
                      {getLocalizedLocationName(building, lang)}
                    </p>
                    <p className="text-[var(--ink-muted)]">
                      {getLocalizedOpenHours(building, lang)}
                    </p>
                    <a
                      href={buildGoogleMapsCoordsUrl(
                        building.lat,
                        building.lng
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block font-semibold text-[var(--cta-brand)] underline"
                    >
                      {ui.map.openGoogleMaps}
                    </a>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </section>

      {/* OpenStreetMap Nearby Essentials Bar (Works across all 3 Workspaces) */}
      <section className="space-y-2 rounded-2xl border border-[var(--rule)] bg-[var(--sheet)] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[var(--ink)]">
            {lang === "en"
              ? "Nearby Essentials (OpenStreetMap)"
              : lang === "zh"
                ? "周边便民设施 (OpenStreetMap)"
                : "ค้นหาจุดบริการรอบตัว (OpenStreetMap)"}
          </p>
          {nearbyCategory && (
            <span className="font-numeric text-[11px] font-medium text-[var(--ink-muted)]">
              {nearbyLoading
                ? lang === "en"
                  ? "Loading..."
                  : lang === "zh"
                    ? "加载中..."
                    : "กำลังค้นหา..."
                : lang === "en"
                  ? `${nearbyPlaces.length} nearby (${nearbySource === "openstreetmap" ? "Live OSM" : "OSM Cache"})`
                  : lang === "zh"
                    ? `找到 ${nearbyPlaces.length} 处周边地点`
                    : `พบ ${nearbyPlaces.length} แห่งใกล้เคียง`}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {NEARBY_OPTIONS.map(({ id, label, Icon }) => {
            const active = nearbyCategory === id;
            return (
              <button
                key={id}
                type="button"
                data-testid={`osm-nearby-${id}`}
                aria-pressed={active}
                onClick={() => void toggleNearbyCategory(id)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                  active
                    ? "border-teal-700 bg-teal-700 text-white"
                    : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--paper-subtle)]"
                }`}
              >
                {active && nearbyLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Icon className="h-3.5 w-3.5" />
                )}
                <span>{label[lang]}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Building Detail Card */}
      {selectedBuilding && (
        <section className="rounded-2xl border border-[var(--rule-strong)] bg-[var(--sheet)] p-4 shadow-[var(--shadow-rest)]">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[var(--ink)]">
              {getLocalizedLocationName(selectedBuilding, lang)}
            </h2>
            {selectedStatus && (
              <span
                suppressHydrationWarning
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusBadgeStyle(
                  selectedStatus.status
                )}`}
              >
                {selectedStatus.statusLabel}
              </span>
            )}
          </div>
          {selectedBuilding.temporaryNotice && (
            <p className="mt-1.5 rounded-xl bg-[var(--paper-subtle)] px-3 py-1.5 text-xs font-medium text-amber-900">
              {ui.map.noticePrefix}: {selectedBuilding.temporaryNotice}
            </p>
          )}
          {selectedDescription && (
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              {selectedDescription}
            </p>
          )}
          <div className="mt-2.5 flex flex-wrap gap-3 text-xs text-[var(--ink)]">
            <span className="font-numeric inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-[var(--cta-brand)]" />
              {getLocalizedOpenHours(selectedBuilding, lang)}
            </span>
            <a
              href={`tel:${selectedBuilding.phone.replace(/[^0-9]/g, "")}`}
              className="font-numeric inline-flex items-center gap-1 font-semibold text-[var(--cta-brand)] underline"
            >
              <Phone className="h-3.5 w-3.5" />
              {selectedBuilding.phone}
            </a>
          </div>

          <a
            href={buildGoogleMapsCoordsUrl(
              selectedBuilding.lat,
              selectedBuilding.lng
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--cta-brand)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--cta-brand-hover)]"
          >
            <ExternalLink className="h-4 w-4" />
            <span>{ui.map.openGoogleMaps}</span>
          </a>
        </section>
      )}

      {/* Category Filter Chips */}
      <section className="flex gap-2 overflow-x-auto pb-1">
        {visibleCategoryFilters.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() =>
                setSelectedCategory(cat.id as "all" | BuildingCategory)
              }
              className={`min-h-[44px] shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-[var(--cta-brand)] text-white shadow-sm"
                  : "border border-[var(--rule)] bg-[var(--sheet)] text-[var(--ink)] hover:bg-[var(--paper-subtle)]"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </section>

      {/* Building Quick List */}
      <section data-testid="map-pin-list" className="space-y-2 pb-2">
        {filteredBuildings.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-[var(--rule)] bg-[var(--sheet)] p-6 text-center">
            <p className="text-sm font-medium text-[var(--ink-muted)]">
              {lang === "en"
                ? "No locations match this filter."
                : lang === "zh"
                  ? "当前筛选条件下暂无匹配地点。"
                  : "ไม่พบสถานที่ในหมวดหมู่ที่เลือก"}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setScope("all");
              }}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[var(--cta-brand)] px-4 text-xs font-semibold text-white transition hover:bg-[var(--cta-brand-hover)]"
            >
              {lang === "en"
                ? "Reset Filters"
                : lang === "zh"
                  ? "重置筛选"
                  : "ล้างตัวกรองทั้งหมด"}
            </button>
          </div>
        )}
        {filteredBuildings.map((b) => {
          const isSelected = selectedBuilding?.id === b.id;
          return (
            <button
              key={b.id}
              type="button"
              data-testid={`map-building-${b.id}`}
              onClick={() => selectBuilding(b.id)}
              className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition ${
                isSelected
                  ? "border-[var(--cta-brand)] bg-[var(--paper-subtle)]"
                  : "border-[var(--rule)] bg-[var(--sheet)] hover:bg-[var(--paper-subtle)]"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <MapPin
                  className={`h-4 w-4 shrink-0 ${
                    isSelected
                      ? "text-[var(--cta-brand)]"
                      : "text-[var(--ink-muted)]"
                  }`}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[var(--ink)]">
                    {getLocalizedLocationName(b, lang)}
                  </p>
                  <p className="font-numeric truncate text-[11px] text-[var(--ink-muted)]">
                    {getLocalizedOpenHours(b, lang)}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-xs font-semibold text-[var(--cta-brand)]">
                {ui.map.viewPin}
              </span>
            </button>
          );
        })}
      </section>
    </div>
  );
}
