import { useRef, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const importInput = useRef(null);
  const [transferStatus, setTransferStatus] = useState('');

  const value = (row, names) => {
    const key = Object.keys(row).find((name) => names.some((expected) => name.trim().toLowerCase() === expected));
    return key ? row[key] : '';
  };

  async function importExcel(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setTransferStatus('Importing...');
    try {
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: '' });
      const timestamp = (raw) => {
        if (typeof raw !== 'number') return raw || undefined;
        const date = XLSX.SSF.parse_date_code(raw);
        if (!date) return undefined;
        return new Date(Date.UTC(date.y, date.m - 1, date.d, date.H || 0, date.M || 0, Math.round(date.S || 0))).toISOString();
      };
      let imported = 0;
      for (const row of rows) {
        const name = String(value(row, ['name', 'company', 'company name'])).trim();
        if (!name) continue;
        await api.createCompany({
          name,
          companyCode: String(value(row, ['company code', 'company key', 'code', 'id'])).trim(),
          contactPerson: String(value(row, ['contact person', 'contact'])).trim(),
          phone: String(value(row, ['phone', 'telephone', 'mobile'])).trim(),
          email: String(value(row, ['email', 'email address'])).trim(),
          address: String(value(row, ['address'])).trim(),
          createdAt: timestamp(value(row, ['date created', 'created at', 'created'])),
          updatedAt: timestamp(value(row, ['date last modified', 'date modified', 'last modified', 'modified at', 'updated at'])),
        });
        imported += 1;
      }
      setTransferStatus(imported ? `✅ Updated successfully — imported ${imported} companies.` : 'No company rows found.');
    } catch (error) {
      setTransferStatus(error.message || 'Import failed.');
    }
  }

  async function exportExcel() {
    setTransferStatus('Preparing export...');
    try {
      const XLSX = await import('xlsx');
      const [companies, files] = await Promise.all([api.listCompanies(), api.searchFiles()]);
      const companyRows = companies.map((company) => ({
        'Company Name': company.name,
        'Company Code': company.companyCode || '',
        'Contact Person': company.contactPerson || '',
        Phone: company.phone || '',
        Email: company.email || '',
        Address: company.address || '',
        'Date Created': company.createdAt || '',
        'Date Last Modified': company.updatedAt || '',
      }));
      const fileRows = files.map((file) => ({
        'File Name': file.name,
        Company: file.companyName || '',
        Category: file.category || '',
        Notes: file.notes || '',
        'Uploaded At': file.uploadedAt || '',
        'Date Created': file.createdAt || file.uploadedAt || '',
        'Date Last Modified': file.updatedAt || file.uploadedAt || '',
        'Uploaded By': file.uploadedBy || '',
      }));
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(companyRows), 'Companies');
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(fileRows), 'Files');
      XLSX.writeFile(workbook, `PHC-records-${new Date().toISOString().slice(0, 10)}.xlsx`);
      setTransferStatus('✅ Updated successfully — Excel export downloaded.');
    } catch (error) {
      setTransferStatus(error.message || 'Export failed.');
    }
  }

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
          <button className="side-action" type="button" onClick={() => importInput.current?.click()}>Import Excel</button>
          <button className="side-action" type="button" onClick={exportExcel}>Export Excel</button>
        </nav>
        <input ref={importInput} className="visually-hidden" type="file" accept=".xlsx,.xls,.csv" onChange={importExcel} />
        {transferStatus && <div className="transfer-status" role="status">{transferStatus}</div>}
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
