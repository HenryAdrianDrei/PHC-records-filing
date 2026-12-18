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
    setError(''); setBusy(true);
    try { await login(email, password); nav('/'); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="loginwrap">
      <div className="landing-top">
        <button type="button" className="landing-signin" onClick={() => document.querySelector('.login')?.scrollIntoView({ block: 'center' })}>Sign in</button>
      </div>
      <main className="landing-content">
        <img className="landing-logo" src={`${import.meta.env.BASE_URL}phc-logo.jpg`} alt="Providence Human Capital" />
        <h1 className="landing-title">PHC Records</h1>
        <form className="login landing-login" onSubmit={submit}>
          <div className="landing-fields">
            <input aria-label="Email" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            <input aria-label="Password" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button className="btn landing-submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          {USE_MOCK && <p className="hint">Demo mode. Admin: admin@phc.test / admin123. Filing: filing@phc.test / filing123.</p>}
        </form>
        <div className="landing-actions">
          <a className="landing-action" href="/login"><span>●</span><div><strong>Sign in securely</strong><small>Access records and files</small></div></a>
          <a className="landing-action" href="/login"><span>▦</span><div><strong>Open records</strong><small>Search company filings</small></div></a>
        </div>
      </main>
    </div>
  );
}
