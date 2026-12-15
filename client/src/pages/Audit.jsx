import { useEffect, useState } from 'react';
import api from '../api';
import Pagination from '../components/Pagination';

const AREAS = {
  LOGIN: 'Sign-ins',
  EMPLOYEES: 'Employees',
  CATALOG: 'Products and suppliers',
  PURCHASING: 'Purchases',
  TRANSFERS: 'Transfers',
};
const EMPTY = { area: '', search: '', from: '', to: '' };

export default function Audit() {
  const [filters, setFilters] = useState(EMPTY);
  const [applied, setApplied] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/audit', { params: { page, limit: 20, ...applied } })
      .then((res) => { setData(res.data); setError(''); })
      .catch(() => setError('Could not load the audit log'));
  }, [applied, page]);

  const change = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  function apply(e) {
    e.preventDefault();
    setApplied(filters);
    setPage(1);
  }

  function clear() {
    setFilters(EMPTY);
    setApplied(EMPTY);
    setPage(1);
  }

  return (
    <>
      <h2>Audit log</h2>
      <p className="muted">A record of important changes: who did what, and when. Entries cannot be edited or deleted.</p>

      <form className="inline-form" onSubmit={apply}>
        <select name="area" value={filters.area} onChange={change}>
          <option value="">All areas</option>
          {Object.entries(AREAS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <input name="search" placeholder="Search person or action" value={filters.search} onChange={change} />
        <input name="from" type="date" value={filters.from} onChange={change} aria-label="From date" />
        <input name="to" type="date" value={filters.to} onChange={change} aria-label="To date" />
        <button type="submit">Apply</button>
        <button type="button" className="secondary" onClick={clear}>Clear</button>
      </form>

      {error && <p className="error">{error}</p>}

      <table>
        <thead>
          <tr><th>When</th><th>Who</th><th>Area</th><th>What happened</th><th>IP address</th></tr>
        </thead>
        <tbody>
          {data.items.map((r) => (
            <tr key={r._id} className={/^(Failed|Login blocked)/.test(r.action) ? 'low-row' : ''}>
              <td>{new Date(r.createdAt).toLocaleString('en-IN')}</td>
              <td>{r.actorName}</td>
              <td>{AREAS[r.area] ?? r.area}</td>
              <td>{r.action}</td>
              <td>{r.ip}</td>
            </tr>
          ))}
          {data.items.length === 0 && !error && (
            <tr><td colSpan={5} className="muted">No entries match these filters.</td></tr>
          )}
        </tbody>
      </table>
      <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
    </>
  );
}