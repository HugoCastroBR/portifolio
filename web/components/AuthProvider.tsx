'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { api, ApiError, type User } from '@/lib/api';

type AuthData = {
  user: User | null;
  token: string | null;
  loading: boolean;
  signIn: (mode: 'login' | 'register', body: object) => Promise<User>;
  signOut: () => void;
};

const AuthContext = createContext<AuthData | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  }
  return context;
}

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [restoreError, setRestoreError] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('token');
    if (!saved) {
      setLoading(false);
      return;
    }

    api<User>('/auth/me', {}, saved)
      .then((currentUser) => {
        setUser(currentUser);
        setToken(saved);
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          localStorage.removeItem('token');
          return;
        }
        setRestoreError(
          error instanceof Error ? error.message : 'Não foi possível validar a sessão.',
        );
      })
      .finally(() => setLoading(false));
  }, []);

  async function signIn(mode: 'login' | 'register', body: object) {
    const data = await api<{ token: string; user: User }>(`/auth/${mode}`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    setRestoreError('');
    return data.user;
  }

  function signOut() {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, signIn, signOut }}>
      {restoreError && (
        <p role="alert" className="mx-auto max-w-4xl px-6 text-sm text-rose-300">
          Não foi possível restaurar a sessão: {restoreError}
        </p>
      )}
      {children}
    </AuthContext.Provider>
  );
}
