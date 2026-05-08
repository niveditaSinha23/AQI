import { NextRequest, NextResponse } from "next/server";
import { readJson } from "@/lib/data/io";

type ForecastRow = {
  city: string;
  generatedAt: string;
  latestAqi: number;
  forecast7d: number;
  forecast30d: number;
  trend: "Worsening" | "Improving" | "Stable";
  confidence: number;
};

export async function GET(request: NextRequest) {
  const city = request.nextUrl.searchParams.get("city");
  const forecasts = await readJson<ForecastRow[]>("forecast.json", []);
  const match = forecasts.find((row) => row.city === city) ?? null;
  return NextResponse.json({ forecast: match });
}
