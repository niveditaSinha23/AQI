type CityRiskForecastProps = {
  latestAqi: number;
  forecast7d: number;
  forecast30d: number;
  trend: string;
  confidence: number;
};

export function CityRiskForecast({ latestAqi, forecast7d, forecast30d, trend, confidence }: CityRiskForecastProps) {
  const delta7 = forecast7d - latestAqi;
  const delta30 = forecast30d - latestAqi;

  const deltaText = (value: number) => `${value >= 0 ? "+" : ""}${Math.round(value)}`;

  return (
    <div className="card forecast-card">
      <h3>City Risk Forecast</h3>
      <p className="muted">Predicted AQI movement for next 7 and 30 days.</p>
      <div className="forecast-grid">
        <div>
          <div className="muted">Current</div>
          <div className="kpi">{Math.round(latestAqi)}</div>
        </div>
        <div>
          <div className="muted">7 Days</div>
          <div className="kpi">{Math.round(forecast7d)}</div>
          <div className="muted">{deltaText(delta7)} vs now</div>
        </div>
        <div>
          <div className="muted">30 Days</div>
          <div className="kpi">{Math.round(forecast30d)}</div>
          <div className="muted">{deltaText(delta30)} vs now</div>
        </div>
      </div>
      <p className="muted">
        Trend: <strong>{trend}</strong> | Confidence: <strong>{Math.round(confidence * 100)}%</strong>
      </p>
    </div>
  );
}
