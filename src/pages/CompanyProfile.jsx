import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import FileTable from '../components/FileTable.jsx';

export default function CompanyProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [c, setC] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api.getCompany(id).then(setC).catch((e) => setError(e.message)); }, [id]);

  if (error) return <p className="error">{error}</p>;
  if (!c) return <p className="muted">Loading…</p>;

  return (
    <>
      <div className="row">
        <div>
          <h1>{c.name}</h1>
          <p className="muted">Company code: {c.companyCode}</p>
        </div>
        <div className="actions">
          <Link className="btn" to={`/upload?company=${c.id}`}>Upload file</Link>
          {user.role === 'admin' && <Link className="btn ghost" to={`/companies/${c.id}/edit`}>Edit</Link>}
        </div>
      </div>
      <dl className="details">
        <dt>Contact</dt><dd>{c.contactPerson || '—'}</dd>
        <dt>Phone</dt><dd>{c.phone || '—'}</dd>
        <dt>Email</dt><dd>{c.email || '—'}</dd>
        <dt>Address</dt><dd>{c.address || '—'}</dd>
        <dt>Date created</dt><dd>{c.createdAt ? new Date(c.createdAt).toLocaleString() : '—'}</dd>
        <dt>Last modified</dt><dd>{c.updatedAt ? new Date(c.updatedAt).toLocaleString() : '—'}</dd>
      </dl>
      <h2>Files</h2>
      <FileTable files={c.files || []} showCompany={false} />
    </>
  );
}
