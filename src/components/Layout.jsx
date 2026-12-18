import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <img className="side-logo" src={`${import.meta.env.BASE_URL}phc-logo.jpg`} alt="" />
          <span>PHC Records</span>
        </div>
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/companies">Companies</NavLink>
          <NavLink to="/upload">Upload files</NavLink>
          <NavLink to="/search">Search files</NavLink>
        </nav>
        <div className="who">
          <div>{user.name}</div>
          <div className="muted">{user.role === 'admin' ? 'Admin' : 'Filing team'}</div>
          <button className="link" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  );
}
