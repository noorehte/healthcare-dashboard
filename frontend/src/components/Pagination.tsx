interface Props {
  page: number;
  pages: number;
  total: number;
  onChange: (page: number) => void;
}

export default function Pagination({ page, pages, total, onChange }: Props) {
  return (
    <div className="pagination">
      <span className="muted">
        {total} patient{total === 1 ? "" : "s"} · page {page} of {pages}
      </span>
      <div>
        <button className="btn small" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          ← Prev
        </button>
        <button className="btn small" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Next →
        </button>
      </div>
    </div>
  );
}
