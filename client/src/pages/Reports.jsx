import { useEffect, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import api from '../api';

// Builds a CSV file in the browser and downloads it
function downloadCsv(filename, rows) {
  const cell = (value) => {
    let text = String(value ?? '');
    // stops spreadsheet programs treating typed text as a formula
    if (typeof value === 'string' && /^[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const csv = rows.map((row) => row.map(cell).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }); // \ufeff keeps Excel happy
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

const TYPES = ['IN', 'OUT', 'TRANSFER', 'ISSUE', 'RETURN'];

export default function Reports() {
  const [summary, setSummary] = useState(null);
  const [movements, setMovements] = useState([]);
  const [filters, setFilters] = useState({ type: '', from: '', to: '' });
  const [applied, setApplied] = useState({ type: '', from: '', to: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/reports/summary')
      .then((res) => setSummary(res.data))
      .catch(() => setError('Could not load reports'));
  }, []);

  useEffect(() => {
    api.get('/reports/movements', { params: applied })
      .then((res) => setMovements(res.data))
      .catch(() => setError('Could not load reports'));
  }, [applied]);

  const change = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  // count movements of each type for the second chart
  const byType = TYPES.map((type) => ({
    type, count: movements.filter((m) => m.type === type).length,
  }));

  function exportMovements() {
    downloadCsv('stock-movements.csv', [
      ['Date', 'Type', 'Store', 'To store', 'Product', 'SKU', 'Quantity', 'By', 'Note'],
      ...movements.map((m) => [
        new Date(m.createdAt).toLocaleString('en-IN'), m.type, m.store?.name, m.toStore?.name,
        m.product?.name, m.product?.sku, m.qty, m.by?.name, m.note,
      ]),
    ]);
  }

  async function exportStock() {
    const { data } = await api.get('/stock');
    downloadCsv('current-stock.csv', [
      ['Store', 'Product', 'SKU', 'Quantity', 'Unit', 'Minimum', 'Status'],
      ...data.map((r) => [
        r.store?.name, r.product?.name, r.product?.sku, r.qty, r.product?.unit, r.minQty,
        r.qty <= r.minQty ? 'LOW' : 'OK',
      ]),
    ]);
  }

  if (error) return <p className="error">{error}</p>;
  if (!summary) return <p>Loading...</p>;

  return (
    <>
      <h2>Reports</h2>

      <div className="panel">
        <h3>Total stock by store</h3>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={summary.storeWise} margin={{ bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="store" interval={0} angle={-20} textAnchor="end" height={70} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="totalQty" name="Total quantity" fill="#1d4ed8" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="panel">
        <h3>Movements by type (shown below)</h3>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={byType}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="type" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" name="Records" fill="#0f766e" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <h3>Stock movement history</h3>
      <form className="inline-form" onSubmit={(e) => { e.preventDefault(); setApplied(filters); }}>
        <select name="type" value={filters.type} onChange={change}>
          <option value="">All types</option>
          {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <input name="from" type="date" value={filters.from} onChange={change} />
        <input name="to" type="date" value={filters.to} onChange={change} />
        <button type="submit">Apply</button>
        <button type="button" onClick={exportMovements}>Export movements (CSV)</button>
        <button type="button" onClick={exportStock}>Export current stock (CSV)</button>
      </form>

      <table>
        <thead>
          <tr>
            <th>Date</th><th>Type</th><th>Store</th><th>To store</th>
            <th>Product</th><th>Qty</th><th>By</th><th>Note</th>
          </tr>
        </thead>
        <tbody>
          {movements.map((m) => (
            <tr key={m._id}>
              <td>{new Date(m.createdAt).toLocaleString('en-IN')}</td>
              <td>{m.type}</td>
              <td>{m.store?.name}</td>
              <td>{m.toStore?.name}</td>
              <td>{m.product?.name}</td>
              <td>{m.qty}</td>
              <td>{m.by?.name}</td>
              <td>{m.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}