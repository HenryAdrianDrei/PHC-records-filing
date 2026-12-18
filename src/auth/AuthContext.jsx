import { createContext, useContext, useState } from 'react';
import { api } from '../api/client.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('phc_user')); } catch { return null; }
  });

  async function login(email, password) {
    const { token, user } = await api.login(email, password);
    localStorage.setItem('phc_token', token);
    localStorage.setItem('phc_user', JSON.stringify(user));
    setUser(user);
  }

  function logout() {
    localStorage.removeItem('phc_token');
    localStorage.removeItem('phc_user');
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}
