import { NextRequest, NextResponse } from "next/server";
import { readJson } from "@/lib/data/io";

type AnomalyRow = {
  city: string;
  timestamp: string;
  aqiScore: number;
  zScore: number;
  severity: "High" | "Medium";
  direction: "Spike" | "Drop";
};

export async function GET(request: NextRequest) {
  const city = request.nextUrl.searchParams.get("city");
  const anomalies = await readJson<AnomalyRow[]>("anomalies.json", []);
  const filtered = anomalies
    .filter((row) => !city || row.city === city)
    .slice(0, 12);

  return NextResponse.json({ anomalies: filtered });
}
