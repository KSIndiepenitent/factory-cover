export function SafetyPanel({
  recallCount,
  complaintCount,
  complaintComponents,
}: {
  recallCount: number;
  complaintCount: number;
  complaintComponents: string[];
}) {
  return (
    <aside className="panel side-card">
      <h2>NHTSA recalls and complaints</h2>
      <p className="note">
        Counts from the downloaded NHTSA files for this year, make, and model. Recalls are separate from warranty extensions.
      </p>
      <p>
        <strong>{recallCount}</strong> recall{recallCount === 1 ? "" : "s"}
        {" · "}
        <strong>{complaintCount}</strong> complaint{complaintCount === 1 ? "" : "s"}
      </p>
      {complaintComponents.length ? (
        <p className="note">
          Complaints most often name {complaintComponents.join(", ")}.
        </p>
      ) : (
        <p className="note">No complaint component was stored for this exact model name.</p>
      )}
      <p className="note">
        Confirm open recalls by VIN at{" "}
        <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">nhtsa.gov/recalls</a>.
      </p>
    </aside>
  );
}
