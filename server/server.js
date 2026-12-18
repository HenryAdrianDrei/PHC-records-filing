import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import mysql from 'mysql2/promise';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = process.env.PORT || 8000;
const uploadDir = process.env.UPLOAD_DIR || '/data/uploads';
fs.mkdirSync(uploadDir, { recursive: true });

app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true }));
app.use(express.json());

function mysqlConfig() {
  if (process.env.MYSQL_URL) {
    const url = new URL(process.env.MYSQL_URL);
    return {
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: decodeURIComponent(url.pathname.slice(1)),
      ssl: process.env.MYSQL_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
    };
  }
  return {
    host: process.env.MYSQLHOST,
    port: Number(process.env.MYSQLPORT || 3306),
    user: process.env.MYSQLUSER,
    password: process.env.MYSQLPASSWORD,
    database: process.env.MYSQLDATABASE,
  };
}

const pool = mysql.createPool({ ...mysqlConfig(), waitForConnections: true, connectionLimit: 10 });
const jwtSecret = process.env.JWT_SECRET;

async function initialize() {
  if (!jwtSecret) throw new Error('JWT_SECRET is required');
  const schemaPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');
  const connection = await pool.getConnection();
  try {
    const [companyColumns] = await connection.query(
      "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='companies'",
    );
    if (!companyColumns.some((column) => column.COLUMN_NAME === 'company_code')) {
      await connection.query('ALTER TABLE companies ADD COLUMN company_code VARCHAR(32) NULL');
    }
    for (const statement of schema.split(';').map((s) => s.trim()).filter(Boolean)) {
      await connection.query(statement);
    }
    try {
      await connection.query('ALTER TABLE companies ADD UNIQUE INDEX uq_companies_company_code (company_code)');
    } catch (error) {
      if (error.code !== 'ER_DUP_KEYNAME') throw error;
    }
  } finally {
    connection.release();
  }
  const email = (process.env.ADMIN_EMAIL || 'admin@phc.test').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const passwordHash = await bcrypt.hash(password, 12);
  await pool.execute(
    'INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name), password_hash=VALUES(password_hash), role=VALUES(role)',
    ['Admin User', email, passwordHash, 'admin'],
  );
}

function auth(requiredRole) {
  return (req, res, next) => {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) return res.status(401).json({ message: 'Authentication required.' });
    try {
      req.user = jwt.verify(token, jwtSecret);
      if (requiredRole === 'admin' && req.user.role !== 'admin') return res.status(403).json({ message: 'Admin access required.' });
      next();
    } catch {
      res.status(401).json({ message: 'Invalid or expired session.' });
    }
  };
}

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').toLowerCase();
    const [rows] = await pool.execute('SELECT id,name,email,password_hash,role FROM users WHERE email=?', [email]);
    if (!rows.length || !(await bcrypt.compare(String(req.body.password || ''), rows[0].password_hash))) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }
    const user = { id: rows[0].id, name: rows[0].name, role: rows[0].role };
    const token = jwt.sign(user, jwtSecret, { expiresIn: '8h' });
    res.json({ token, user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to sign in.' });
  }
});

app.get('/api/companies', auth(), async (req, res) => {
  const search = String(req.query.search || '').trim();
  const [rows] = search
    ? await pool.execute('SELECT * FROM companies WHERE name LIKE ? OR company_code LIKE ? OR contact_person LIKE ? ORDER BY name LIMIT 200', [`%${search}%`, `%${search}%`, `%${search}%`])
    : await pool.execute('SELECT * FROM companies ORDER BY name LIMIT 200');
  res.json(rows.map((r) => ({ id: r.id, name: r.name, companyCode: r.company_code, contactPerson: r.contact_person, phone: r.phone, email: r.email, address: r.address, createdAt: r.created_at, updatedAt: r.updated_at })));
});

