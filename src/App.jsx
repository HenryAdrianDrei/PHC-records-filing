import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Companies from './pages/Companies.jsx';
import CompanyForm from './pages/CompanyForm.jsx';
import CompanyProfile from './pages/CompanyProfile.jsx';
import Upload from './pages/Upload.jsx';
import Search from './pages/Search.jsx';

function Protected({ children, adminOnly }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="companies" element={<Companies />} />
        <Route path="companies/new" element={<Protected adminOnly><CompanyForm /></Protected>} />
        <Route path="companies/:id" element={<CompanyProfile />} />
        <Route path="companies/:id/edit" element={<Protected adminOnly><CompanyForm /></Protected>} />
        <Route path="upload" element={<Upload />} />
        <Route path="search" element={<Search />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
