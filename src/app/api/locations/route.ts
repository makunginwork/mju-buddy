import { NextResponse } from "next/server";
import { getLocationsWithOverrides } from "@/lib/firestore-store";

export async function GET() {
  const data = await getLocationsWithOverrides();
  return NextResponse.json(data);
}
