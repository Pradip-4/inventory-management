import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Boxes, ArrowLeftRight, Bell } from 'lucide-react';
import api from '../api';

export default function Login() {
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/login', { employeeId, password });
      localStorage.setItem('token', data.token);
      localStorage.setItem('name', data.name);
      localStorage.setItem('role', data.role);
      localStorage.setItem('store', data.store ?? '');
      localStorage.setItem('id', data.id);
      navigate('/');
    } catch (err) {
      setError(
        err.response
          ? err.response.data?.message || `Server error (${err.response.status})`
          : 'Cannot reach the server. Check your connection and try again.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      {/* Left panel */}
      <aside className="login-brand">
        <div>
          <div className="brand-logo">
            <img src="/logo.png" alt="Inventory management system logo"
              onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }} />
          </div>
          <h1>Inventory and stock management</h1>
          <p>Follow stock from purchase to issue, in the central store and in every school.</p>

          <ul className="brand-points">
            <li>
              <Boxes size={20} aria-hidden="true" />
              <span>
                <strong>Every store in one place</strong>
                The central store and all nine schools, with up-to-date quantities.
              </span>
            </li>
            <li>
              <ArrowLeftRight size={20} aria-hidden="true" />
              <span>
                <strong>Transfers with approval</strong>
                Request stock from another store and follow the decision.
              </span>
            </li>
            <li>
              <Bell size={20} aria-hidden="true" />
              <span>
                <strong>Low-stock warnings</strong>
                See which items are running out before they do.
              </span>
            </li>
          </ul>
        </div>
        <small>Available to Organization employees only.</small>
      </aside>

      {/* Right panel */}
      <main className="login-main">
        <form className="login-form" onSubmit={handleSubmit}>
          <h2>Log in</h2>
          <p className="muted">Use your employee ID and the password the administrator gave you.</p>

          <label>
            Employee ID
            <input value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}
              autoComplete="username" required />
          </label>

          <label>
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password" required />
          </label>

          {error && <p className="error" role="alert">{error}</p>}

          <button type="submit" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>

          <p className="muted">Forgot your password? Ask the system administrator to reset it.</p>
        </form>
      </main>
    </div>
  );
}