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
import locationsJson from "@/data/mju_locations.json";
import {
  buildGoogleMapsCoordsUrl,
  getRoadTramSimulationState,
  getTramSimulationState,
} from "@/lib/tram";
import type { BuildingCategory, BuildingLocation, LocationsData } from "@/types";

const locationsData = locationsJson as LocationsData;
const CAMPUS_CENTER: [number, number] = [18.8968, 99.0125];

const CATEGORY_FILTERS: Array<{
  id: "all" | BuildingCategory;
  label: string;
}> = [
  { id: "all", label: "ทั้งหมด" },
  { id: "office", label: "สำนักงาน/ทะเบียน" },
  { id: "academic", label: "คณะ/ตึกเรียน" },
  { id: "library", label: "หอสมุด" },
  { id: "food", label: "ศูนย์อาหาร" },
  { id: "health", label: "พยาบาล" },
  { id: "sports", label: "กีฬา" },
  { id: "event", label: "งานเกษตร/ประชุม" },
];

function createBuildingIcon(isSelected: boolean): L.DivIcon {
  const bg = isSelected ? "#FDB913" : "#006837";
  const border = isSelected ? "#0F172A" : "#FFFFFF";
  const text = isSelected ? "#0F172A" : "#FFFFFF";
  const size = isSelected ? 34 : 28;

  return L.divIcon({
    className: "mju-building-pin",
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:2.5px solid ${border};color:${text};display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;box-shadow:0 3px 8px rgba(0,0,0,0.28);">📍</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function createTramIcon(): L.DivIcon {
  return L.divIcon({
    className: "mju-tram-pin",
    html: `<div style="width:38px;height:38px;border-radius:9999px;background:#FDB913;border:3px solid #006837;color:#0F172A;display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 4px 12px rgba(0,104,55,0.45);">🚋</div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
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

export default function CampusMap({ focusId }: { focusId?: string | null }) {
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
    if (focusId && locationsData.buildings.some((b) => b.id === focusId)) {
      setSelectedId(focusId);
      setFlyToId(focusId);
      setSelectedCategory("all");
    }
  }, [focusId]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setTramTick((prev) => prev + 1);
    }, 2500);

    return () => window.clearInterval(intervalId);
  }, []);

  const filteredBuildings = useMemo(() => {
    if (selectedCategory === "all") return locationsData.buildings;
    return locationsData.buildings.filter(
      (b) => b.category === selectedCategory
    );
  }, [selectedCategory]);

  const selectedBuilding = useMemo(
    () =>
      locationsData.buildings.find((b) => b.id === selectedId) ??
      filteredBuildings[0],
    [selectedId, filteredBuildings]
  );

  const flyTarget = useMemo(
    () =>
      flyToId
        ? locationsData.buildings.find((b) => b.id === flyToId)
        : undefined,
    [flyToId]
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
  }, [tramTick]);

  const tramIcon = useMemo(() => createTramIcon(), []);
  const routePolyline = useMemo(() => {
    const source =
      locationsData.tramPath && locationsData.tramPath.length > 0
        ? locationsData.tramPath
        : locationsData.tramRoute;
    return [...source, source[0]]
      .filter(Boolean)
      .map((point) => [point.lat, point.lng] as [number, number]);
  }, []);

  return (
    <div className="flex flex-col gap-3 p-4">
      {/* Live NB-IoT Tram Telemetry Card */}
      <section className="rounded-2xl border border-emerald-200 bg-white p-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#006837]">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500"
            />
            <span>Live Simulation (True NB-IoT GPS Concept)</span>
          </div>
          <Bus className="h-4 w-4 text-[#006837]" />
        </div>

        {tramState && (
          <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#64748B]">
                {tramState.isAtStop ? "กำลังจอดรับ-ส่งที่" : "จุดจอดถัดไป"}
              </p>
              <p className="truncate text-sm font-bold text-[#0F172A]">
                {tramState.isAtStop
                  ? tramState.currentStop.stopName
                  : tramState.nextStop.stopName}
              </p>
            </div>
            <div className="shrink-0 rounded-lg bg-[#FDB913] px-2.5 py-1 text-xs font-bold text-[#0F172A]">
              {tramState.isAtStop
                ? "จอดรับผู้โดยสาร"
                : `ถึงในอีก ${tramState.etaMinutes} นาที`}
            </div>
          </div>
        )}
      </section>

      {/* Interactive Leaflet Map */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="h-[300px] w-full">
          <MapContainer
            center={
              flyTarget
                ? [flyTarget.lat, flyTarget.lng]
                : CAMPUS_CENTER
            }
            zoom={flyTarget ? 17 : 15}
            scrollWheelZoom={true}
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapFlyController target={flyTarget} routeBounds={routePolyline} />

            {/* Tram Route Loop */}
            {routePolyline.length > 1 && (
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

            {/* Tram Stops */}
            {locationsData.tramRoute.map((stop) => (
              <CircleMarker
                key={stop.stopName}
                center={[stop.lat, stop.lng]}
                radius={5}
                pathOptions={{
                  color: "#006837",
                  fillColor: "#FDB913",
                  fillOpacity: 1,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="text-xs font-semibold text-[#0F172A]">
                    ป้ายรถราง: {stop.stopName}
                  </div>
                </Popup>
              </CircleMarker>
            ))}

            {/* Animated Tram Marker */}
            {tramState && (
              <Marker
                position={[tramState.lat, tramState.lng]}
                icon={tramIcon}
                zIndexOffset={1000}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-bold text-[#006837]">
                      รถรางไฟฟ้าสวัสดิการ ม.แม่โจ้
                    </p>
                    <p className="mt-1">
                      ถัดไป: {tramState.nextStop.stopName} (~
                      {tramState.etaMinutes} นาที)
                    </p>
                  </div>
                </Popup>
              </Marker>
            )}

            {/* Campus Buildings */}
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
                    <p className="font-bold text-[#0F172A]">{building.name}</p>
                    <p className="text-[#64748B]">{building.openHours}</p>
                    <a
                      href={buildGoogleMapsCoordsUrl(
                        building.lat,
                        building.lng
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block font-semibold text-[#006837] underline"
                    >
                      เปิดนำทาง Google Maps →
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
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[#0F172A]">
              {selectedBuilding.name}
            </h2>
          </div>
          {selectedBuilding.description && (
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              {selectedBuilding.description}
            </p>
          )}
          <div className="mt-2.5 flex flex-wrap gap-3 text-xs text-[#0F172A]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-[#006837]" />
              {selectedBuilding.openHours}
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
            <span>นำทางด้วย Google Maps</span>
          </a>
        </section>
      )}

      {/* Category Filter Chips */}
      <section className="flex gap-2 overflow-x-auto pb-1">
        {CATEGORY_FILTERS.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`min-h-[44px] shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-[#006837] text-white shadow-sm"
                  : "border border-slate-200 bg-white text-[#0F172A] hover:bg-slate-50"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </section>

      {/* Building Quick List */}
      <section className="space-y-2 pb-2">
        {filteredBuildings.map((b) => {
          const isSelected = selectedBuilding?.id === b.id;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => selectBuilding(b.id)}
              className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition ${
                isSelected
                  ? "border-[#006837] bg-emerald-50/70"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <MapPin
                  className={`h-4 w-4 shrink-0 ${
                    isSelected ? "text-[#006837]" : "text-[#64748B]"
                  }`}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#0F172A]">
                    {b.name}
                  </p>
                  <p className="truncate text-[11px] text-[#64748B]">
                    {b.openHours}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-xs font-semibold text-[#006837]">
                ดูหมุด
              </span>
            </button>
          );
        })}
      </section>
    </div>
  );
}
