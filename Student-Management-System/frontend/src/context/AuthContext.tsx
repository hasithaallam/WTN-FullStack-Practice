import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../api/client';
import { User } from '../types';

interface AuthCtx {
  user: User | null;
  token: string | null;
  unreadCount: number;
  refreshUnread: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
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
  const pollFailures = useRef(0);

  const refreshUnread = useCallback(async () => {
    if (!localStorage.getItem('edupulse_token')) { setUnreadCount(0); return; }
    try {
      const { data } = await api.get<{ unreadCount: number }>('/api/notifications/unread-count');
      setUnreadCount(data.unreadCount ?? 0);
      pollFailures.current = 0;
    } catch {
      pollFailures.current = Math.min(pollFailures.current + 1, 6);
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    if (!localStorage.getItem('edupulse_token')) return null;
    try {
      const { data } = await api.post('/api/auth/refresh');
      if (data?.token && data?.user) {
        persist(data.token, data.user as User);
        return data.user as User;
      }
      return null;
    } catch {
      // Fallback for older auth-service instances without /refresh
      try {
        const { data } = await api.get<User>('/api/auth/me');
        localStorage.setItem('edupulse_user', JSON.stringify(data));
        setUser(data);
        return data;
      } catch {
        return null;
      }
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;

    const schedule = () => {
      if (cancelled) return;
      const delay = pollFailures.current === 0 ? 30000 : Math.min(30000 * Math.pow(2, pollFailures.current), 180000);
      timer = setTimeout(async () => {
        await refreshUnread();
        schedule();
      }, delay);
    };

    refreshUnread().then(schedule);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [token, refreshUnread]);

  const persist = (newToken: string, newUser: User) => {
    localStorage.setItem('edupulse_token', newToken);
    localStorage.setItem('edupulse_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    pollFailures.current = 0;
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
    pollFailures.current = 0;
  };

  return (
    <AuthContext.Provider value={{ user, token, unreadCount, refreshUnread, refreshUser, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
