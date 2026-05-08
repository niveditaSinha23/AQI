import { NextResponse } from "next/server";
import { readJson } from "@/lib/data/io";
import type { FeatureRow } from "@/lib/data/types";

export async function GET() {
  const features = await readJson<FeatureRow[]>("features.json", []);
  const cities = Array.from(new Set(features.map((row) => row.city))).sort();
  return NextResponse.json({ cities });
}
