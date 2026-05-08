"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type AqiTrendPoint = {
  timestamp: string;
  aqiScore: number;
};

type AqiTrendChartProps = {
  points: AqiTrendPoint[];
  rangeLabel: string;
  rangeKey: "30d" | "1y" | "5y";
};

function aggregateByMonth(points: AqiTrendPoint[]) {
  const bucket = new Map<string, { sum: number; count: number; date: Date }>();

  points.forEach((point) => {
    const d = new Date(point.timestamp);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const existing = bucket.get(key);
    if (existing) {
      existing.sum += point.aqiScore;
      existing.count += 1;
    } else {
      bucket.set(key, { sum: point.aqiScore, count: 1, date: new Date(d.getFullYear(), d.getMonth(), 1) });
    }
  });

  return Array.from(bucket.values())
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map((entry) => ({
      date: entry.date.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
      aqi: Number((entry.sum / entry.count).toFixed(1))
    }));
}

export function AqiTrendChart({ points, rangeLabel, rangeKey }: AqiTrendChartProps) {
  const data =
    rangeKey === "30d"
      ? points.map((point) => ({
          date: new Date(point.timestamp).toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
          aqi: point.aqiScore
        }))
      : aggregateByMonth(points);

  return (
    <div className="card chart-card" style={{ height: 340 }}>
      <h3>{rangeLabel} AQI Trend</h3>
      <p className="muted chart-note">
        {rangeKey === "30d" ? "Daily values" : "Monthly average values for cleaner long-term view"}
      </p>
      <ResponsiveContainer width="100%" height="85%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="aqiGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#2563eb" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
          <XAxis dataKey="date" minTickGap={rangeKey === "5y" ? 28 : 20} />
          <YAxis domain={[0, 500]} />
          <Tooltip
            formatter={(value) => [String(value ?? ""), "AQI"]}
            contentStyle={{ borderRadius: 10, border: "1px solid #bfdbfe" }}
          />
          <Area type="monotone" dataKey="aqi" stroke="#2563eb" strokeWidth={3} fill="url(#aqiGradient)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
