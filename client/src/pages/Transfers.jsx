import { useEffect, useState } from 'react';
import api from '../api';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';

const REJECT_REASONS = [
  'Not enough stock available',
  'Stock is reserved for another request',
  'Requested quantity is too high',
  'Item is not available right now',
];

// The dialog an approver uses to approve (all or part) or reject
function DecisionDialog({ transfer, mode, onSubmit, onCancel }) {
  const available = transfer.available ?? null;
  const [qty, setQty] = useState(
    available !== null && available > 0 && available < transfer.qty ? available : transfer.qty
  );
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const less = mode === 'approve' && Number(qty) < transfer.qty;
  const needsReason = mode === 'reject' || less;
  const short = available !== null && available < transfer.qty;

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSubmit({ qty: mode === 'approve' ? Number(qty) : undefined, reason: reason.trim() });
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="modal-body" style={{ padding: 0 }}>
      <p>
        <strong>{transfer.qty} × {transfer.product?.name}</strong> requested for {transfer.to?.name}.
      </p>
      {available !== null && (
        <p className={`hint ${short ? 'warn' : ''}`}>
          {transfer.from?.name} has {available} {transfer.product?.unit ?? ''} in stock
          {short ? ', which is less than requested.' : '.'}
        </p>
      )}

      {mode === 'approve' && (
        <label>
          Quantity to send
          <input type="number" min="1" max={transfer.qty} value={qty}
            onChange={(e) => setQty(e.target.value)} required />
        </label>
      )}

      {mode === 'reject' && (
        <div className="chips">
          {REJECT_REASONS.map((r) => (
            <button type="button" key={r} onClick={() => setReason(r)}>{r}</button>
          ))}
        </div>
      )}

      {needsReason && (
        <label>
          {mode === 'reject' ? 'Reason for rejecting' : 'Why are you sending less than requested?'}
          <textarea value={reason} onChange={(e) => setReason(e.target.value)}
            minLength={5} maxLength={300} required autoFocus />
        </label>
      )}
      {needsReason && <p className="hint">This reason is emailed to the person who made the request.</p>}

      {error && <p className="error" role="alert">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className={mode === 'reject' ? 'danger-solid' : ''} disabled={busy}>
          {busy ? 'Saving…' : mode === 'reject' ? 'Reject request' : 'Approve'}
        </button>
      </div>
    </form>
  );
}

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
  const [deciding, setDeciding] = useState(null); // { transfer, mode }
  const [message, setMessage] = useState({ text: '', isError: false });
  const [form, setForm] = useState({ from: '', to: isCentral ? '' : myStore, product: '', qty: '' });

  useEffect(() => {
    async function load() {
      const [t, s, p] = await Promise.all([
        api.get('/transfers', { params: { page, limit: 10, status } }),
        api.get('/stores'),
        api.get('/products'),
      ]);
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

  // Throws on failure, so the dialog can show the server's message and stay open
  async function decide({ qty, reason }) {
    await api.patch(`/transfers/${deciding.transfer._id}/${deciding.mode}`, { qty, reason });
    show(deciding.mode === 'approve' ? 'Request approved' : 'Request rejected', false);
    setDeciding(null);
    setRefresh((n) => n + 1);
  }

  const canDecide = (t) =>
    t.status === 'PENDING' &&
    t.requestedBy !== myId &&
    (isCentral || (role === 'APPROVER' && myStore === t.from?._id));

  const qtyText = (t) =>
    t.status === 'APPROVED' && t.approvedQty < t.qty ? `${t.approvedQty} of ${t.qty}` : t.qty;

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
          <tr>
            <th>Date</th><th>From</th><th>To</th><th>Product</th><th>Qty</th>
            <th>Status</th><th>Note</th><th></th>
          </tr>
        </thead>
        <tbody>
          {transfers.map((t) => (
            <tr key={t._id}>
              <td>{new Date(t.createdAt).toLocaleDateString('en-IN')}</td>
              <td>{t.from?.name}</td>
              <td>{t.to?.name}</td>
              <td>{t.product?.name}</td>
              <td>{qtyText(t)}</td>
              <td><span className={`badge ${t.status}`}>{t.status}</span></td>
              <td>
                {t.reason}
                {canDecide(t) && t.available !== undefined && (
                  <span className={`hint ${t.available < t.qty ? 'warn' : ''}`}>
                    In source store: {t.available}
                  </span>
                )}
              </td>
              <td>
                {canDecide(t) && (
                  <>
                    <button className="small" onClick={() => setDeciding({ transfer: t, mode: 'approve' })}>
                      Approve
                    </button>{' '}
                    <button className="small danger" onClick={() => setDeciding({ transfer: t, mode: 'reject' })}>
                      Reject
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination page={pager.page} pages={pager.pages} total={pager.total} onChange={setPage} />

      <Modal
        open={Boolean(deciding)}
        title={deciding?.mode === 'reject' ? 'Reject this request' : 'Approve this request'}
        onClose={() => setDeciding(null)}
      >
        {deciding && (
          <DecisionDialog
            transfer={deciding.transfer}
            mode={deciding.mode}
            onSubmit={decide}
            onCancel={() => setDeciding(null)}
          />
        )}
      </Modal>
    </>
  );
}