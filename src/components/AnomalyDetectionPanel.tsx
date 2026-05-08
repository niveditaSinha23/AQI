type Anomaly = {
  timestamp: string;
  aqiScore: number;
  zScore: number;
  severity: "High" | "Medium";
  direction: "Spike" | "Drop";
};

type AnomalyDetectionPanelProps = {
  anomalies: Anomaly[];
};

export function AnomalyDetectionPanel({ anomalies }: AnomalyDetectionPanelProps) {
  return (
    <div className="card anomaly-card">
      <h3>Anomaly Detection Panel</h3>
      <p className="muted">Unusual AQI spikes/drops identified from recent historical pattern.</p>
      {anomalies.length ? (
        <div className="anomaly-list">
          {anomalies.map((item) => (
            <div key={`${item.timestamp}-${item.zScore}`} className="anomaly-item">
              <strong>{new Date(item.timestamp).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}</strong>
              <span>AQI {Math.round(item.aqiScore)}</span>
              <span className={`anomaly-badge ${item.severity === "High" ? "high" : "medium"}`}>{item.direction} ({item.severity})</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted">No significant anomalies detected in the selected city.</p>
      )}
    </div>
  );
}
