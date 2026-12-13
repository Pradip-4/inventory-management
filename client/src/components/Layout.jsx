import { NavLink, Navigate, Outlet } from 'react-router';

export default function Layout() {
  if (!localStorage.getItem('token')) return <Navigate to="/login" />;

  const role = localStorage.getItem('role');
  const isCentral = ['ADMIN', 'CENTRAL_MANAGER'].includes(role);
  const isAdmin = role === 'ADMIN';

  const logout = () => {
    localStorage.clear();
    window.location.href = '/login';
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <h3>DYP ATU Inventory</h3>
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/stock">Stock</NavLink>
          <NavLink to="/transfers">Transfers</NavLink>
          <NavLink to="/issues">Issue / Return</NavLink>
          {role !== 'EMPLOYEE' && <NavLink to="/reports">Reports</NavLink>}
          {isCentral && <NavLink to="/purchases">Purchases</NavLink>}
          {isCentral && <NavLink to="/suppliers">Suppliers</NavLink>}
          {isAdmin && <NavLink to="/employees">Employees</NavLink>}
                    <NavLink to="/account">My account</NavLink>
        </nav>
        <div className="user">
          <strong>{localStorage.getItem('name')}</strong>
          <small>{role}</small>
          <button onClick={logout}>Log out</button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}