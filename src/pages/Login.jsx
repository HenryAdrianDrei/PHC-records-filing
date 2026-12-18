import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { USE_MOCK } from '../api/client.js';

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      nav('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="loginwrap portal-wrap">
      <section className="portal-brand">
        <div className="portal-brand-content">
          <img src={`${import.meta.env.BASE_URL}phc-logo.jpg`} alt="Providence Human Capital" />
          <p>Providence Human Capital</p>
          <h1>PHC Records</h1>
          <span>Company records and filing portal</span>
        </div>
      </section>
      <section className="portal-auth">
        <form className="login portal-login" onSubmit={submit}>
          <h2>Welcome back</h2>
          <p className="muted">Sign in to manage client company files.</p>
          <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></label>
          <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          {USE_MOCK && <p className="hint">Demo mode. Admin: admin@phc.test / admin123. Filing: filing@phc.test / filing123.</p>}
        </form>
      </section>
    </div>
  );
}
