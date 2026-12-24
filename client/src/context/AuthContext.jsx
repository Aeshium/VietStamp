import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (import.meta.env.VITE_STATIC_DEMO === 'true') {
      setLoading(false);
      return;
    }
    api('/auth/me')
      .then(({ user: current }) => { setUser(current); setAuthError(''); })
      .catch((error) => {
        if (error.status === 401) setUser(null);
        else setAuthError(error.message);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (identifier, password) => {
    const result = await api('/auth/login', { method: 'POST', body: JSON.stringify({ identifier, password }) });
    setUser(result.user);
    setAuthError('');
    return result.user;
  };
  const register = async (form) => {
    const result = await api('/auth/register', { method: 'POST', body: JSON.stringify(form) });
    setUser(result.user);
    setAuthError('');
    return result.user;
  };
  const logout = async () => {
    await api('/auth/logout', { method: 'POST' });
    setUser(null);
    setAuthError('');
  };
  const updateUser = (nextUser) => setUser(nextUser);

  return <AuthContext.Provider value={{ user, loading, authError, login, register, logout, updateUser }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
