import { NextRequest, NextResponse } from "next/server";
import { readJson } from "@/lib/data/io";
import type { FeatureRow, ModelPrediction } from "@/lib/data/types";

export async function GET(request: NextRequest) {
  const city = request.nextUrl.searchParams.get("city");
  const rangeParam = request.nextUrl.searchParams.get("range") ?? "30d";
  const rangeByDays: Record<string, number> = {
    "30d": 30,
    "1y": 365,
    "5y": 365 * 5
  };
  const dayLimit = rangeByDays[rangeParam] ?? 30;

  const features = await readJson<FeatureRow[]>("features.json", []);
  const insights = await readJson<ModelPrediction[]>("insights.json", []);

  const cityFeatures = features.filter((row) => !city || row.city === city);
  const cityInsights = insights.filter((row) => !city || row.city === city);

  const latestFeature = cityFeatures.at(-1);
  const latestInsight = cityInsights.at(-1);

  return NextResponse.json({
    points: cityFeatures.slice(-dayLimit).map((row) => ({ timestamp: row.timestamp, aqiScore: row.aqiScore })),
    latestFeature,
    latestInsight
  });
}
