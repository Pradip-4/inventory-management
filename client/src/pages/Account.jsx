import { useState } from 'react';
import api from '../api';

export default function Account() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [message, setMessage] = useState({ text: '', isError: false });

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (form.newPassword !== form.confirm) {
      return setMessage({ text: 'The new passwords do not match', isError: true });
    }
    try {
      await api.post('/auth/change-password', {
        currentPassword: form.currentPassword, newPassword: form.newPassword,
      });
      setMessage({ text: 'Password changed', isError: false });
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setMessage({ text: err.response?.data?.message || 'Something went wrong', isError: true });
    }
  }

  return (
    <>
      <h2>My account</h2>
      <p>{localStorage.getItem('name')} · {localStorage.getItem('role')}</p>
      <form className="card" style={{ margin: 0 }} onSubmit={submit}>
        <h3>Change password</h3>
        <input type="password" name="currentPassword" placeholder="Current password"
          value={form.currentPassword} onChange={change} required />
        <input type="password" name="newPassword" placeholder="New password (8+ characters)"
          value={form.newPassword} onChange={change} required />
        <input type="password" name="confirm" placeholder="Repeat new password"
          value={form.confirm} onChange={change} required />
        {message.text && <p className={message.isError ? 'error' : 'success'}>{message.text}</p>}
        <button type="submit">Update password</button>
      </form>
    </>
  );
}