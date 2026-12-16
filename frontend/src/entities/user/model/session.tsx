import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, getTokens, logoutSession, setTokens, type TokenPair } from '../../../shared/api/client';
import type { User } from './types';

interface Session {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(getTokens()));

  useEffect(() => {
    let active = true;
    const clearUser = () => { if (!getTokens()) setUser(null); };
    window.addEventListener('sessionchange', clearUser);
    if (getTokens()) {
      api<User>('/users/me', {}, true)
        .then((current) => { if (active && getTokens()) setUser(current); })
        .catch(() => { if (active) setUser(null); })
        .finally(() => { if (active) setLoading(false); });
    }
    return () => {
      active = false;
      window.removeEventListener('sessionchange', clearUser);
    };
  }, []);

  async function login(email: string, password: string) {
    setTokens(await api<TokenPair>('/auth/login', {
      method: 'POST', body: JSON.stringify({ email, password }),
    }));
    try {
      setUser(await api<User>('/users/me', {}, true));
    } catch (error) {
      setTokens(null);
      throw error;
    }
  }

  return <SessionContext.Provider value={{ user, loading, login, logout: logoutSession }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('SessionProvider is missing');
  return session;
}
