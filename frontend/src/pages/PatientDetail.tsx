import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ApiError } from "../api/client";
import { useDeletePatient, usePatient } from "../api/patients";
import ErrorMessage from "../components/ErrorMessage";
import Notes from "../components/Notes";
import StatusBadge from "../components/StatusBadge";
import SummaryView from "../components/SummaryView";
import { fmtDate, fullName } from "../utils";
import NotFound from "./NotFound";

type Tab = "overview" | "notes" | "summary";

export default function PatientDetail() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("overview");
  const { data: p, error, refetch } = usePatient(id);
  const del = useDeletePatient();

  if (!Number.isInteger(id)) return <NotFound />;
  if (error instanceof ApiError && error.status === 404) return <NotFound />;
  if (error) return <ErrorMessage error={error} onRetry={() => refetch()} />;
  if (!p) return <p className="muted">Loading patient…</p>;

  const onDelete = () => {
    if (window.confirm(`Delete ${fullName(p)} and all their notes? This cannot be undone.`))
      del.mutate(id, { onSuccess: () => navigate("/patients") });
  };

  return (
    <>
      <p>
        <Link to="/patients">← Patients</Link>
      </p>
      <div className="page-head">
        <h1>
          {fullName(p)} <StatusBadge status={p.status} />
        </h1>
        <div className="actions">
          <Link to={`/patients/${id}/edit`} className="btn">
            Edit
          </Link>
          <button className="btn danger" onClick={onDelete} disabled={del.isPending}>
            Delete
          </button>
        </div>
      </div>
      {del.error && <ErrorMessage error={del.error} />}

      <div className="tabs" role="tablist">
        {(["overview", "notes", "summary"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? "tab active" : "tab"}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="card">
          <dl className="facts">
            <div>
              <dt>Age</dt>
              <dd>
                {p.age} (born {fmtDate(p.date_of_birth)})
              </dd>
            </div>
            <div>
              <dt>Blood type</dt>
              <dd>{p.blood_type ?? "—"}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{p.email ?? "—"}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{p.phone ?? "—"}</dd>
            </div>
            <div>
              <dt>Address</dt>
              <dd>{p.address ?? "—"}</dd>
            </div>
            <div>
              <dt>Last visit</dt>
              <dd>{fmtDate(p.last_visit)}</dd>
            </div>
            <div>
              <dt>Conditions</dt>
              <dd>{p.conditions.join(", ") || "None"}</dd>
            </div>
            <div>
              <dt>Allergies</dt>
              <dd>{p.allergies.join(", ") || "None"}</dd>
            </div>
          </dl>
        </div>
      )}
      {tab === "notes" && <Notes patientId={id} />}
      {tab === "summary" && <SummaryView patientId={id} active />}
    </>
  );
}
