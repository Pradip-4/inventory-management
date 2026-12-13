import { useEffect, useState } from 'react';
import api from '../api';
import Pagination from '../components/Pagination';

export default function Stock() {
  const role = localStorage.getItem('role');
  const myStore = localStorage.getItem('store');
  const isCentral = ['ADMIN', 'CENTRAL_MANAGER'].includes(role);
  const canEdit = isCentral || role === 'STORE_KEEPER';

  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [stores, setStores] = useState([]);
  const [products, setProducts] = useState([]);
  const [refresh, setRefresh] = useState(0);
  const [message, setMessage] = useState({ text: '', isError: false });
  const [form, setForm] = useState({
    action: 'in', store: isCentral ? '' : myStore, product: '', qty: '', note: '',
  });

  const [filters, setFilters] = useState({ search: '', store: '', low: false });
  const [applied, setApplied] = useState({ search: '', store: '', low: false });
  const [page, setPage] = useState(1);

  useEffect(() => {
    async function load() {
      const [s, st, p] = await Promise.all([
        api.get('/stock', { params: { page, limit: 10, ...applied } }),
        api.get('/stores'),
        api.get('/products'),
      ]);
      setData(s.data);
      setStores(isCentral ? st.data : st.data.filter((x) => x._id === myStore));
      setProducts(p.data);
    }
    load();
  }, [refresh, applied, page, isCentral, myStore]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  function applyFilters(e) {
    e.preventDefault();
    setApplied(filters);
    setPage(1); // always go back to the first page when filters change
  }

  function clearFilters() {
    const empty = { search: '', store: '', low: false };
    setFilters(empty);
    setApplied(empty);
    setPage(1);
  }

  async function submit(e) {
    e.preventDefault();
    try {
      await api.post(`/stock/${form.action}`, {
        store: form.store, product: form.product, qty: Number(form.qty), note: form.note,
      });
      setMessage({ text: 'Stock updated', isError: false });
      setForm({ ...form, qty: '', note: '' });
      setRefresh((n) => n + 1);
    } catch (err) {
      setMessage({ text: err.response?.data?.message || 'Something went wrong', isError: true });
    }
  }

  return (
    <>
      <h2>Stock</h2>

      {canEdit && (
        <form className="inline-form" onSubmit={submit}>
          <select name="action" value={form.action} onChange={change}>
            <option value="in">Stock in</option>
            <option value="out">Stock out</option>
          </select>
          <select name="store" value={form.store} onChange={change} required>
            <option value="">Select store</option>
            {stores.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
          <select name="product" value={form.product} onChange={change} required>
            <option value="">Select product</option>
            {products.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>)}
          </select>
          <input name="qty" type="number" min="1" placeholder="Quantity"
            value={form.qty} onChange={change} required />
          <input name="note" placeholder="Note (optional)" value={form.note} onChange={change} />
          <button type="submit">Save</button>
        </form>
      )}
      {message.text && <p className={message.isError ? 'error' : 'success'}>{message.text}</p>}

      <form className="inline-form" onSubmit={applyFilters}>
        <input placeholder="Search product or SKU" value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        {isCentral && (
          <select value={filters.store} onChange={(e) => setFilters({ ...filters, store: e.target.value })}>
            <option value="">All stores</option>
            {stores.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
        )}
        <label>
          <input type="checkbox" checked={filters.low}
            onChange={(e) => setFilters({ ...filters, low: e.target.checked })} /> Low stock only
        </label>
        <button type="submit">Search</button>
        <button type="button" onClick={clearFilters}>Clear</button>
      </form>

      <table>
        <thead>
          <tr><th>Store</th><th>Product</th><th>SKU</th><th>Quantity</th><th>Status</th></tr>
        </thead>
        <tbody>
          {data.items.map((r) => (
            <tr key={r._id} className={r.qty <= r.minQty ? 'low-row' : ''}>
              <td>{r.store?.name}</td>
              <td>{r.product?.name}</td>
              <td>{r.product?.sku}</td>
              <td>{r.qty} {r.product?.unit}</td>
              <td>{r.qty <= r.minQty ? <span className="error">Low</span> : 'OK'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
    </>
  );
}