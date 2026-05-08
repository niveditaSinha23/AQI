import { categoryClass } from "@/lib/data/aqi";

type StateAqi = {
  state: string;
  averageAqi: number;
  cityCount: number;
  category: string;
};

type StatewiseAqiPanelProps = {
  states: StateAqi[];
};

export function StatewiseAqiPanel({ states }: StatewiseAqiPanelProps) {
  return (
    <section className="card state-card">
      <h3>Statewise AQI Snapshot</h3>
      <p className="muted">Average AQI across available monitored cities per state.</p>
      {states.length ? (
        <div className="state-grid">
          {states.map((item) => (
            <div className="state-item" key={item.state}>
              <div>
                <strong>{item.state}</strong>
                <div className="muted">
                  {item.cityCount} {item.cityCount === 1 ? "city" : "cities"}
                </div>
              </div>
              <div>
                <div className="kpi">{Math.round(item.averageAqi)}</div>
                <span className={`badge ${categoryClass(item.category)}`}>{item.category}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted">No state-wise data available yet.</p>
      )}
    </section>
  );
}
