import { promises as fs } from "fs";
import path from "path";

const dataDir = path.join(process.cwd(), "public", "data");
const TOP_CITIES = ["Delhi", "Mumbai", "Kolkata", "Chennai", "Bengaluru", "Hyderabad", "Ahmedabad", "Pune", "Jaipur", "Lucknow"];
const CITY_STATE_MAP = {
  Delhi: "Delhi",
  Mumbai: "Maharashtra",
  Kolkata: "West Bengal",
  Chennai: "Tamil Nadu",
  Bengaluru: "Karnataka",
  Hyderabad: "Telangana",
  Ahmedabad: "Gujarat",
  Pune: "Maharashtra",
  Jaipur: "Rajasthan",
  Lucknow: "Uttar Pradesh"
};

const writeJson = async (filename, payload) => {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(path.join(dataDir, filename), JSON.stringify(payload, null, 2), "utf8");
};

const seededNoise = (seed) => {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
};

function generateFallbackDataset() {
  const rows = [];
  const now = new Date();
  const DAYS_BACK = 365 * 5;

  TOP_CITIES.forEach((city, cityIdx) => {
    for (let day = DAYS_BACK; day >= 0; day -= 1) {
      const date = new Date(now);
      date.setDate(now.getDate() - day);
      const seasonalBoost = [11, 0, 1].includes(date.getMonth()) ? 1.2 : 0.95;
      const base = 45 + cityIdx * 4;
      const n = seededNoise(cityIdx * 100 + day * 7);

      rows.push({
        city,
        state: CITY_STATE_MAP[city] ?? "India",
        station: `${city} Central`,
        timestamp: date.toISOString(),
        pm25: Math.max(15, Math.round((base + n * 70) * seasonalBoost)),
        pm10: Math.max(30, Math.round((base + n * 85) * seasonalBoost)),
        no2: Math.max(10, Math.round((18 + n * 45) * seasonalBoost)),
        so2: Math.max(8, Math.round((10 + n * 25) * seasonalBoost))
      });
    }
  });

  return rows;
}

const safeNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

async function fetchRemoteData() {
  const apiUrl = process.env.AIR_QUALITY_API_URL;
  if (!apiUrl) return null;

  const response = await fetch(apiUrl);
  if (!response.ok) throw new Error(`Failed to fetch dataset: ${response.status}`);

  const payload = await response.json();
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

  return rows.length ? rows : null;
}

const main = async () => {
  let rows;
  try {
    rows = (await fetchRemoteData()) ?? generateFallbackDataset();
  } catch {
    rows = generateFallbackDataset();
  }

  await writeJson("raw-air-quality.json", rows);
  console.log(`Saved ${rows.length} records to public/data/raw-air-quality.json`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
