export default function Pagination({ page, pages, total, onChange }) {
  return (
    <div className="pager">
      <button className="small" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span>Page {page} of {pages || 1} · {total} records</span>
      <button className="small" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </div>
  );
}