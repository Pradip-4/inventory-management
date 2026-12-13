import { useEffect, useState } from 'react';
import api from '../api';

const ROLES = ['STORE_KEEPER', 'APPROVER', 'EMPLOYEE', 'CENTRAL_MANAGER', 'ADMIN'];
const CENTRAL_ROLES = ['ADMIN', 'CENTRAL_MANAGER'];

export default function Employees() {
  const [users, setUsers] = useState([]);
  const [stores, setStores] = useState([]);
  const [refresh, setRefresh] = useState(0);
  const [message, setMessage] = useState({ text: '', isError: false });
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
  const needsStore = !CENTRAL_ROLES.includes(form.role);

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

  async function resetPassword(employeeId) {
    const password = window.prompt(`New password for ${employeeId} (8+ characters):`);
    if (!password) return;
    try {
      await api.patch(`/auth/users/${employeeId}/password`, { password });
      show(`Password updated for ${employeeId}`, false);
    } catch (err) {
      show(err.response?.data?.message || 'Something went wrong', true);
    }
  }

  async function setEmail(employeeId) {
    const email = window.prompt(`Email address for ${employeeId}:`);
    if (!email) return;
    try {
      await api.patch(`/auth/users/${employeeId}/email`, { email });
      show(`Email saved for ${employeeId}`, false);
      setRefresh((n) => n + 1);
    } catch (err) {
      show(err.response?.data?.message || 'Something went wrong', true);
    }
  }

  async function setActive(employeeId, active) {
    try {
      await api.patch(`/auth/users/${employeeId}/active`, { active });
      setRefresh((n) => n + 1);
    } catch (err) {
      show(err.response?.data?.message || 'Something went wrong', true);
    }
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
                <button className="small" onClick={() => resetPassword(u.employeeId)}>
                  Reset password
                </button>{' '}
                <button className="small" onClick={() => setEmail(u.employeeId)}>
                  Set email
                </button>{' '}
                <button className={`small ${u.active ? 'danger' : ''}`}
                  onClick={() => setActive(u.employeeId, !u.active)}>
                  {u.active ? 'Deactivate' : 'Activate'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}