const FRIENDLY_LABELS: Record<string, string> = {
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

function formatSigned(value: number): string {
  const abs = Math.abs(value).toFixed(1);
  return value >= 0 ? `+${abs}` : `-${abs}`;
}

export function generateReasonText(feature: string, value: number): string {
  const label = FRIENDLY_LABELS[feature] ?? feature;

  if (feature.endsWith("DeltaPct")) {
    return `${label} is ${formatSigned(value)}%, indicating a sharp pollutant movement.`;
  }

  if (feature === "trend7d") {
    return `AQI is ${formatSigned(value)} points versus the 7-day baseline, signaling trend deterioration.`;
  }

  return `${label} is elevated at ${value.toFixed(1)}, contributing to risk.`;
}
