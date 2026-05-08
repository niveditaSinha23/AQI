import type { PollutantKey } from "./types";

const concentrationBreakpoints: Record<PollutantKey, number[]> = {
  pm25: [0, 30, 60, 90, 120, 250, Number.POSITIVE_INFINITY],
  pm10: [0, 50, 100, 250, 350, 430, Number.POSITIVE_INFINITY],
  no2: [0, 40, 80, 180, 280, 400, Number.POSITIVE_INFINITY],
  so2: [0, 40, 80, 380, 800, 1600, Number.POSITIVE_INFINITY]
};

const indexBreakpoints = [0, 50, 100, 200, 300, 400, 500];

export function pollutantToScore(pollutant: PollutantKey, value: number): number {
  const safeValue = Math.max(0, value);
  const bands = concentrationBreakpoints[pollutant];

  for (let i = 1; i < bands.length; i += 1) {
    const cLow = bands[i - 1];
    const cHigh = bands[i];
    if (safeValue <= cHigh) {
      const iLow = indexBreakpoints[i - 1];
      const iHigh = indexBreakpoints[i];

      if (!Number.isFinite(cHigh)) return iHigh;

      const score = iLow + ((safeValue - cLow) / (cHigh - cLow)) * (iHigh - iLow);
      return Number(score.toFixed(2));
    }
  }

  return 500;
}

export function aqiCategory(score: number): string {
  if (score <= 50) return "Good";
  if (score <= 100) return "Satisfactory";
  if (score <= 200) return "Moderately Polluted";
  if (score <= 300) return "Poor";
  if (score <= 400) return "Very Poor";
  return "Severe";
}

export function categoryClass(category: string): string {
  switch (category) {
    case "Good":
      return "good";
    case "Satisfactory":
      return "satisfactory";
    case "Moderately Polluted":
      return "moderate";
    case "Poor":
      return "poor";
    case "Very Poor":
      return "very-poor";
    default:
      return "severe";
  }
}
