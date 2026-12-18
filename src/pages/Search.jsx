import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, CATEGORIES } from '../api/client.js';
import FileTable from '../components/FileTable.jsx';

export default function Search() {
  const [params, setParams] = useSearchParams();
  const [companies, setCompanies] = useState([]);
  const [files, setFiles] = useState(null);
  const [error, setError] = useState('');
  const f = { search: '', company: '', category: '', from: '', to: '', ...Object.fromEntries(params) };

  useEffect(() => { api.listCompanies().then(setCompanies).catch(() => {}); }, []);
  useEffect(() => {
    setFiles(null);
    const t = setTimeout(() => api.searchFiles(f).then(setFiles).catch((e) => setError(e.message)), 250);
    return () => clearTimeout(t);
  }, [params]);

  const set = (k) => (e) => {
    const next = { ...f, [k]: e.target.value };
    setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v)), { replace: true });
  };

  return (
    <>
      <h1>Search files</h1>
      <div className="filters">
        <input placeholder="File name, company or note" value={f.search} onChange={set('search')} />
        <select value={f.company} onChange={set('company')}>
          <option value="">All companies</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={f.category} onChange={set('category')}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <label>From<input type="date" value={f.from} onChange={set('from')} /></label>
        <label>To<input type="date" value={f.to} onChange={set('to')} /></label>
      </div>
      {error && <p className="error">{error}</p>}
      {files ? <FileTable files={files} /> : <p className="muted">Searching…</p>}
    </>
  );
}
