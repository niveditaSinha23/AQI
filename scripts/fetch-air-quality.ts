import { writeJson } from "../src/lib/data/io";
import type { AirQualityRow } from "../src/lib/data/types";

const TOP_CITIES = [
  "Delhi",
  "Mumbai",
  "Kolkata",
  "Chennai",
  "Bengaluru",
  "Hyderabad",
  "Ahmedabad",
  "Pune",
  "Jaipur",
  "Lucknow"
];

function seededNoise(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function generateFallbackDataset(): AirQualityRow[] {
  const rows: AirQualityRow[] = [];
  const now = new Date();

  TOP_CITIES.forEach((city, cityIdx) => {
    for (let day = 90; day >= 0; day -= 1) {
      const date = new Date(now);
      date.setDate(now.getDate() - day);

      const seasonalBoost = [11, 0, 1].includes(date.getMonth()) ? 1.2 : 0.95;
      const base = 45 + cityIdx * 4;
      const n = seededNoise(cityIdx * 100 + day * 7);
      const pm25 = Math.max(15, Math.round((base + n * 70) * seasonalBoost));
      const pm10 = Math.max(30, Math.round((base + n * 85) * seasonalBoost));
      const no2 = Math.max(10, Math.round((18 + n * 45) * seasonalBoost));
      const so2 = Math.max(8, Math.round((10 + n * 25) * seasonalBoost));

      rows.push({
        city,
        state: "India",
        station: `${city} Central`,
        timestamp: date.toISOString(),
        pm25,
        pm10,
        no2,
        so2
      });
    }
  });

  return rows;
}

function safeNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

async function fetchRemoteData(): Promise<AirQualityRow[] | null> {
  const apiUrl = process.env.AIR_QUALITY_API_URL;
  if (!apiUrl) return null;

  const response = await fetch(apiUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch dataset: ${response.status}`);
  }

  const payload = (await response.json()) as { records?: Array<Record<string, unknown>> };
  if (!payload.records?.length) return null;

  const rows = payload.records
    .map((record) => ({
      city: String(record.city ?? record.City ?? "").trim(),
      station: String(record.location ?? record.station ?? "Unknown Station").trim(),
      state: String(record.state ?? "India").trim(),
      timestamp: String(record.timestamp ?? record.date ?? record.from_date ?? new Date().toISOString()),
      pm25: safeNumber(record.pm2_5 ?? record.pm25),
      pm10: safeNumber(record.pm10),
      no2: safeNumber(record.no2),
      so2: safeNumber(record.so2)
    }))
    .filter((row) => row.city && TOP_CITIES.includes(row.city))
    .filter((row) => row.pm25 !== null || row.pm10 !== null || row.no2 !== null || row.so2 !== null);

  return rows.length > 0 ? rows : null;
}

async function main() {
  let rows: AirQualityRow[];

  try {
    const remote = await fetchRemoteData();
    rows = remote ?? generateFallbackDataset();
  } catch {
    rows = generateFallbackDataset();
  }

  await writeJson("raw-air-quality.json", rows);
  console.log(`Saved ${rows.length} records to public/data/raw-air-quality.json`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
