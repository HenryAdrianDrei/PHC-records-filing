import { api } from '../api/client.js';

export default function FileTable({ files, showCompany = true }) {
  if (!files.length) return <p className="empty">No files found.</p>;
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            <th>File</th>
            {showCompany && <th>Company</th>}
            <th>Category</th>
            <th>Uploaded</th>
            <th>By</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {files.map((f) => (
            <tr key={f.id}>
              <td>{f.name}<div className="muted">{f.notes}</div></td>
              {showCompany && <td>{f.companyName}</td>}
              <td><span className="tag">{f.category}</span></td>
              <td>{new Date(f.uploadedAt).toLocaleDateString()}</td>
              <td>{f.uploadedBy}</td>
              <td>
                <button className="btn small" onClick={() => api.downloadFile(f).catch((e) => alert(e.message))}>
                  Download
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
