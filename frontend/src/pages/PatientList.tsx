import { memo, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { usePatients } from "../api/patients";
import { STATUSES, type ListParams, type Patient, type SortField, type Status } from "../api/types";
import ErrorMessage from "../components/ErrorMessage";
import Pagination from "../components/Pagination";
import StatusBadge from "../components/StatusBadge";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { fmtDate, fullName } from "../utils";

const PAGE_SIZE = 15;
const SORTS: SortField[] = ["name", "age", "last_visit", "status"];

const Row = memo(function Row({ p }: { p: Patient }) {
  return (
    <tr>
      <td data-label="Name">
        <Link to={`/patients/${p.id}`}>{fullName(p)}</Link>
      </td>
      <td data-label="Age">{p.age}</td>
      <td data-label="Last visit">{fmtDate(p.last_visit)}</td>
      <td data-label="Status">
        <StatusBadge status={p.status} />
      </td>
    </tr>
  );
});

export default function PatientList() {
  const [sp, setSp] = useSearchParams();
  const urlSearch = sp.get("q") ?? "";
  const [text, setText] = useState(urlSearch);
  const debounced = useDebouncedValue(text, 300);

  const sortParam = sp.get("sort") as SortField | null;
  const params: ListParams = {
    page: Math.max(1, Number(sp.get("page")) || 1),
    pageSize: PAGE_SIZE,
    search: urlSearch,
    status: STATUSES.includes(sp.get("status") as Status) ? (sp.get("status") as Status) : "",
    sortBy: sortParam && SORTS.includes(sortParam) ? sortParam : "name",
    order: sp.get("order") === "desc" ? "desc" : "asc",
  };

  const update = (changes: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (resetPage) next.delete("page");
    setSp(next, { replace: true });
  };

  // Typing only updates local state; the (debounced) value is what hits the URL and the API.
  useEffect(() => {
    if (debounced !== urlSearch) update({ q: debounced || null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const { data, error, isPending, isFetching, refetch } = usePatients(params);

  const toggleSort = (field: SortField) =>
    update({
      sort: field,
      order: params.sortBy === field && params.order === "asc" ? "desc" : "asc",
    });
  const arrow = (f: SortField) =>
    params.sortBy === f ? (params.order === "asc" ? " ▲" : " ▼") : "";
  const ariaSort = (f: SortField) =>
    params.sortBy === f ? (params.order === "asc" ? "ascending" : "descending") : "none";

  return (
    <>
      <div className="page-head">
        <h1>Patients</h1>
        <Link to="/patients/new" className="btn primary">
          + New patient
        </Link>
      </div>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search by name or email…"
          aria-label="Search patients"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <select
          aria-label="Filter by status"
          value={params.status}
          onChange={(e) => update({ status: e.target.value || null })}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {isFetching && !isPending && <span className="muted">Updating…</span>}
      </div>

      {error ? (
        <ErrorMessage error={error} onRetry={() => refetch()} />
      ) : !data ? (
        <p className="muted">Loading patients…</p>
      ) : data.items.length === 0 ? (
        <div className="card empty">No patients match your filters.</div>
      ) : (
        <>
          <table className="table">
            <thead>
              <tr>
                {(
                  [
                    ["name", "Name"],
                    ["age", "Age"],
                    ["last_visit", "Last visit"],
                    ["status", "Status"],
                  ] as const
                ).map(([f, label]) => (
                  <th key={f} aria-sort={ariaSort(f)}>
                    <button className="th-btn" onClick={() => toggleSort(f)}>
                      {label}
                      {arrow(f)}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.items.map((p) => (
                <Row key={p.id} p={p} />
              ))}
            </tbody>
          </table>
          <Pagination
            page={data.page}
            pages={data.pages}
            total={data.total}
            onChange={(page) => update({ page: String(page) }, false)}
          />
        </>
      )}
    </>
  );
}
