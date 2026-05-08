import { promises as fs } from "fs";
import path from "path";
import { RandomForestClassifier } from "ml-random-forest";

const dataDir = path.join(process.cwd(), "public", "data");
const featureKeys = ["pm25", "pm10", "no2", "so2", "pm25DeltaPct", "pm10DeltaPct", "no2DeltaPct", "so2DeltaPct", "trend7d"];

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

const featureLabel = {
  pm25: "PM2.5",
  pm10: "PM10",
  no2: "NO2",
  so2: "SO2",
  pm25DeltaPct: "PM2.5 day-over-day change",
  pm10DeltaPct: "PM10 day-over-day change",
  no2DeltaPct: "NO2 day-over-day change",
  so2DeltaPct: "SO2 day-over-day change",
  trend7d: "AQI trend vs 7-day average"
};

const reasonText = (feature, value) => {
  const label = featureLabel[feature] ?? feature;
  if (feature.endsWith("DeltaPct")) return `${label} is ${value >= 0 ? "+" : ""}${value.toFixed(1)}%, indicating a sharp pollutant movement.`;
  if (feature === "trend7d") return `AQI is ${value >= 0 ? "+" : ""}${value.toFixed(1)} points versus the 7-day baseline, signaling trend deterioration.`;
  return `${label} is elevated at ${value.toFixed(1)}, contributing to risk.`;
};

const stdDev = (values) => {
  if (!values.length) return 0;
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
};

const buildForecasts = (rows) => {
  const grouped = rows.reduce((acc, row) => {
    acc[row.city] ||= [];
    acc[row.city].push(row);
    return acc;
  }, {});

  return Object.entries(grouped).map(([city, series]) => {
    const sorted = [...series].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    const last30 = sorted.slice(-30);
    const latest = sorted.at(-1);
    const slope = last30.length > 1 ? (last30.at(-1).aqiScore - last30[0].aqiScore) / (last30.length - 1) : 0;
    const volatility = stdDev(last30.map((item) => item.aqiScore));
    const forecast7 = Math.max(0, Math.min(500, Math.round((latest?.aqiScore ?? 0) + slope * 7)));
    const forecast30 = Math.max(0, Math.min(500, Math.round((latest?.aqiScore ?? 0) + slope * 30)));
    const trend = slope >= 1 ? "Worsening" : slope <= -1 ? "Improving" : "Stable";

    return {
      city,
      generatedAt: new Date().toISOString(),
      latestAqi: latest?.aqiScore ?? 0,
      forecast7d: forecast7,
      forecast30d: forecast30,
      trend,
      confidence: Number(Math.max(0.5, Math.min(0.95, 0.9 - volatility / 250)).toFixed(2))
    };
  });
};

const buildAnomalies = (rows) => {
  const grouped = rows.reduce((acc, row) => {
    acc[row.city] ||= [];
    acc[row.city].push(row);
    return acc;
  }, {});

  const anomalies = [];

  Object.entries(grouped).forEach(([city, series]) => {
    const sorted = [...series].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    const recent = sorted.slice(-120);
    const values = recent.map((item) => item.aqiScore);
    const mean = values.reduce((sum, v) => sum + v, 0) / Math.max(values.length, 1);
    const sigma = stdDev(values) || 1;

    recent.forEach((row) => {
      const zScore = (row.aqiScore - mean) / sigma;
      if (Math.abs(zScore) >= 2) {
        anomalies.push({
          city,
          timestamp: row.timestamp,
          aqiScore: row.aqiScore,
          zScore: Number(zScore.toFixed(2)),
          severity: Math.abs(zScore) >= 3 ? "High" : "Medium",
          direction: zScore > 0 ? "Spike" : "Drop"
        });
      }
    });
  });

  return anomalies.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
};

const main = async () => {
  const rows = await readJson("features.json", []);
  if (!rows.length) throw new Error("No feature data found. Run npm run prepare-features first.");

  const maxTrainRows = 6000;
  const step = Math.max(1, Math.ceil(rows.length / maxTrainRows));
  const trainingRows = rows.filter((_, index) => index % step === 0);

  const X = trainingRows.map((row) => featureKeys.map((key) => row[key]));
  const y = trainingRows.map((row) => row.deteriorationLabel);

  const model = new RandomForestClassifier({ nEstimators: 40, maxFeatures: Math.sqrt(featureKeys.length), replacement: true, seed: 42 });
  model.train(X, y);

  const scoredX = rows.map((row) => featureKeys.map((key) => row[key]));
  const predicted = model.predict(scoredX);
  const insights = rows.map((row, idx) => {
    const scored = featureKeys.map((feature) => ({ feature, value: row[feature] })).sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, 3);
    const confidence = Math.min(0.95, 0.55 + scored.reduce((sum, item) => sum + Math.min(60, Math.abs(item.value)), 0) / 350);
    return {
      city: row.city,
      timestamp: row.timestamp,
      deteriorationRisk: predicted[idx] === 1 ? 0.7 : 0.3,
      confidence: Number(confidence.toFixed(2)),
      topReasons: scored.map((entry) => reasonText(entry.feature, entry.value)),
      topFeatures: scored.map((entry) => ({ feature: entry.feature, value: Number(entry.value.toFixed(2)) }))
    };
  });

  await writeJson("insights.json", insights);
  const forecasts = buildForecasts(rows);
  const anomalies = buildAnomalies(rows);
  await writeJson("forecast.json", forecasts);
  await writeJson("anomalies.json", anomalies);
  console.log(
    `Trained model and wrote ${insights.length} insight rows, ${forecasts.length} forecasts, and ${anomalies.length} anomalies.`
  );
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
