import { readJson, writeJson } from "../src/lib/data/io";
import { aqiCategory, pollutantToScore } from "../src/lib/data/aqi";
import type { AirQualityRow, FeatureRow } from "../src/lib/data/types";

type CitySeries = Record<string, AirQualityRow[]>;

function average(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function percentChange(current: number, previous: number): number {
  if (!previous) return 0;
  return ((current - previous) / previous) * 100;
}

function valueOrZero(value: number | null): number {
  return value ?? 0;
}

function groupByCity(rows: AirQualityRow[]): CitySeries {
  return rows.reduce<CitySeries>((acc, row) => {
    if (!acc[row.city]) acc[row.city] = [];
    acc[row.city].push(row);
    return acc;
  }, {});
}

function toFeatureRows(rows: AirQualityRow[]): FeatureRow[] {
  const grouped = groupByCity(rows);
  const features: FeatureRow[] = [];

  Object.entries(grouped).forEach(([city, series]) => {
    const sorted = [...series].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    sorted.forEach((row, idx) => {
      if (idx < 7 || idx >= sorted.length - 1) return;

      const prev = sorted[idx - 1];
      const next = sorted[idx + 1];
      const window = sorted.slice(idx - 7, idx);

      const pm25 = valueOrZero(row.pm25);
      const pm10 = valueOrZero(row.pm10);
      const no2 = valueOrZero(row.no2);
      const so2 = valueOrZero(row.so2);

      const score = Math.max(
        pollutantToScore("pm25", pm25),
        pollutantToScore("pm10", pm10),
        pollutantToScore("no2", no2),
        pollutantToScore("so2", so2)
      );

      const nextScore = Math.max(
        pollutantToScore("pm25", valueOrZero(next.pm25)),
        pollutantToScore("pm10", valueOrZero(next.pm10)),
        pollutantToScore("no2", valueOrZero(next.no2)),
        pollutantToScore("so2", valueOrZero(next.so2))
      );

      features.push({
        city,
        timestamp: row.timestamp,
        aqiScore: score,
        aqiCategory: aqiCategory(score),
        pm25,
        pm10,
        no2,
        so2,
        pm25DeltaPct: Number(percentChange(pm25, valueOrZero(prev.pm25)).toFixed(2)),
        pm10DeltaPct: Number(percentChange(pm10, valueOrZero(prev.pm10)).toFixed(2)),
        no2DeltaPct: Number(percentChange(no2, valueOrZero(prev.no2)).toFixed(2)),
        so2DeltaPct: Number(percentChange(so2, valueOrZero(prev.so2)).toFixed(2)),
        trend7d: Number(
          (
            score -
            average(
              window.map((item) =>
                Math.max(
                  pollutantToScore("pm25", valueOrZero(item.pm25)),
                  pollutantToScore("pm10", valueOrZero(item.pm10)),
                  pollutantToScore("no2", valueOrZero(item.no2)),
                  pollutantToScore("so2", valueOrZero(item.so2))
                )
              )
            )
          ).toFixed(2)
        ),
        deteriorationLabel: nextScore > score ? 1 : 0
      });
    });
  });

  return features;
}

async function main() {
  const raw = await readJson<AirQualityRow[]>("raw-air-quality.json", []);
  if (!raw.length) {
    throw new Error("No raw dataset found. Run npm run fetch-data first.");
  }

  const features = toFeatureRows(raw);
  await writeJson("features.json", features);

  const latestByCity = Object.values(
    raw.reduce<Record<string, AirQualityRow>>((acc, row) => {
      const prev = acc[row.city];
      if (!prev || new Date(row.timestamp) > new Date(prev.timestamp)) {
        acc[row.city] = row;
      }
      return acc;
    }, {})
  );

  await writeJson("latest.json", latestByCity);
  console.log(`Prepared ${features.length} feature rows and ${latestByCity.length} latest rows.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
