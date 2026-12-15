'use client';

import Link from 'next/link';
import { useAuth } from './AuthProvider';

export default function Header() {
  const { user, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/"
          className="w-fit text-base font-extrabold tracking-tight text-ink transition-colors hover:text-cobalt"
        >
          Início
        </Link>
        <nav
          aria-label="Navegação principal"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold"
        >
          <Link
            href="/portfolio/experiencia"
            className="text-ink/75 transition-colors hover:text-ink"
          >
            Experiência
          </Link>
          <Link
            href="/portfolio/projetos"
            className="text-ink/75 transition-colors hover:text-ink"
          >
            Projetos
          </Link>
          <Link
            href="/portfolio/cursos"
            className="text-ink/75 transition-colors hover:text-ink"
          >
            Cursos
          </Link>
          <Link
            href="/blog"
            className="text-ink/75 transition-colors hover:text-ink"
          >
            Blog
          </Link>
          <Link
            href="/admin"
            className="text-ink/75 transition-colors hover:text-ink"
          >
            Painel
          </Link>
          {user ? (
            <button
              onClick={signOut}
              className="cursor-pointer rounded-full border border-ink/20 px-3 py-1 text-ink transition-colors hover:border-cobalt/60 hover:text-cobalt"
            >
              Sair ({user.name.split(' ')[0]})
            </button>
          ) : (
            <>
              <Link
                href="/login"
                className="text-ink/75 transition-colors hover:text-ink"
              >
                Entrar
              </Link>
              <Link
                href="/register"
                className="text-ink/75 transition-colors hover:text-ink"
              >
                Criar conta
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
