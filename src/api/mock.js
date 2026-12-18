// Fake back end stored in the browser, so you can build screens before the real API exists.
// Demo logins: admin@phc.test / admin123   and   filing@phc.test / filing123
// Note: mock mode saves only file details (name, size), not the file contents.

const KEY = 'phc_mock_db';
const seed = {
  nextId: 100,
  companies: [
    { id: 1, name: 'Zambezi Mining Ltd', companyCode: '001', contactPerson: 'Tendai Moyo', phone: '+263 77 123 4567', email: 'hr@zambezimining.co.zw', address: '12 Samora Machel Ave, Harare', createdAt: '2026-12-01T09:30:00Z', updatedAt: '2026-12-10T14:05:00Z' },
    { id: 2, name: 'Kuwadzana Foods', companyCode: '002', contactPerson: 'Rudo Chikwanha', phone: '+263 78 555 0192', email: 'rudo@kuwadzanafoods.co.zw', address: '4 Kuwadzana Industrial Park', createdAt: '2026-12-02T10:00:00Z', updatedAt: '2026-12-11T12:00:00Z' },
  ],
  files: [
    { id: 11, companyId: 1, name: 'employment-contract-template.pdf', category: 'Contracts', notes: 'Standard 2026 template', uploadedAt: '2026-12-01T09:30:00Z', uploadedBy: 'Filing Clerk' },
    { id: 12, companyId: 2, name: 'payroll-november.xlsx', category: 'Payroll', notes: '', uploadedAt: '2026-12-10T14:05:00Z', uploadedBy: 'Filing Clerk' },
  ],
};
const users = [
  { email: 'admin@phc.test', password: 'admin123', user: { id: 1, name: 'Admin User', role: 'admin' } },
  { email: 'filing@phc.test', password: 'filing123', user: { id: 2, name: 'Filing Clerk', role: 'filing' } },
];

const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || seed; } catch { return seed; } };
const save = (db) => localStorage.setItem(KEY, JSON.stringify(db));
const wait = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 250));
const has = (text, q) => (text || '').toLowerCase().includes(q.toLowerCase());
const withCompany = (db, f) => ({ ...f, companyName: db.companies.find((c) => c.id === f.companyId)?.name || '' });

export const mock = {
  async login(email, password) {
    const hit = users.find((u) => u.email === email && u.password === password);
    if (!hit) throw new Error('Email or password is incorrect.');
    return wait({ token: 'mock-token', user: hit.user });
  },
  async listCompanies(search = '') {
    const db = load();
    return wait(db.companies.filter((c) => !search || has(c.name, search) || has(c.companyCode, search) || has(c.contactPerson, search)));
  },
  async getCompany(id) {
    const db = load();
    const c = db.companies.find((c) => c.id === Number(id));
    if (!c) throw new Error('Company not found.');
    return wait({ ...c, files: db.files.filter((f) => f.companyId === c.id).map((f) => withCompany(db, f)) });
  },
  async createCompany(data) {
    const db = load();
    const maxCode = db.companies.reduce((max, c) => Math.max(max, Number.parseInt(c.companyCode, 10) || 0), 0);
    const now = new Date().toISOString();
    const c = { ...data, companyCode: String(data.companyCode || '').trim() || String(maxCode + 1).padStart(3, '0'), id: db.nextId++, createdAt: data.createdAt || now, updatedAt: data.updatedAt || data.createdAt || now };
    db.companies.push(c); save(db);
    return wait(c);
  },
  async updateCompany(id, data) {
    const db = load();
    const i = db.companies.findIndex((c) => c.id === Number(id));
    db.companies[i] = { ...db.companies[i], ...data, updatedAt: new Date().toISOString() }; save(db);
    return wait(db.companies[i]);
  },
  async uploadFile(companyId, { file, category, notes }) {
    const db = load();
    const user = JSON.parse(localStorage.getItem('phc_user'));
    const f = { id: db.nextId++, companyId: Number(companyId), name: file.name, category, notes, uploadedAt: new Date().toISOString(), uploadedBy: user?.name || 'Unknown' };
    db.files.unshift(f); save(db);
    return wait(f);
  },
  async searchFiles({ search = '', company = '', category = '', from = '', to = '' } = {}) {
    const db = load();
    const rows = db.files.map((f) => withCompany(db, f)).filter((f) =>
      (!search || has(f.name, search) || has(f.companyName, search) || has(f.notes, search)) &&
      (!company || f.companyId === Number(company)) &&
      (!category || f.category === category) &&
      (!from || f.uploadedAt.slice(0, 10) >= from) &&
      (!to || f.uploadedAt.slice(0, 10) <= to)
    );
    return wait(rows.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)));
  },
  async downloadFile() {
    throw new Error('Downloads work once the real back end is connected (mock mode keeps no file contents).');
  },
};
