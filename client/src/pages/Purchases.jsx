import { useEffect, useState } from 'react';
import api from '../api';

const emptyItem = { product: '', qty: '', unitPrice: '' };
const money = (n) => n.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });

export default function Purchases() {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [stores, setStores] = useState([]);
  const [products, setProducts] = useState([]);
  const [refresh, setRefresh] = useState(0);
  const [message, setMessage] = useState({ text: '', isError: false });
  const [head, setHead] = useState({ supplier: '', invoiceNo: '', store: '' });
  const [items, setItems] = useState([{ ...emptyItem }]);

  useEffect(() => {
    async function load() {
      const [p, su, st, pr] = await Promise.all([
        api.get('/purchases'), api.get('/suppliers'), api.get('/stores'), api.get('/products'),
      ]);
      setPurchases(p.data);
      setSuppliers(su.data);
      setStores(st.data);
      setProducts(pr.data);
    }
    load();
  }, [refresh]);

  const changeHead = (e) => setHead({ ...head, [e.target.name]: e.target.value });

  const changeItem = (index, e) =>
    setItems(items.map((item, i) => (i === index ? { ...item, [e.target.name]: e.target.value } : item)));

  const addRow = () => setItems([...items, { ...emptyItem }]);
  const removeRow = (index) => setItems(items.filter((_, i) => i !== index));

  const total = items.reduce((sum, i) => sum + Number(i.qty || 0) * Number(i.unitPrice || 0), 0);

  async function submit(e) {
    e.preventDefault();
    try {
      await api.post('/purchases', {
        ...head,
        items: items.map((i) => ({
          product: i.product, qty: Number(i.qty), unitPrice: Number(i.unitPrice),
        })),
      });
      setMessage({ text: 'Purchase saved and stock updated', isError: false });
      setHead({ ...head, invoiceNo: '' });
      setItems([{ ...emptyItem }]);
      setRefresh((n) => n + 1);
    } catch (err) {
      setMessage({ text: err.response?.data?.message || 'Something went wrong', isError: true });
    }
  }

  return (
    <>
      <h2>Purchases</h2>

      <form className="panel" onSubmit={submit}>
        <div className="inline-form">
          <select name="supplier" value={head.supplier} onChange={changeHead} required>
            <option value="">Supplier</option>
            {suppliers.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
          <input name="invoiceNo" placeholder="Invoice number" value={head.invoiceNo}
            onChange={changeHead} required />
          <select name="store" value={head.store} onChange={changeHead} required>
            <option value="">Receive into store</option>
            {stores.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
        </div>

        {items.map((item, index) => (
          <div className="inline-form" key={index}>
            <select name="product" value={item.product} onChange={(e) => changeItem(index, e)} required>
              <option value="">Product</option>
              {products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
            </select>
            <input name="qty" type="number" min="1" placeholder="Quantity"
              value={item.qty} onChange={(e) => changeItem(index, e)} required />
            <input name="unitPrice" type="number" min="0" step="0.01" placeholder="Price per unit"
              value={item.unitPrice} onChange={(e) => changeItem(index, e)} required />
            {items.length > 1 && (
              <button type="button" className="small danger" onClick={() => removeRow(index)}>Remove</button>
            )}
          </div>
        ))}

        <div className="inline-form">
          <button type="button" className="small" onClick={addRow}>+ Add item</button>
          <strong>Total: {money(total)}</strong>
          <button type="submit">Save purchase</button>
        </div>
      </form>
      {message.text && <p className={message.isError ? 'error' : 'success'}>{message.text}</p>}

      <table>
        <thead>
          <tr><th>Date</th><th>Supplier</th><th>Invoice</th><th>Store</th><th>Items</th><th>Total</th></tr>
        </thead>
        <tbody>
          {purchases.map((p) => (
            <tr key={p._id}>
              <td>{new Date(p.createdAt).toLocaleDateString('en-IN')}</td>
              <td>{p.supplier?.name}</td>
              <td>{p.invoiceNo}</td>
              <td>{p.store?.name}</td>
              <td>{p.items.map((i) => `${i.product?.name} × ${i.qty}`).join(', ')}</td>
              <td>{money(p.totalAmount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}