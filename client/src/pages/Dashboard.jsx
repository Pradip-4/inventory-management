import { useEffect, useState } from 'react';
import api from '../api';

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [s, l] = await Promise.all([
          api.get('/reports/summary'),
          api.get('/stock?low=true'),
        ]);
        setSummary(s.data);
        setLowStock(l.data);
      } catch (err) {
        if (err.response?.status === 403) {
          setError('The dashboard is available to store staff and managers.');
        } else {
          setError('Could not load data');
        }
      }
    }
    load();
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!summary) return <p>Loading...</p>;

  return (
    <>
      <h2>Dashboard</h2>

      <div className="stats">
        <div className="stat"><span>{summary.totalProducts}</span>Products</div>
        <div className="stat warn"><span>{summary.lowStockCount}</span>Low stock items</div>
        <div className="stat"><span>{summary.pendingTransfers}</span>Pending transfers</div>
      </div>

      <h3>Low stock alerts</h3>
      {lowStock.length === 0 ? (
        <p>Nothing is running low.</p>
      ) : (
        <table>
          <thead>
            <tr><th>Store</th><th>Product</th><th>Quantity</th><th>Minimum</th></tr>
          </thead>
          <tbody>
            {lowStock.map((row) => (
              <tr key={row._id}>
                <td>{row.store?.name}</td>
                <td>{row.product?.name}</td>
                <td className="error">{row.qty} {row.product?.unit}</td>
                <td>{row.minQty}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3>Stock by store</h3>
      <table>
        <thead>
          <tr><th>Store</th><th>Product lines</th><th>Total quantity</th></tr>
        </thead>
        <tbody>
          {summary.storeWise.map((row) => (
            <tr key={row.store}>
              <td>{row.store}</td><td>{row.items}</td><td>{row.totalQty}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}