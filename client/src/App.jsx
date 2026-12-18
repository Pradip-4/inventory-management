import { BrowserRouter, Routes, Route } from 'react-router';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Stock from './pages/Stock';
import Transfers from './pages/Transfers';
import Issues from './pages/Issues';
import Suppliers from './pages/Suppliers';
import Purchases from './pages/Purchases';
import Employees from './pages/Employees';
import Reports from './pages/Reports';
import Account from './pages/Account';
import Audit from './pages/Audit';
import Products from './pages/Products';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/stock" element={<Stock />} />
          <Route path="/transfers" element={<Transfers />} />
          <Route path="/issues" element={<Issues />} />
          <Route path="/suppliers" element={<Suppliers />} />
          <Route path="/purchases" element={<Purchases />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/reports" element={<Reports />} />
                    <Route path="/account" element={<Account />} />
                              <Route path="/audit" element={<Audit />} />
                                        <Route path="/products" element={<Products />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}