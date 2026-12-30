import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';
import { User } from '../types';

interface AuthCtx {
  user: User | null;
  token: string | null;
  unreadCount: number;
  refreshUnread: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (fullName: string, email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthCtx>(null as unknown as AuthCtx);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('edupulse_token'));
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('edupulse_user');
    try { return raw ? JSON.parse(raw) : null; } catch { return null; }
  });
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnread = useCallback(async () => {
    if (!localStorage.getItem('edupulse_token')) { setUnreadCount(0); return; }
    try {
      const { data } = await api.get<{ unreadCount: number }>('/api/notifications/unread-count');
      setUnreadCount(data.unreadCount ?? 0);
    } catch {
      // silent when notification service is temporarily stopped
    }
  }, []);

  useEffect(() => {
    if (token) {
      refreshUnread();
      const id = setInterval(refreshUnread, 30000);
      return () => clearInterval(id);
    }
  }, [token, refreshUnread]);

  const persist = (newToken: string, newUser: User) => {
    localStorage.setItem('edupulse_token', newToken);
    localStorage.setItem('edupulse_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/api/auth/login', { email, password });
    persist(data.token, data.user);
    return data.user as User;
  };

  const register = async (fullName: string, email: string, password: string) => {
    const { data } = await api.post('/api/auth/register', { fullName, email, password });
    persist(data.token, data.user);
    return data.user as User;
  };

  const logout = () => {
    localStorage.removeItem('edupulse_token');
    localStorage.removeItem('edupulse_user');
    setToken(null);
    setUser(null);
    setUnreadCount(0);
  };

  return (
    <AuthContext.Provider value={{ user, token, unreadCount, refreshUnread, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
