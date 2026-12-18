import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import FileTable from '../components/FileTable.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [files, setFiles] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api.searchFiles().then((f) => setFiles(f.slice(0, 5))).catch((e) => setError(e.message)); }, []);

  return (
    <div className="dashboard-page">
      <h1 className="dashboard-heading">Welcome, {user.name.split(' ')[0]}</h1>
      <form className="searchbar" onSubmit={(e) => { e.preventDefault(); nav(`/search?search=${encodeURIComponent(q)}`); }}>
        <input placeholder="Search by file name, company or note" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn">Search</button>
      </form>
      <div className="actions">
        <Link className="btn" to="/upload">Upload files</Link>
        {user.role === 'admin' && <Link className="btn ghost" to="/companies/new">Add company</Link>}
      </div>
      <h2>Recent uploads</h2>
      {error && <p className="error">{error}</p>}
      {files ? <FileTable files={files} /> : <p className="muted">Loading…</p>}
    </div>
  );
}
