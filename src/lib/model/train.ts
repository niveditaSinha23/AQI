import { RandomForestClassifier } from "ml-random-forest";
import { readJson, writeJson } from "../data/io";
import { generateReasonText } from "./explain";
import type { FeatureRow, ModelPrediction } from "../data/types";

const modelFeatureKeys = [
  "pm25",
  "pm10",
  "no2",
  "so2",
  "pm25DeltaPct",
  "pm10DeltaPct",
  "no2DeltaPct",
  "so2DeltaPct",
  "trend7d"
] as const;

type ModelFeature = (typeof modelFeatureKeys)[number];

function rowToVector(row: FeatureRow): number[] {
  return modelFeatureKeys.map((key) => row[key]);
}

function heuristicFeatureContributions(row: FeatureRow): Array<{ feature: ModelFeature; value: number }> {
  return modelFeatureKeys
    .map((feature) => ({ feature, value: row[feature] }))
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
}

async function main() {
  const rows = await readJson<FeatureRow[]>("features.json", []);
  if (!rows.length) {
    throw new Error("No feature data found. Run npm run prepare-features first.");
  }

  const X = rows.map(rowToVector);
  const y = rows.map((row) => row.deteriorationLabel);

  const classifier = new RandomForestClassifier({
    nEstimators: 40,
    maxFeatures: Math.sqrt(modelFeatureKeys.length),
    replacement: true,
    seed: 42
  });

  classifier.train(X, y);

  const predictions = classifier.predict(X) as number[];
  const insights: ModelPrediction[] = rows.map((row, idx) => {
    const predicted = predictions[idx] ?? 0;
    const scored = heuristicFeatureContributions(row).slice(0, 3);
    const confidence = Math.min(0.95, 0.55 + scored.reduce((sum, item) => sum + Math.min(60, Math.abs(item.value)), 0) / 350);

    return {
      city: row.city,
      timestamp: row.timestamp,
      deteriorationRisk: predicted === 1 ? 0.7 : 0.3,
      confidence: Number(confidence.toFixed(2)),
      topReasons: scored.map((entry) => generateReasonText(entry.feature, entry.value)),
      topFeatures: scored.map((entry) => ({ feature: entry.feature, value: Number(entry.value.toFixed(2)) }))
    };
  });

  await writeJson("insights.json", insights);
  console.log(`Trained model and wrote ${insights.length} insight rows.`);
}

if (process.argv[1]?.includes("train.ts")) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

export { main as trainDeteriorationModel };
