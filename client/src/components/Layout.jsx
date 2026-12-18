import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router';
import {
  LayoutDashboard, Boxes, ArrowLeftRight, ClipboardList, ShoppingCart, Package,
  Truck, ChartColumn, Users, ScrollText, CircleUser, LogOut, ChevronDown,
} from 'lucide-react';
import ErrorBoundary from './ErrorBoundary';
import SearchBox from './SearchBox';
import NotificationBell from './NotificationBell';

const ROLE_LABELS = {
  ADMIN: 'Administrator',
  CENTRAL_MANAGER: 'Central store manager',
  STORE_KEEPER: 'Store keeper',
  APPROVER: 'Approver',
  EMPLOYEE: 'Employee',
};

function Item({ to, icon: Icon, end, children }) {
  return (
    <NavLink to={to} end={end}>
      <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
      {children}
    </NavLink>
  );
}

// The account menu in the top-right corner
function UserMenu({ name, roleLabel, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  useEffect(() => {
    if (!open) return;
    const onClick = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="user-menu" ref={ref}>
      <button type="button" className="user-trigger" aria-haspopup="menu"
        aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="avatar">{initials}</span>
        <span className="user-text">
          <strong>{name}</strong>
          <small>{roleLabel}</small>
        </span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>

      {open && (
        <div className="menu" role="menu">
          <div className="menu-head">
            <strong>{name}</strong>
            <small>{roleLabel}</small>
          </div>
          <Link to="/account" role="menuitem" onClick={() => setOpen(false)}>
            <CircleUser size={18} aria-hidden="true" /> My account
          </Link>
          <button type="button" role="menuitem" onClick={onLogout}>
            <LogOut size={18} aria-hidden="true" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const location = useLocation();
  if (!localStorage.getItem('token')) return <Navigate to="/login" />;

  const role = localStorage.getItem('role');
  const name = localStorage.getItem('name') || '';
  const isCentral = ['ADMIN', 'CENTRAL_MANAGER'].includes(role);
  const isAdmin = role === 'ADMIN';

  const logout = () => {
    localStorage.clear();
    window.location.href = '/login';
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">PMP</span>
          <div>
            <strong>StockSphere</strong>
            <small>Inventory</small>
          </div>
        </div>

        <nav>
          <Item to="/" end icon={LayoutDashboard}>Dashboard</Item>
          <Item to="/stock" icon={Boxes}>Stock</Item>
          <Item to="/transfers" icon={ArrowLeftRight}>Transfers</Item>
          <Item to="/issues" icon={ClipboardList}>Issue and return</Item>
          {role !== 'EMPLOYEE' && <Item to="/reports" icon={ChartColumn}>Reports</Item>}

          {isCentral && (
            <>
              <p className="nav-group">Purchasing</p>
              <Item to="/products" icon={Package}>Products</Item>
              <Item to="/purchases" icon={ShoppingCart}>Purchases</Item>
              <Item to="/suppliers" icon={Truck}>Suppliers</Item>
            </>
          )}
          {isAdmin && (
            <>
              <p className="nav-group">Administration</p>
              <Item to="/employees" icon={Users}>Employees</Item>
              <Item to="/audit" icon={ScrollText}>Audit log</Item>
            </>
          )}
        </nav>
      </aside>

      <div className="main">
        <header className="topbar">
          <SearchBox />
          <div className="topbar-right">
            <NotificationBell />
            <UserMenu name={name} roleLabel={ROLE_LABELS[role] ?? role} onLogout={logout} />
          </div>
        </header>
        <main className="content">
          <ErrorBoundary key={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}