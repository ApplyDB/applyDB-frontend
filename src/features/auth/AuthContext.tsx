import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authService } from '@/services';
import { SESSION_EXPIRED } from '@/lib/authEvents';
import type { RegisterDto, User } from '@/types';

interface Auth {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterDto) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (u: User) => void;
}
const AuthContext = createContext<Auth | null>(null);
export const useAuth = () => useContext(AuthContext)!;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const client = useQueryClient();

  useEffect(() => {
    authService
      .getCurrentUser()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, []);

  // the API client could not refresh the session, so sign the user out
  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      client.clear();
    };
    window.addEventListener(SESSION_EXPIRED, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired);
  }, [client]);

  const value: Auth = {
    user,
    ready,
    setUser,
    login: async (e, p) => {
      const u = await authService.login(e, p);
      client.clear();
      setUser(u);
    },
    register: async (d) => {
      const u = await authService.register(d);
      client.clear();
      setUser(u);
    },
    logout: async () => {
      await authService.logout();
      setUser(null);
      client.clear();
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}