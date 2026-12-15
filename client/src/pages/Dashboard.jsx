import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api from '../api';

export default function Dashboard() {
  const role = localStorage.getItem('role');
  const myStore = localStorage.getItem('store');
  const isCentral = ['ADMIN', 'CENTRAL_MANAGER'].includes(role);

  const [summary, setSummary] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [stores, setStores] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [s, l, st] = await Promise.all([
          api.get('/reports/summary'),
          api.get('/stock?low=true'),
          api.get('/stores'),
        ]);
        setSummary(s.data);
        setLowStock(Array.isArray(l.data) ? l.data : []);
        setStores(st.data);
      } catch (err) {
        if (err.response?.status === 403) {
          setError('The dashboard is available to store staff and managers.');
        } else {
          setError('Could not load data. Check that the server is running.');
        }
      }
    }
    load();
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!summary) return <p className="muted">Loading…</p>;

  const visibleStores = isCentral ? stores : stores.filter((s) => s._id === myStore);

  return (
    <>
      <h2>Dashboard</h2>

      <div className="stats">
        <div className="stat"><span>{summary.totalProducts}</span>Products</div>
        <div className={`stat ${summary.lowStockCount ? 'warn' : ''}`}>
          <span>{summary.lowStockCount}</span>Low stock items
        </div>
        <div className="stat"><span>{summary.pendingTransfers}</span>Pending transfers</div>
      </div>

      <h3>{isCentral ? 'Stores' : 'Your store'}</h3>
      <div className="store-grid">
        {visibleStores.map((store) => {
          const row = summary.storeWise.find((r) => r.storeId === store._id);
          const classes = ['store-tile', row?.low > 0 ? 'has-low' : '', row ? '' : 'empty'].join(' ');
          return (
            <Link key={store._id} to={`/stock?store=${store._id}`} className={classes}>
              <strong>{store.name}</strong>
              {row ? (
                <>
                  <span>{row.items} products</span>
                  <span>{row.totalQty} units in total</span>
                </>
              ) : (
                <span>No stock recorded yet</span>
              )}
              {row?.low > 0 && <span className="badge low">{row.low} low</span>}
            </Link>
          );
        })}
      </div>

      <h3>Low stock alerts</h3>
      {lowStock.length === 0 ? (
        <p className="muted">Nothing is running low.</p>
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
    </>
  );
}