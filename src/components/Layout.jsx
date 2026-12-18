import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const [transferStatus, setTransferStatus] = useState('');
  const [format, setFormat] = useState('pdf');

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function exportRecords() {
    setTransferStatus('Preparing export...');
    try {
      const [companies, files] = await Promise.all([api.listCompanies(), api.searchFiles()]);
      const stamp = new Date().toISOString().slice(0, 10);
      if (format === 'pdf') {
        const { jsPDF } = await import('jspdf');
        const pdf = new jsPDF();
        let y = 16;
        pdf.setFontSize(16);
        pdf.text('PHC Records', 14, y);
        y += 10;
        pdf.setFontSize(12);
        pdf.text('Companies', 14, y);
        y += 8;
        pdf.setFontSize(9);
        for (const company of companies) {
          const lines = pdf.splitTextToSize(`${company.companyCode || '—'} | ${company.name} | ${company.phone || ''} | ${company.email || ''}`, 180);
          if (y + lines.length * 5 > 282) { pdf.addPage(); y = 16; }
          pdf.text(lines, 14, y);
          y += lines.length * 5 + 2;
        }
        y += 4;
        if (y > 270) { pdf.addPage(); y = 16; }
        pdf.setFontSize(12);
        pdf.text('Files', 14, y);
        y += 8;
        pdf.setFontSize(9);
        for (const file of files) {
          const lines = pdf.splitTextToSize(`${file.name} | ${file.companyName || ''} | ${file.category || ''}`, 180);
          if (y + lines.length * 5 > 282) { pdf.addPage(); y = 16; }
          pdf.text(lines, 14, y);
          y += lines.length * 5 + 2;
        }
        pdf.save(`PHC-records-${stamp}.pdf`);
      } else {
        const { Document, Packer, Paragraph, HeadingLevel } = await import('docx');
        const children = [
          new Paragraph({ text: 'PHC Records', heading: HeadingLevel.TITLE }),
          new Paragraph({ text: 'Companies', heading: HeadingLevel.HEADING_1 }),
          ...companies.flatMap((company) => [
            new Paragraph({ text: `${company.companyCode || '—'} — ${company.name}`, heading: HeadingLevel.HEADING_2 }),
            new Paragraph(`Phone: ${company.phone || '—'} | Email: ${company.email || '—'}`),
            new Paragraph(`Address: ${company.address || '—'}`),
          ]),
          new Paragraph({ text: 'Files', heading: HeadingLevel.HEADING_1 }),
          ...files.map((file) => new Paragraph(`${file.name} | ${file.companyName || ''} | ${file.category || ''}`)),
        ];
        const blob = await Packer.toBlob(new Document({ sections: [{ children }] }));
        downloadBlob(blob, `PHC-records-${stamp}.docx`);
      }
      setTransferStatus(`✅ Updated successfully — ${format.toUpperCase()} export downloaded.`);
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
        </nav>
        <div className="who">
          <div>{user.name}</div>
          <div className="muted">{user.role === 'admin' ? 'Admin' : 'Filing team'}</div>
          <button className="link" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <main className="main">
        <div className="export-toolbar">
          <select className="export-format" aria-label="Export format" value={format} onChange={(e) => setFormat(e.target.value)}>
            <option value="pdf">PDF</option>
            <option value="docx">Word (.docx)</option>
          </select>
          <button className="btn ghost" type="button" onClick={exportRecords}>Export</button>
          {transferStatus && <div className="export-status" role="status">{transferStatus}</div>}
        </div>
        <Outlet />
      </main>
    </div>
  );
}
