import { useEffect, useState } from 'react';
import api from '../api';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

const ROLES = ['STORE_KEEPER', 'APPROVER', 'EMPLOYEE', 'CENTRAL_MANAGER', 'ADMIN'];
const CENTRAL_ROLES = ['ADMIN', 'CENTRAL_MANAGER'];

// One small form used inside the dialogs
function ValueForm({ label, type = 'text', minLength, buttonLabel, onSubmit, onCancel }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSubmit(value); // the parent closes the dialog on success
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="modal-body" style={{ padding: 0 }}>
      <label>
        {label}
        <input type={type} value={value} minLength={minLength} autoFocus required
          onChange={(e) => setValue(e.target.value)} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" disabled={busy}>{busy ? 'Saving…' : buttonLabel}</button>
      </div>
    </form>
  );
}

export default function Employees() {
  const [users, setUsers] = useState([]);
  const [stores, setStores] = useState([]);
  const [refresh, setRefresh] = useState(0);
  const [message, setMessage] = useState({ text: '', isError: false });
  const [dialog, setDialog] = useState(null); // { type: 'password' | 'email' | 'deactivate', user }
  const [form, setForm] = useState({
    employeeId: '', name: '', email: '', password: '', role: 'STORE_KEEPER', store: '',
  });

  useEffect(() => {
    async function load() {
      const [u, s] = await Promise.all([api.get('/auth/users'), api.get('/stores')]);
      setUsers(u.data);
      setStores(s.data);
    }
    load();
  }, [refresh]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const show = (text, isError) => setMessage({ text, isError });
  const close = () => setDialog(null);
  const needsStore = !CENTRAL_ROLES.includes(form.role);
  const target = dialog?.user;

  async function submit(e) {
    e.preventDefault();
    try {
      await api.post('/auth/register', { ...form, store: needsStore ? form.store : undefined });
      show('Employee created', false);
      setForm({ ...form, employeeId: '', name: '', email: '', password: '' });
      setRefresh((n) => n + 1);
    } catch (err) {
      show(err.response?.data?.message || 'Something went wrong', true);
    }
  }

  async function resetPassword(password) {
    await api.patch(`/auth/users/${target.employeeId}/password`, { password });
    close();
    show(`Password updated for ${target.employeeId}`, false);
  }

  async function saveEmail(email) {
    await api.patch(`/auth/users/${target.employeeId}/email`, { email });
    close();
    show(`Email saved for ${target.employeeId}`, false);
    setRefresh((n) => n + 1);
  }

  async function setActive(user, active) {
    try {
      await api.patch(`/auth/users/${user.employeeId}/active`, { active });
      setRefresh((n) => n + 1);
    } catch (err) {
      show(err.response?.data?.message || 'Something went wrong', true);
    }
    close();
  }

  return (
    <>
      <h2>Employees</h2>

      <form className="inline-form" onSubmit={submit}>
        <input name="employeeId" placeholder="Employee ID" value={form.employeeId}
          onChange={change} required />
        <input name="name" placeholder="Full name" value={form.name} onChange={change} required />
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} />
        <input name="password" type="password" placeholder="Temporary password"
          value={form.password} onChange={change} required />
        <select name="role" value={form.role} onChange={change}>
          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        {needsStore && (
          <select name="store" value={form.store} onChange={change} required>
            <option value="">School / store</option>
            {stores.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
        )}
        <button type="submit">Add employee</button>
      </form>
      {message.text && <p className={message.isError ? 'error' : 'success'}>{message.text}</p>}

      <table>
        <thead>
          <tr>
            <th>Employee ID</th><th>Name</th><th>Email</th><th>Role</th>
            <th>Store</th><th>Status</th><th></th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u._id}>
              <td>{u.employeeId}</td>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td>{u.role}</td>
              <td>{u.store?.name ?? 'All stores'}</td>
              <td>
                <span className={`badge ${u.active ? 'APPROVED' : 'REJECTED'}`}>
                  {u.active ? 'Active' : 'Inactive'}
                </span>
              </td>
              <td>
                <button className="small" onClick={() => setDialog({ type: 'password', user: u })}>
                  Reset password
                </button>{' '}
                <button className="small" onClick={() => setDialog({ type: 'email', user: u })}>
                  Set email
                </button>{' '}
                {u.active ? (
                  <button className="small danger" onClick={() => setDialog({ type: 'deactivate', user: u })}>
                    Deactivate
                  </button>
                ) : (
                  <button className="small" onClick={() => setActive(u, true)}>Activate</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <Modal open={dialog?.type === 'password'} title={`Reset password for ${target?.name}`} onClose={close}>
        <ValueForm label="New password (8 or more characters)" type="password" minLength={8}
          buttonLabel="Save password" onSubmit={resetPassword} onCancel={close} />
      </Modal>

      <Modal open={dialog?.type === 'email'} title={`Email for ${target?.name}`} onClose={close}>
        <ValueForm label="Email address" type="email" buttonLabel="Save email"
          onSubmit={saveEmail} onCancel={close} />
      </Modal>

      <ConfirmDialog
        open={dialog?.type === 'deactivate'}
        title="Deactivate this employee?"
        message={`${target?.name} will no longer be able to log in. Their stock history is kept, and you can activate them again later.`}
        confirmLabel="Deactivate"
        danger
        onConfirm={() => setActive(target, false)}
        onClose={close}
      />
    </>
  );
}