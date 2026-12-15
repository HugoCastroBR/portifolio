'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from './AuthProvider';

export default function AuthForm({
  mode,
}: {
  mode: 'login' | 'register';
}) {
  const { signIn } = useAuth();
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    try {
      const user = await signIn(mode, body);
      router.push(user.role === 'USER' ? '/' : '/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mx-auto mt-16 flex max-w-sm flex-col gap-3"
    >
      <h1 className="text-3xl font-bold">
        {mode === 'login' ? 'Entrar' : 'Criar conta'}
      </h1>
      {mode === 'register' && (
        <input name="name" placeholder="Nome" required className="input" />
      )}
      <input
        name="email"
        type="email"
        placeholder="E-mail"
        required
        className="input"
      />
      <input
        name="password"
        type="password"
        placeholder="Senha (mínimo 6 caracteres)"
        required
        minLength={6}
        className="input"
      />
      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
      <button disabled={busy} className="btn">
        {busy ? 'Aguarde…' : mode === 'login' ? 'Entrar' : 'Criar conta'}
      </button>
      <Link
        href={mode === 'login' ? '/register' : '/login'}
        className="text-sm underline"
      >
        {mode === 'login'
          ? 'Ainda não tem conta? Cadastre-se'
          : 'Já tem conta? Entrar'}
      </Link>
    </form>
  );
}
