'use client';

import Link from 'next/link';
import { useAuth } from './AuthProvider';

export default function Header() {
  const { user, signOut } = useAuth();

  return (
    <header className="mx-auto flex max-w-4xl items-center justify-between px-6 py-5 text-sm">
      <Link href="/" className="font-bold">
        Início
      </Link>
      <nav className="flex items-center gap-4">
        {user && user.role !== 'USER' && (
          <Link href="/admin" className="underline">
            Painel
          </Link>
        )}
        {user ? (
          <button onClick={signOut} className="cursor-pointer underline">
            Sair ({user.name.split(' ')[0]})
          </button>
        ) : (
          <>
            <Link href="/login" className="underline">
              Entrar
            </Link>
            <Link href="/register" className="underline">
              Criar conta
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
