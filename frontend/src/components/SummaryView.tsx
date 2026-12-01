import { useSummary } from "../api/patients";
import ErrorMessage from "./ErrorMessage";

export default function SummaryView({ patientId, active }: { patientId: number; active: boolean }) {
  const { data, error, isPending, refetch } = useSummary(patientId, active);
  if (error) return <ErrorMessage error={error} onRetry={() => refetch()} />;
  if (isPending) return <p className="muted">Generating summary…</p>;
  return (
    <div className="card">
      <dl className="facts">
        <div>
          <dt>Name</dt>
          <dd>{data.name}</dd>
        </div>
        <div>
          <dt>Age</dt>
          <dd>{data.age}</dd>
        </div>
        <div>
          <dt>Blood type</dt>
          <dd>{data.blood_type ?? "—"}</dd>
        </div>
        <div>
          <dt>Conditions</dt>
          <dd>{data.conditions.join(", ") || "None"}</dd>
        </div>
        <div>
          <dt>Allergies</dt>
          <dd>{data.allergies.join(", ") || "None"}</dd>
        </div>
      </dl>
      <h3>Narrative</h3>
      <p>{data.narrative}</p>
      <p className="muted small-text">
        Generated from the patient record and notes ({data.generated_by}).
      </p>
    </div>
  );
}
