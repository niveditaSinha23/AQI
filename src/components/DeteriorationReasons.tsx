type DeteriorationReasonsProps = {
  risk: number;
  confidence: number;
  reasons: string[];
};

export function DeteriorationReasons({ risk, confidence, reasons }: DeteriorationReasonsProps) {
  return (
    <div className="card">
      <h3>Air Quality Risk Drivers</h3>
      <p className="muted">
        Predicted risk: <strong>{Math.round(risk * 100)}%</strong> | Confidence: <strong>{Math.round(confidence * 100)}%</strong>
      </p>
      {reasons.length ? (
        <ul>
          {reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      ) : (
        <p className="muted">Insufficient data for reliable explanation.</p>
      )}
    </div>
  );
}
