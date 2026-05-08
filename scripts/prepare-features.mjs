import { promises as fs } from "fs";
import path from "path";

const dataDir = path.join(process.cwd(), "public", "data");

const readJson = async (filename, fallback) => {
  try {
    const content = await fs.readFile(path.join(dataDir, filename), "utf8");
    return JSON.parse(content);
  } catch {
    return fallback;
  }
};

const writeJson = async (filename, payload) => {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(path.join(dataDir, filename), JSON.stringify(payload, null, 2), "utf8");
};

const concentrationBreakpoints = {
  pm25: [0, 30, 60, 90, 120, 250, Infinity],
  pm10: [0, 50, 100, 250, 350, 430, Infinity],
  no2: [0, 40, 80, 180, 280, 400, Infinity],
  so2: [0, 40, 80, 380, 800, 1600, Infinity]
};
const indexBreakpoints = [0, 50, 100, 200, 300, 400, 500];

const pollutantToScore = (pollutant, value) => {
  const safeValue = Math.max(0, value);
  const bands = concentrationBreakpoints[pollutant];

  for (let i = 1; i < bands.length; i += 1) {
    const cLow = bands[i - 1];
    const cHigh = bands[i];
    if (safeValue <= cHigh) {
      const iLow = indexBreakpoints[i - 1];
      const iHigh = indexBreakpoints[i];
      if (!Number.isFinite(cHigh)) return iHigh;

      return Number((iLow + ((safeValue - cLow) / (cHigh - cLow)) * (iHigh - iLow)).toFixed(2));
    }
  }

  return 500;
};

const aqiCategory = (score) => {
  if (score <= 50) return "Good";
  if (score <= 100) return "Satisfactory";
  if (score <= 200) return "Moderately Polluted";
  if (score <= 300) return "Poor";
  if (score <= 400) return "Very Poor";
  return "Severe";
};

const average = (values) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);
const valueOrZero = (value) => value ?? 0;
const pctChange = (cur, prev) => (prev ? ((cur - prev) / prev) * 100 : 0);

const main = async () => {
  const raw = await readJson("raw-air-quality.json", []);
  if (!raw.length) throw new Error("No raw dataset found. Run npm run fetch-data first.");

  const grouped = raw.reduce((acc, row) => {
    acc[row.city] ||= [];
    acc[row.city].push(row);
    return acc;
  }, {});

  const features = [];
  for (const [city, series] of Object.entries(grouped)) {
    const sorted = [...series].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    sorted.forEach((row, idx) => {
      if (idx < 7 || idx >= sorted.length - 1) return;
      const prev = sorted[idx - 1];
      const next = sorted[idx + 1];
      const window = sorted.slice(idx - 7, idx);

      const pm25 = valueOrZero(row.pm25);
      const pm10 = valueOrZero(row.pm10);
      const no2 = valueOrZero(row.no2);
      const so2 = valueOrZero(row.so2);

      const score = Math.max(pollutantToScore("pm25", pm25), pollutantToScore("pm10", pm10), pollutantToScore("no2", no2), pollutantToScore("so2", so2));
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
        pm25DeltaPct: Number(pctChange(pm25, valueOrZero(prev.pm25)).toFixed(2)),
        pm10DeltaPct: Number(pctChange(pm10, valueOrZero(prev.pm10)).toFixed(2)),
        no2DeltaPct: Number(pctChange(no2, valueOrZero(prev.no2)).toFixed(2)),
        so2DeltaPct: Number(pctChange(so2, valueOrZero(prev.so2)).toFixed(2)),
        trend7d: Number((score - average(window.map((item) => Math.max(pollutantToScore("pm25", valueOrZero(item.pm25)), pollutantToScore("pm10", valueOrZero(item.pm10)), pollutantToScore("no2", valueOrZero(item.no2)), pollutantToScore("so2", valueOrZero(item.so2)))))).toFixed(2)),
        deteriorationLabel: nextScore > score ? 1 : 0
      });
    });
  }

  await writeJson("features.json", features);

  const latestByCity = Object.values(raw.reduce((acc, row) => {
    if (!acc[row.city] || new Date(row.timestamp) > new Date(acc[row.city].timestamp)) acc[row.city] = row;
    return acc;
  }, {}));

  await writeJson("latest.json", latestByCity);
  console.log(`Prepared ${features.length} feature rows and ${latestByCity.length} latest rows.`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
