import { Link } from "react-router-dom";
import { usePatients } from "../api/patients";
import type { ListParams, Status } from "../api/types";
import ErrorMessage from "../components/ErrorMessage";
import StatusBadge from "../components/StatusBadge";
import { fmtDate, fullName } from "../utils";

const base: ListParams = {
  page: 1,
  pageSize: 1,
  search: "",
  status: "",
  sortBy: "name",
  order: "asc",
};

function Stat({ label, status }: { label: string; status: Status | "" }) {
  const { data, isPending } = usePatients({ ...base, status });
  return (
    <div className="card stat">
      <div className="muted">{label}</div>
      <div className="stat-value">{isPending ? "…" : (data?.total ?? "–")}</div>
    </div>
  );
}

export default function Dashboard() {
  const recent = usePatients({ ...base, pageSize: 5, sortBy: "last_visit", order: "desc" });
  return (
    <>
      <h1>Overview</h1>
      <div className="stats">
        <Stat label="Total patients" status="" />
        <Stat label="Active" status="active" />
        <Stat label="Critical" status="critical" />
        <Stat label="Inactive" status="inactive" />
      </div>
      <h2>Recently seen</h2>
      {recent.error ? (
        <ErrorMessage error={recent.error} onRetry={() => recent.refetch()} />
      ) : (
        <div className="card">
          {recent.data?.items.map((p) => (
            <div className="list-row" key={p.id}>
              <Link to={`/patients/${p.id}`}>{fullName(p)}</Link>
              <span className="muted">{fmtDate(p.last_visit)}</span>
              <StatusBadge status={p.status} />
            </div>
          )) ?? <p className="muted">Loading…</p>}
        </div>
      )}
    </>
  );
}
