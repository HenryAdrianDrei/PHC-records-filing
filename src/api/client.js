// All back-end calls live here. Pages never call fetch() directly,
// so when your friend's endpoints change, you only edit this file.
//
// Endpoints expected from the back end (agree on these with your teammate):
//   POST /auth/login                 {email,password} -> {token,user:{id,name,role}}
//   GET  /companies?search=          -> [company]
//   POST /companies                  -> company
//   GET  /companies/:id              -> company
//   PUT  /companies/:id              -> company
//   POST /companies/:id/files        multipart: file, category, notes -> file
//   GET  /files?search=&company=&category=&from=&to=  -> [file]
//   GET  /files/:id/download         -> the file itself

import { mock } from './mock.js';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

export const CATEGORIES = ['Contracts', 'Payroll', 'Employee files', 'Tax', 'Correspondence', 'Other'];
export const MAX_FILE_MB = 20;

async function request(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = localStorage.getItem('phc_token');
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: form || (body ? JSON.stringify(body) : undefined),
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try { msg = (await res.json()).message || msg; } catch { /* not JSON */ }
    throw new Error(msg);
  }
  return res;
}

const json = async (p, o) => (await request(p, o)).json();
const qs = (obj) => {
  const p = new URLSearchParams(Object.entries(obj).filter(([, v]) => v));
  return p.toString() ? `?${p}` : '';
};

const real = {
  login: (email, password) => json('/auth/login', { method: 'POST', body: { email, password } }),
  listCompanies: (search = '') => json(`/companies${qs({ search })}`),
  getCompany: (id) => json(`/companies/${id}`),
  createCompany: (data) => json('/companies', { method: 'POST', body: data }),
  updateCompany: (id, data) => json(`/companies/${id}`, { method: 'PUT', body: data }),
  uploadFile: (companyId, { file, category, notes }) => {
    const form = new FormData();
    form.append('file', file);
    form.append('category', category);
    form.append('notes', notes || '');
    return json(`/companies/${companyId}/files`, { method: 'POST', form });
  },
  searchFiles: (params = {}) => json(`/files${qs(params)}`),
  async downloadFile(f) {
    const res = await request(`/files/${f.id}/download`);
    const url = URL.createObjectURL(await res.blob());
    const a = Object.assign(document.createElement('a'), { href: url, download: f.name });
    a.click();
    URL.revokeObjectURL(url);
  },
};

export const api = USE_MOCK ? mock : real;
