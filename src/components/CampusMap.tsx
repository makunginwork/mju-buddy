"use client";

import React, { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import { Bus, Clock, ExternalLink, MapPin, Phone } from "lucide-react";
import { useRole } from "@/context/RoleContext";
import { getWorkspaceInitialLocations } from "@/lib/workspaces";
import {
  getLocalizedLocationDescription,
  getLocalizedLocationName,
  getLocalizedOpenHours,
  getLocalizedTramStopName,
  getLocationStatus,
} from "@/lib/time-aware";
import {
  buildGoogleMapsCoordsUrl,
  getRoadTramSimulationState,
  getTramSimulationState,
} from "@/lib/tram";
import type { BuildingCategory, BuildingLocation, LocationsData } from "@/types";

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

function createTramIcon(): L.DivIcon {
  const svgBus = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/></svg>`;
  return L.divIcon({
    className: "mju-tram-pin",
    html: `<div style="width:36px;height:36px;border-radius:9999px;background:#18181B;border:2.5px solid #FFFFFF;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,0.28);">${svgBus}</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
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
  return "bg-slate-100 text-[var(--ink-muted)]";
}

export default function CampusMap({ focusId }: { focusId?: string | null }) {
  const { workspaceId, workspaceConfig, scope, setScope, lang, ui } = useRole();
  const [locationsData, setLocationsData] = useState<LocationsData>(() =>
    getWorkspaceInitialLocations(workspaceId)
  );
  const [now, setNow] = useState<Date>(() => new Date());
  const [selectedCategory, setSelectedCategory] = useState<
    "all" | BuildingCategory
  >("all");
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
  }, [workspaceId]);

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

  const tramState = useMemo(() => {
    if (locationsData.tramPath && locationsData.tramPath.length > 0) {
      return getRoadTramSimulationState(locationsData.tramPath, tramTick);
    }
    return getTramSimulationState(locationsData.tramRoute, tramTick, 3);
  }, [tramTick, locationsData]);

  const resolveLocalizedStopName = (
    stopIndex: number,
    fallbackStopName: string
  ): string => {
    const routeStop =
      locationsData.tramRoute[stopIndex] ??
      locationsData.tramRoute.find((s) => s.stopName === fallbackStopName);
    return routeStop
      ? getLocalizedTramStopName(routeStop, lang)
      : fallbackStopName;
  };

  const tramIcon = useMemo(() => createTramIcon(), []);
  const routePolyline = useMemo(() => {
    const source =
      locationsData.tramPath && locationsData.tramPath.length > 0
        ? locationsData.tramPath
        : locationsData.tramRoute;
    return [...source, source[0]]
      .filter(Boolean)
      .map((point) => [point.lat, point.lng] as [number, number]);
  }, [locationsData]);

  const mapBoundsPoints = useMemo(() => {
    if (scope === "campus" && routePolyline.length > 1) {
      return routePolyline;
    }
    const pts = filteredBuildings.map((b) => [b.lat, b.lng] as [number, number]);
    return pts.length > 1 ? pts : routePolyline;
  }, [scope, routePolyline, filteredBuildings]);

  return (
    <div className="flex flex-col gap-3 p-4">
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
              className={`min-h-[36px] rounded-lg px-2 text-xs font-semibold transition ${
                active
                  ? "bg-[#006837] text-white shadow-sm"
                  : "text-[#475569] hover:bg-white/70"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-amber-200 bg-[var(--paper-subtle)]/80 px-3 py-2 text-[11px] font-medium text-amber-900">
        {ui.map.pilotBanner}
      </div>

      {/* Live Shuttle Telemetry Card (only in workspaces with shuttle routes) */}
      {workspaceConfig.hasShuttleSimulation &&
        locationsData.tramRoute.length > 0 &&
        scope !== "external" && (
        <section className="rounded-2xl border border-[var(--rule)] bg-white p-3.5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#006837]">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500"
              />
              <span>{ui.map.liveSimTitle}</span>
            </div>
            <Bus className="h-4 w-4 text-[#006837]" />
          </div>

          {tramState && (
            <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                  {tramState.isAtStop ? ui.map.atStop : ui.map.nextStop}
                </p>
                <p className="truncate text-sm font-bold text-[var(--ink)]">
                  {tramState.isAtStop
                    ? resolveLocalizedStopName(
                        tramState.currentStopIndex,
                        tramState.currentStop.stopName
                      )
                    : resolveLocalizedStopName(
                        tramState.nextStopIndex,
                        tramState.nextStop.stopName
                      )}
                </p>
              </div>
              <div className="shrink-0 rounded-lg bg-[var(--ink)] text-white px-2.5 py-1 text-xs font-bold text-[var(--ink)]">
                {tramState.isAtStop
                  ? ui.map.boarding
                  : `${ui.map.etaPrefix}${tramState.etaMinutes}${ui.map.etaSuffix}`}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Interactive Leaflet Map */}
      <section className="overflow-hidden rounded-2xl border border-[var(--rule)] bg-white shadow-sm">
        <div className="h-[300px] w-full">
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

            {scope !== "external" && routePolyline.length > 1 && (
              <Polyline
                positions={routePolyline}
                pathOptions={{
                  color: "#006837",
                  weight: 4,
                  dashArray: "8 6",
                  opacity: 0.85,
                }}
              />
            )}

            {scope !== "external" &&
              locationsData.tramRoute.map((stop) => (
                <CircleMarker
                  key={stop.stopName}
                  center={[stop.lat, stop.lng]}
                  radius={5}
                  pathOptions={{
                    color: "#006837",
                    fillColor: "#FFFFFF",
                    fillOpacity: 1,
                    weight: 2,
                  }}
                >
                  <Popup>
                    <div className="text-xs font-semibold text-[var(--ink)]">
                      {getLocalizedTramStopName(stop, lang)}
                    </div>
                  </Popup>
                </CircleMarker>
              ))}

            {scope !== "external" && tramState && (
              <Marker
                position={[tramState.lat, tramState.lng]}
                icon={tramIcon}
                zIndexOffset={1000}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-bold text-[#006837]">
                      {ui.map.tramMarkerTitle}
                    </p>
                    <p className="mt-1">
                      {resolveLocalizedStopName(
                        tramState.nextStopIndex,
                        tramState.nextStop.stopName
                      )}{" "}
                      ({tramState.etaMinutes} {ui.map.minShort})
                    </p>
                  </div>
                </Popup>
              </Marker>
            )}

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
                      className="mt-1 inline-block font-semibold text-[#006837] underline"
                    >
                      {ui.map.openGoogleMaps} →
                    </a>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </section>

      {/* Selected Building Detail Card */}
      {selectedBuilding && (
        <section className="rounded-2xl border-2 border-[#006837]/25 bg-white p-4 shadow-sm">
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
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-[#006837]" />
              {getLocalizedOpenHours(selectedBuilding, lang)}
            </span>
            <a
              href={`tel:${selectedBuilding.phone.replace(/[^0-9]/g, "")}`}
              className="inline-flex items-center gap-1 font-semibold text-[#006837] underline"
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
            className="mt-3 flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#006837] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#00522B]"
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
                  ? "bg-[#006837] text-white shadow-sm"
                  : "border border-[var(--rule)] bg-white text-[var(--ink)] hover:bg-slate-50"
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
                  ? "border-[#006837] bg-[var(--paper-subtle)]"
                  : "border-[var(--rule)] bg-white hover:bg-slate-50"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <MapPin
                  className={`h-4 w-4 shrink-0 ${
                    isSelected ? "text-[#006837]" : "text-[var(--ink-muted)]"
                  }`}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[var(--ink)]">
                    {getLocalizedLocationName(b, lang)}
                  </p>
                  <p className="truncate text-[11px] text-[var(--ink-muted)]">
                    {getLocalizedOpenHours(b, lang)}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-xs font-semibold text-[#006837]">
                {ui.map.viewPin}
              </span>
            </button>
          );
        })}
      </section>
    </div>
  );
}
