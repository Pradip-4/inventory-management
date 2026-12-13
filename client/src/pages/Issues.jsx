import { useEffect, useState } from 'react';
import api from '../api';

// A small component: one return box per table row
function ReturnCell({ issue, onReturn }) {
  const outstanding = issue.qty - issue.returnedQty;
  const [qty, setQty] = useState(outstanding);

  if (outstanding === 0) return <span className="badge APPROVED">All returned</span>;
  return (
    <>
      <input className="mini" type="number" min="1" max={outstanding}
        value={qty} onChange={(e) => setQty(e.target.value)} />{' '}
      <button className="small" onClick={() => onReturn(issue._id, Number(qty))}>Return</button>
    </>
  );
}

export default function Issues() {
  const role = localStorage.getItem('role');
  const myStore = localStorage.getItem('store');
  const isCentral = ['ADMIN', 'CENTRAL_MANAGER'].includes(role);
  const canManage = isCentral || role === 'STORE_KEEPER';

  const [issues, setIssues] = useState([]);
  const [stores, setStores] = useState([]);
  const [products, setProducts] = useState([]);
  const [refresh, setRefresh] = useState(0);
  const [message, setMessage] = useState({ text: '', isError: false });
  const [form, setForm] = useState({
    store: isCentral ? '' : myStore, product: '', employeeId: '', qty: '',
  });

  useEffect(() => {
    async function load() {
      const requests = [api.get('/issues')];
      if (canManage) requests.push(api.get('/stores'), api.get('/products'));
      const [i, s, p] = await Promise.all(requests);
      setIssues(i.data);
      if (s) setStores(isCentral ? s.data : s.data.filter((x) => x._id === myStore));
      if (p) setProducts(p.data);
    }
    load();
  }, [refresh, canManage, isCentral, myStore]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const show = (text, isError) => setMessage({ text, isError });

  async function issue(e) {
    e.preventDefault();
    try {
      await api.post('/issues', { ...form, qty: Number(form.qty) });
      show('Items issued', false);
      setForm({ ...form, employeeId: '', qty: '' });
      setRefresh((n) => n + 1);
    } catch (err) {
      show(err.response?.data?.message || 'Something went wrong', true);
    }
  }

  async function giveBack(id, qty) {
    try {
      await api.post(`/issues/${id}/return`, { qty });
      show('Return recorded', false);
      setRefresh((n) => n + 1);
    } catch (err) {
      show(err.response?.data?.message || 'Something went wrong', true);
    }
  }

  return (
    <>
      <h2>{canManage ? 'Issue and return' : 'My items'}</h2>

      {canManage && (
        <form className="inline-form" onSubmit={issue}>
          <select name="store" value={form.store} onChange={change} required>
            <option value="">Store</option>
            {stores.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
          <select name="product" value={form.product} onChange={change} required>
            <option value="">Product</option>
            {products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <input name="employeeId" placeholder="Employee ID" value={form.employeeId}
            onChange={change} required />
          <input name="qty" type="number" min="1" placeholder="Quantity"
            value={form.qty} onChange={change} required />
          <button type="submit">Issue</button>
        </form>
      )}
      {message.text && <p className={message.isError ? 'error' : 'success'}>{message.text}</p>}

      <table>
        <thead>
          <tr>
            <th>Date</th><th>Store</th><th>Product</th><th>Employee</th>
            <th>Issued</th><th>Returned</th>{canManage && <th>Return</th>}
          </tr>
        </thead>
        <tbody>
          {issues.map((i) => (
            <tr key={i._id}>
              <td>{new Date(i.createdAt).toLocaleDateString('en-IN')}</td>
              <td>{i.store?.name}</td>
              <td>{i.product?.name}</td>
              <td>{i.employee?.name} ({i.employee?.employeeId})</td>
              <td>{i.qty}</td>
              <td>{i.returnedQty}</td>
              {canManage && <td><ReturnCell issue={i} onReturn={giveBack} /></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}