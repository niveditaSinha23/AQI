import { NextResponse } from "next/server";
import { aqiCategory, pollutantToScore } from "@/lib/data/aqi";
import { readJson } from "@/lib/data/io";
import type { AirQualityRow } from "@/lib/data/types";

type StateAggregate = {
  state: string;
  averageAqi: number;
  cityCount: number;
  category: string;
};

export async function GET() {
  const latestRows = await readJson<AirQualityRow[]>("latest.json", []);

  const grouped = latestRows.reduce<Record<string, Array<{ city: string; aqi: number }>>>((acc, row) => {
    const state = row.state || "Unknown";
    const aqi = Math.max(
      pollutantToScore("pm25", row.pm25 ?? 0),
      pollutantToScore("pm10", row.pm10 ?? 0),
      pollutantToScore("no2", row.no2 ?? 0),
      pollutantToScore("so2", row.so2 ?? 0)
    );

    acc[state] ||= [];

    if (!acc[state].some((entry) => entry.city === row.city)) {
      acc[state].push({ city: row.city, aqi });
    }

    return acc;
  }, {});

  const states: StateAggregate[] = Object.entries(grouped)
    .map(([state, items]) => {
      const avg = items.reduce((sum, item) => sum + item.aqi, 0) / Math.max(items.length, 1);
      return {
        state,
        averageAqi: Number(avg.toFixed(1)),
        cityCount: items.length,
        category: aqiCategory(avg)
      };
    })
    .sort((a, b) => b.averageAqi - a.averageAqi);

  return NextResponse.json({ states });
}
