import { NextResponse } from "next/server";
import { getClientIp, SlidingWindowRateLimiter } from "@/lib/cache-ratelimit";
import {
  fetchNearbyOsmPlaces,
  fetchWorkspaceWeatherAndAir,
  isValidNearbyCategory,
} from "@/lib/open-data";
import {
  getThaiHolidayOnDate,
  getUpcomingThaiHolidays,
} from "@/lib/time-aware";
import { resolveWorkspaceId } from "@/lib/workspaces";

const openDataRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 60,
  windowMs: 60 * 1000,
});

export async function GET(request: Request) {
  const clientIp = getClientIp(request);
  const limit = openDataRateLimiter.check(`open-data:${clientIp}`);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  const url = new URL(request.url);
  const workspaceId = resolveWorkspaceId(
    url.searchParams.get("workspace"),
    "thailand_public"
  );
  const nearbyParam = url.searchParams.get("nearby");
  const nearbyCategory = isValidNearbyCategory(nearbyParam)
    ? nearbyParam
    : null;

  const now = new Date();
  const [weather, nearbyResult] = await Promise.all([
    fetchWorkspaceWeatherAndAir(workspaceId),
    nearbyCategory
      ? fetchNearbyOsmPlaces(workspaceId, nearbyCategory)
      : Promise.resolve(null),
  ]);

  const todayHoliday = getThaiHolidayOnDate(now);
  const upcomingHolidays = getUpcomingThaiHolidays(now, 3);

  return NextResponse.json({
    workspaceId,
    weather,
    todayHoliday,
    upcomingHolidays,
    nearbyCategory,
    nearbySource: nearbyResult?.source ?? null,
    nearbyPlaces: nearbyResult?.places ?? [],
    updatedAt: now.toISOString(),
  });
}
