'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/components/AuthProvider';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const allowed = !!user && user.role !== 'USER';

  useEffect(() => {
    if (!loading && !allowed) router.replace(user ? '/' : '/login');
  }, [loading, allowed, user, router]);

  if (loading || !user || user.role === 'USER') {
    return <p className="py-10">Carregando…</p>;
  }

  return (
    <>
      <nav className="mb-8 flex gap-4 border-b-2 border-ink pb-3 font-semibold">
        <Link href="/admin">Itens</Link>
        <Link href="/admin/blog">Blog</Link>
        {user.role === 'ADMIN' && (
          <Link href="/admin/users">Usuários e cargos</Link>
        )}
      </nav>
      {children}
    </>
  );
}
