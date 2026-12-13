import { useState } from 'react';
import { useNavigate } from 'react-router';
import api from '../api';

export default function Login() {
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault(); // stops the page reloading
    setError('');
    try {
      const { data } = await api.post('/auth/login', { employeeId, password });
      localStorage.setItem('token', data.token);
      localStorage.setItem('name', data.name);
      localStorage.setItem('role', data.role);
      localStorage.setItem('store', data.store ?? '');
      localStorage.setItem('id',data.id);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Cannot reach the server');
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>Inventory Management System</h2>
      <p>Employees only</p>
      <input placeholder="Employee ID" value={employeeId}
        onChange={(e) => setEmployeeId(e.target.value)} required />
      <input type="password" placeholder="Enter Password" value={password}
        onChange={(e) => setPassword(e.target.value)} required />
      {error && <p className="error">{error}</p>}
      <button type="submit">Log in</button>
    </form>
  );
}