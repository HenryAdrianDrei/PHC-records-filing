import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, CATEGORIES, MAX_FILE_MB } from '../api/client.js';

export default function Upload() {
  const [params] = useSearchParams();
  const [companies, setCompanies] = useState([]);
  const [companyId, setCompanyId] = useState(params.get('company') || '');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef();

  useEffect(() => { api.listCompanies().then(setCompanies).catch((e) => setError(e.message)); }, []);

  function pick(e) {
    const chosen = [...e.target.files];
    const tooBig = chosen.find((f) => f.size > MAX_FILE_MB * 1024 * 1024);
    setError(tooBig ? `${tooBig.name} is larger than ${MAX_FILE_MB} MB.` : '');
    setFiles(tooBig ? [] : chosen);
  }

  async function submit(e) {
    e.preventDefault();
    if (!files.length) return setError('Choose at least one file.');
    setError(''); setDone(''); setBusy(true);
    try {
      for (const file of files) await api.uploadFile(companyId, { file, category, notes });
      setDone(`Uploaded ${files.length} file${files.length > 1 ? 's' : ''}.`);
      setFiles([]); setNotes(''); input.current.value = '';
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <form className="form" onSubmit={submit}>
      <h1>Upload files</h1>
      <label>Company
        <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} required>
          <option value="">Choose a company</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label>Category
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label>Files (up to {MAX_FILE_MB} MB each)<input ref={input} type="file" multiple onChange={pick} /></label>
      <label>Notes<textarea rows="3" value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      {done && <p className="ok" role="status">{done}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Uploading…' : 'Upload'}</button>
    </form>
  );
}
