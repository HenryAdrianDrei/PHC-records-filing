import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Companies() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [list, setList] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      api.listCompanies(search).then(setList).catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <>
      <div className="row">
        <h1>Companies</h1>
        {user.role === 'admin' && <Link className="btn" to="/companies/new">Add company</Link>}
      </div>
      <div className="searchbar">
        <input placeholder="Search by name, registration number or contact" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {error && <p className="error">{error}</p>}
      {!list ? <p className="muted">Loading…</p> : list.length === 0 ? (
        <p className="empty">No companies match. {user.role === 'admin' ? 'Add one to get started.' : 'Ask an admin to add it.'}</p>
      ) : (
        <div className="folders">
          {list.map((c) => (
            <Link key={c.id} to={`/companies/${c.id}`} className="folder">
              <span className="tab">{c.regNumber}</span>
              <strong>{c.name}</strong>
              <span className="muted">{c.contactPerson}</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