app.get('/api/companies/:id', auth(), async (req, res) => {
  const [rows] = await pool.execute('SELECT * FROM companies WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ message: 'Company not found.' });
  const r = rows[0];
  res.json({ id: r.id, name: r.name, companyCode: r.company_code, contactPerson: r.contact_person, phone: r.phone, email: r.email, address: r.address, createdAt: r.created_at, updatedAt: r.updated_at });
});

app.post('/api/companies', auth('admin'), async (req, res) => {
  const b = req.body;
  let companyCode = String(b.companyCode || '').trim();
  if (!companyCode) {
    const [[row]] = await pool.query('SELECT COALESCE(MAX(CAST(company_code AS UNSIGNED)),0) AS max_code FROM companies');
    companyCode = String(Number(row.max_code) + 1).padStart(3, '0');
  }
  const createdAt = b.createdAt ? new Date(b.createdAt) : null;
  const [result] = await pool.execute(
    'INSERT INTO companies (name,company_code,contact_person,phone,email,address,created_at,updated_at) VALUES (?,?,?,?,?,?,COALESCE(?,CURRENT_TIMESTAMP),COALESCE(?,CURRENT_TIMESTAMP))',
    [b.name, companyCode, b.contactPerson || null, b.phone || null, b.email || null, b.address || null,
      createdAt && !Number.isNaN(createdAt.getTime()) ? createdAt : null,
      b.updatedAt && !Number.isNaN(new Date(b.updatedAt).getTime()) ? new Date(b.updatedAt) : null],
  );
  res.status(201).json({ id: result.insertId, ...b, companyCode });
});

app.put('/api/companies/:id', auth('admin'), async (req, res) => {
  const b = req.body;
  await pool.execute(
    'UPDATE companies SET name=?,company_code=?,contact_person=?,phone=?,email=?,address=?,updated_at=CURRENT_TIMESTAMP WHERE id=?',
    [b.name, b.companyCode || null, b.contactPerson || null, b.phone || null, b.email || null, b.address || null, req.params.id],
  );
  res.json({ id: Number(req.params.id), ...b });
});

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`),
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
});

app.post('/api/companies/:id/files', auth(), upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'A file is required.' });
  const [result] = await pool.execute(
    'INSERT INTO files (company_id,name,stored_name,category,notes,uploaded_by) VALUES (?,?,?,?,?,?)',
    [req.params.id, req.file.originalname, req.file.filename, req.body.category || 'Other', req.body.notes || '', req.user.name || ''],
  );
  res.status(201).json({ id: result.insertId, companyId: Number(req.params.id), name: req.file.originalname, category: req.body.category || 'Other', notes: req.body.notes || '' });
});

app.get('/api/files', auth(), async (req, res) => {
  const search = String(req.query.search || '').trim();
  const company = String(req.query.company || '').trim();
  const category = String(req.query.category || '').trim();
  const clauses = [];
  const params = [];
  if (search) { clauses.push('(f.name LIKE ? OR f.notes LIKE ? OR c.name LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  if (company) { clauses.push('c.name LIKE ?'); params.push(`%${company}%`); }
  if (category) { clauses.push('f.category=?'); params.push(category); }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const [rows] = await pool.execute(`SELECT f.*,c.name AS company_name FROM files f JOIN companies c ON c.id=f.company_id ${where} ORDER BY f.uploaded_at DESC LIMIT 500`, params);
  res.json(rows.map((r) => ({ id: r.id, companyId: r.company_id, companyName: r.company_name, name: r.name, category: r.category, notes: r.notes, uploadedAt: r.uploaded_at, uploadedBy: r.uploaded_by })));
});

app.get('/api/files/:id/download', auth(), async (req, res) => {
  const [rows] = await pool.execute('SELECT name,stored_name FROM files WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ message: 'File not found.' });
  res.download(path.join(uploadDir, rows[0].stored_name), rows[0].name);
});

app.get('/health', (_req, res) => res.json({ ok: true }));

initialize().then(() => app.listen(port, () => console.log(`PHC API listening on ${port}`))).catch((error) => {
  console.error(error);
  process.exit(1);
});
