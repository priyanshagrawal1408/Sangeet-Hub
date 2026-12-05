import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, setAccessToken, setCsrfToken } from '../services/api';
import type { User } from '../types';

interface AuthValue {
  user: User | null;
  loading: boolean;
  login: (phoneNumber: string, password: string, rememberDevice: boolean) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);
function deviceId() {
  let id = sessionStorage.getItem('cinenova-device');
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem('cinenova-device', id);
  }
  return id;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.post('/api/auth/refresh').then((response) => {
      setAccessToken(response.data.accessToken);
      setCsrfToken(response.data.csrfToken);
      setUser(response.data.user);
    }).catch(() => {
      setAccessToken(null);
      setCsrfToken(null);
      setUser(null);
    }).finally(() => setLoading(false));
  }, []);

  async function login(phoneNumber: string, password: string, rememberDevice: boolean) {
    const response = await api.post('/api/auth/login', { phoneNumber, password, rememberDevice, deviceId: deviceId() });
    setAccessToken(response.data.accessToken);
    setCsrfToken(response.data.csrfToken);
    setUser(response.data.user);
  }
  async function logout() {
    await api.post('/api/auth/logout').catch(() => undefined);
    setAccessToken(null);
    setCsrfToken(null);
    setUser(null);
  }
  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider');
  return value;
}
