"use client";

import { useEffect, useMemo, useState } from "react";
import { AqiTrendChart } from "@/components/AqiTrendChart";
import { AnomalyDetectionPanel } from "@/components/AnomalyDetectionPanel";
import { CityRiskForecast } from "@/components/CityRiskForecast";
import { CitySelector } from "@/components/CitySelector";
import { DeteriorationReasons } from "@/components/DeteriorationReasons";
import { StatewiseAqiPanel } from "@/components/StatewiseAqiPanel";
import { categoryClass } from "@/lib/data/aqi";

type LatestFeature = {
  city: string;
  aqiScore: number;
  aqiCategory: string;
  pm25: number;
  pm10: number;
  no2: number;
  so2: number;
};

type InsightResponse = {
  points: Array<{ timestamp: string; aqiScore: number }>;
  latestFeature: LatestFeature | null;
  latestInsight: {
    deteriorationRisk: number;
    confidence: number;
    topReasons: string[];
  } | null;
};

type ForecastResponse = {
  forecast: {
    latestAqi: number;
    forecast7d: number;
    forecast30d: number;
    trend: string;
    confidence: number;
  } | null;
};

type AnomalyResponse = {
  anomalies: Array<{
    timestamp: string;
    aqiScore: number;
    zScore: number;
    severity: "High" | "Medium";
    direction: "Spike" | "Drop";
  }>;
};

type StateResponse = {
  states: Array<{
    state: string;
    averageAqi: number;
    cityCount: number;
    category: string;
  }>;
};

const RANGE_OPTIONS = [
  { value: "30d", label: "30 Days" },
  { value: "1y", label: "1 Year" },
  { value: "5y", label: "5 Years" }
] as const;

export default function HomePage() {
  const [cities, setCities] = useState<string[]>([]);
  const [selectedCity, setSelectedCity] = useState<string>("");
  const [selectedRange, setSelectedRange] = useState<(typeof RANGE_OPTIONS)[number]["value"]>("5y");
  const [activeTab, setActiveTab] = useState<"city" | "state">("city");
  const [payload, setPayload] = useState<InsightResponse | null>(null);
  const [forecast, setForecast] = useState<ForecastResponse["forecast"]>(null);
  const [anomalies, setAnomalies] = useState<AnomalyResponse["anomalies"]>([]);
  const [stateData, setStateData] = useState<StateResponse["states"]>([]);

  useEffect(() => {
    fetch("/api/cities")
      .then((res) => res.json())
      .then((data) => {
        const list = data.cities as string[];
        setCities(list);
        if (list.length) setSelectedCity((prev) => prev || list[0]);
      });
  }, []);

  useEffect(() => {
    if (!selectedCity) return;
    fetch(`/api/insights?city=${encodeURIComponent(selectedCity)}&range=${selectedRange}`)
      .then((res) => res.json())
      .then((data: InsightResponse) => setPayload(data));
  }, [selectedCity, selectedRange]);

  useEffect(() => {
    if (!selectedCity) return;

    Promise.all([
      fetch(`/api/forecast?city=${encodeURIComponent(selectedCity)}`).then((res) => res.json() as Promise<ForecastResponse>),
      fetch(`/api/anomalies?city=${encodeURIComponent(selectedCity)}`).then((res) => res.json() as Promise<AnomalyResponse>)
    ]).then(([forecastData, anomaliesData]) => {
      setForecast(forecastData.forecast);
      setAnomalies(anomaliesData.anomalies ?? []);
    });
  }, [selectedCity]);

  useEffect(() => {
    if (activeTab !== "state") return;
    fetch("/api/states")
      .then((res) => res.json())
      .then((data: StateResponse) => setStateData(data.states ?? []));
  }, [activeTab]);

  const latest = payload?.latestFeature;
  const insight = payload?.latestInsight;

  const cards = useMemo(
    () => [
      { label: "PM2.5", value: latest?.pm25 ?? 0 },
      { label: "PM10", value: latest?.pm10 ?? 0 },
      { label: "NO2", value: latest?.no2 ?? 0 },
      { label: "SO2", value: latest?.so2 ?? 0 }
    ],
    [latest]
  );

  return (
    <main>
      <header>
        <h1>Air Quality Insight</h1>
        <p className="muted">Top 10 Indian cities with AQI trends and ML-based deterioration reasons.</p>
      </header>

      <div className="controls">
        <div className="tabs" role="tablist" aria-label="View mode">
          <button
            className={`tab-button ${activeTab === "city" ? "active" : ""}`}
            onClick={() => setActiveTab("city")}
            type="button"
          >
            City AQI
          </button>
          <button
            className={`tab-button ${activeTab === "state" ? "active" : ""}`}
            onClick={() => setActiveTab("state")}
            type="button"
          >
            Statewise AQI
          </button>
        </div>
      </div>

      {activeTab === "city" ? (
        <div className="controls">
        <CitySelector cities={cities} value={selectedCity} onChange={setSelectedCity} />
        <label className="controls" htmlFor="range-select">
          <span className="muted">Time range</span>
          <select
            id="range-select"
            value={selectedRange}
            onChange={(event) => setSelectedRange(event.target.value as (typeof RANGE_OPTIONS)[number]["value"])}
          >
            {RANGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        </div>
      ) : null}

      {activeTab === "state" ? (
        <section style={{ marginTop: 16 }}>
          <StatewiseAqiPanel states={stateData} />
        </section>
      ) : latest ? (
        <>
          <section className="grid cards" style={{ marginTop: 16 }}>
            <div className="card card-aqi">
              <div className="muted">Current AQI Score</div>
              <div className="kpi">{Math.round(latest.aqiScore)}</div>
              <span className={`badge ${categoryClass(latest.aqiCategory)}`}>{latest.aqiCategory}</span>
            </div>
            {cards.map((card, index) => (
              <div className={`card pollutant-card pollutant-${index + 1}`} key={card.label}>
                <div className="muted">{card.label}</div>
                <div className="kpi">{Math.round(card.value)}</div>
                <div className="muted">ug/m3</div>
              </div>
            ))}
          </section>

          <section className="grid" style={{ marginTop: 16 }}>
            <AqiTrendChart
              points={payload?.points ?? []}
              rangeLabel={RANGE_OPTIONS.find((item) => item.value === selectedRange)?.label ?? "30 Days"}
              rangeKey={selectedRange}
            />
            {forecast ? (
              <CityRiskForecast
                latestAqi={forecast.latestAqi}
                forecast7d={forecast.forecast7d}
                forecast30d={forecast.forecast30d}
                trend={forecast.trend}
                confidence={forecast.confidence}
              />
            ) : null}
            <DeteriorationReasons
              risk={insight?.deteriorationRisk ?? 0}
              confidence={insight?.confidence ?? 0}
              reasons={insight?.topReasons ?? []}
            />
            <AnomalyDetectionPanel anomalies={anomalies} />
          </section>
        </>
      ) : (
        <p className="muted" style={{ marginTop: 20 }}>
          Data is preparing. Run <code>npm run refresh-data</code> if this is a new setup.
        </p>
      )}
    </main>
  );
}
