import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, getStoredRefreshToken, refreshSession, setTokens, type TokenPair } from '../../../shared/lib/api';

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  isPlatformAdmin: boolean;
}

export interface SessionMembership {
  role: 'OWNER' | 'TRAINER' | 'RECEPTIONIST' | 'STUDENT';
  tenant: {
    id: string;
    name: string;
    slug: string;
    type: 'GYM' | 'PERSONAL_TRAINER';
    status: 'ACTIVE' | 'SUSPENDED';
  };
}

interface AuthContextValue {
  user: SessionUser | null;
  memberships: SessionMembership[];
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [memberships, setMemberships] = useState<SessionMembership[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function restore() {
      if (getStoredRefreshToken() && (await refreshSession())) {
        try {
          const me = await api<SessionUser>('/auth/me');
          const mine = await api<SessionMembership[]>('/auth/memberships');
          setUser(me);
          setMemberships(mine);
        } catch {
          setTokens(null);
        }
      }
      setLoading(false);
    }

    void restore();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await api<TokenPair & { user: SessionUser }>('/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
    });

    setTokens(tokens);
    setUser(tokens.user);
    setMemberships(await api<SessionMembership[]>('/auth/memberships'));
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = getStoredRefreshToken();

    if (refreshToken) {
      await api('/auth/logout', { method: 'POST', body: { refreshToken }, auth: false }).catch(() => undefined);
    }

    setTokens(null);
    setUser(null);
    setMemberships([]);
  }, []);

  const value = useMemo(
    () => ({ user, memberships, loading, login, logout }),
    [user, memberships, loading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
