import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';

const empty = { name: '', companyCode: '', contactPerson: '', phone: '', email: '', address: '' };

export default function CompanyForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (id) api.getCompany(id).then(({ files, ...c }) => setForm(c)).catch((e) => setError(e.message));
  }, [id]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const saved = id ? await api.updateCompany(id, form) : await api.createCompany(form);
      setSuccess(id ? '✅ Updated successfully — company changes saved.' : '✅ Updated successfully — company created.');
      window.setTimeout(() => nav(`/companies/${saved.id}`), 900);
    } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <form className="form" onSubmit={submit}>
      <h1>{id ? 'Edit company' : 'Add company'}</h1>
      <label>Company name<input value={form.name} onChange={set('name')} required /></label>
      <label>Company code (leave blank to auto-generate)<input value={form.companyCode || ''} onChange={set('companyCode')} placeholder="001" /></label>
      <label>Contact person<input value={form.contactPerson} onChange={set('contactPerson')} /></label>
      <label>Phone<input value={form.phone} onChange={set('phone')} /></label>
      <label>Email<input type="email" value={form.email} onChange={set('email')} /></label>
      <label>Address<textarea rows="3" value={form.address} onChange={set('address')} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      {success && <p className="success-tick" role="status">{success}</p>}
      <div className="actions">
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save company'}</button>
        <button type="button" className="btn ghost" onClick={() => nav(-1)}>Cancel</button>
      </div>
    </form>
  );
}
