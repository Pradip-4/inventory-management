import { useEffect, useState } from 'react';
import api from '../api';

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [refresh, setRefresh] = useState(0);
  const [message, setMessage] = useState({ text: '', isError: false });
  const [form, setForm] = useState({ name: '', phone: '', email: '', gstin: '' });

  useEffect(() => {
    async function load() {
      const { data } = await api.get('/suppliers');
      setSuppliers(data);
    }
    load();
  }, [refresh]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    try {
      await api.post('/suppliers', form);
      setMessage({ text: 'Supplier added', isError: false });
      setForm({ name: '', phone: '', email: '', gstin: '' });
      setRefresh((n) => n + 1);
    } catch (err) {
      setMessage({ text: err.response?.data?.message || 'Something went wrong', isError: true });
    }
  }

  return (
    <>
      <h2>Suppliers</h2>
      <form className="inline-form" onSubmit={submit}>
        <input name="name" placeholder="Supplier name" value={form.name} onChange={change} required />
        <input name="phone" placeholder="Phone" value={form.phone} onChange={change} />
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} />
        <input name="gstin" placeholder="GSTIN" value={form.gstin} onChange={change} />
        <button type="submit">Add</button>
      </form>
      {message.text && <p className={message.isError ? 'error' : 'success'}>{message.text}</p>}

      <table>
        <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>GSTIN</th></tr></thead>
        <tbody>
          {suppliers.map((s) => (
            <tr key={s._id}>
              <td>{s.name}</td><td>{s.phone}</td><td>{s.email}</td><td>{s.gstin}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}