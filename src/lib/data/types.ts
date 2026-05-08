export type PollutantKey = "pm25" | "pm10" | "no2" | "so2";

export type AirQualityRow = {
  city: string;
  station: string;
  state: string;
  timestamp: string;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  so2: number | null;
};

export type FeatureRow = {
  city: string;
  timestamp: string;
  aqiScore: number;
  aqiCategory: string;
  pm25: number;
  pm10: number;
  no2: number;
  so2: number;
  pm25DeltaPct: number;
  pm10DeltaPct: number;
  no2DeltaPct: number;
  so2DeltaPct: number;
  trend7d: number;
  deteriorationLabel: 0 | 1;
};

export type ModelPrediction = {
  city: string;
  timestamp: string;
  deteriorationRisk: number;
  confidence: number;
  topReasons: string[];
  topFeatures: Array<{ feature: string; value: number }>;
};
