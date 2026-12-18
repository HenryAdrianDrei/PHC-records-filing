import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const [transferStatus, setTransferStatus] = useState('');

  async function exportExcel() {
    setTransferStatus('Preparing export...');
    try {
      const XLSX = await import('xlsx');
      const [companies, files] = await Promise.all([api.listCompanies(), api.searchFiles()]);
      const companyRows = companies.map((company) => ({
        'Company Name': company.name,
        'Company Code': company.companyCode || '',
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
          <button className="side-action" type="button" onClick={exportExcel}>Export Excel</button>
        </nav>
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
