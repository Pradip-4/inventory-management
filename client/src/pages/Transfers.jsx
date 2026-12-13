import { useEffect, useState } from 'react';
import api from '../api';
import Pagination from '../components/Pagination';

export default function Transfers() {
  const role = localStorage.getItem('role');
  const myStore = localStorage.getItem('store');
  const myId = localStorage.getItem('id');
  const isCentral = ['ADMIN', 'CENTRAL_MANAGER'].includes(role);
  const canRequest = isCentral || role === 'STORE_KEEPER';

  const [transfers, setTransfers] = useState([]);
  const [pager, setPager] = useState({ total: 0, page: 1, pages: 1 });
  const [stores, setStores] = useState([]);
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [message, setMessage] = useState({ text: '', isError: false });
  const [form, setForm] = useState({ from: '', to: isCentral ? '' : myStore, product: '', qty: '' });

  useEffect(() => {
    async function load() {
      const [t, s, p] = await Promise.all([
        api.get('/transfers', { params: { page, limit: 10, status } }),
        api.get('/stores'),
        api.get('/products'),
      ]);
      // works with the new server format and the old one
      setTransfers(Array.isArray(t.data.items) ? t.data.items : []);
      setPager(t.data.items ? t.data : { total: 0, page: 1, pages: 1 });
      setStores(s.data);
      setProducts(p.data);
    }
    load();
  }, [refresh, page, status]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const show = (text, isError) => setMessage({ text, isError });

  async function request(e) {
    e.preventDefault();
    try {
      await api.post('/transfers', { ...form, qty: Number(form.qty) });
      show('Request sent for approval', false);
      setForm({ ...form, qty: '' });
      setRefresh((n) => n + 1);
    } catch (err) {
      show(err.response?.data?.message || 'Something went wrong', true);
    }
  }

  async function decide(id, action) {
    try {
      await api.patch(`/transfers/${id}/${action}`);
      show(`Request ${action}d`, false);
      setRefresh((n) => n + 1);
    } catch (err) {
      show(err.response?.data?.message || 'Something went wrong', true);
    }
  }

  // The server enforces these rules too; here we only decide which buttons to show
  const canDecide = (t) =>
    t.status === 'PENDING' &&
    t.requestedBy !== myId &&
    (isCentral || (role === 'APPROVER' && myStore === t.from?._id));

  return (
    <>
      <h2>Transfers</h2>

      {canRequest && (
        <form className="inline-form" onSubmit={request}>
          <select name="from" value={form.from} onChange={change} required>
            <option value="">From store</option>
            {stores.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
          <select name="to" value={form.to} onChange={change} required disabled={!isCentral}>
            <option value="">To store</option>
            {stores.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
          <select name="product" value={form.product} onChange={change} required>
            <option value="">Product</option>
            {products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <input name="qty" type="number" min="1" placeholder="Quantity"
            value={form.qty} onChange={change} required />
          <button type="submit">Request</button>
        </form>
      )}
      {message.text && <p className={message.isError ? 'error' : 'success'}>{message.text}</p>}

      <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
        <option value="">All statuses</option>
        <option value="PENDING">Pending</option>
        <option value="APPROVED">Approved</option>
        <option value="REJECTED">Rejected</option>
      </select>

      <table>
        <thead>
          <tr><th>Date</th><th>From</th><th>To</th><th>Product</th><th>Qty</th><th>Status</th><th></th></tr>
        </thead>
        <tbody>
          {transfers.map((t) => (
            <tr key={t._id}>
              <td>{new Date(t.createdAt).toLocaleDateString('en-IN')}</td>
              <td>{t.from?.name}</td>
              <td>{t.to?.name}</td>
              <td>{t.product?.name}</td>
              <td>{t.qty}</td>
              <td><span className={`badge ${t.status}`}>{t.status}</span></td>
              <td>
                {canDecide(t) && (
                  <>
                    <button className="small" onClick={() => decide(t._id, 'approve')}>Approve</button>{' '}
                    <button className="small danger" onClick={() => decide(t._id, 'reject')}>Reject</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination page={pager.page} pages={pager.pages} total={pager.total} onChange={setPage} />
    </>
  );
}