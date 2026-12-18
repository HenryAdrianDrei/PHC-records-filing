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

  async function signIn(e) {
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
    <div className="trip-login">
      <nav className="trip-nav">
        <img src={`${import.meta.env.BASE_URL}phc-logo.jpg`} alt="Providence Human Capital" />
        <div>
          <a href="#records">Records</a>
          <a href="#files">Files</a>
          <a href="#support">Support</a>
        </div>
      </nav>
      <main className="trip-hero">
        <div className="trip-hero-card">
          <p className="trip-eyebrow">PHC RECORDS</p>
          <h1>Welcome to the records portal</h1>
          <p className="trip-subtitle">Sign in to search companies and manage client files.</p>
          <form className="trip-signin" onSubmit={signIn}>
            <label>
              <span>Email address</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            </label>
            <label>
              <span>Password</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            <button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          </form>
          {error && <p className="error trip-error" role="alert">{error}</p>}
          {USE_MOCK && <p className="trip-demo">Demo: admin@phc.test / admin123 or filing@phc.test / filing123</p>}
        </div>
      </main>
    </div>
  );
}
