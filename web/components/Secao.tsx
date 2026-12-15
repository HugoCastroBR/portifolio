'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import type { Entry } from '@/lib/api';

const categoriasDe = (entry: Entry) =>
  entry.tags
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);

const chip = (ativo: boolean) =>
  `cursor-pointer rounded-full border-2 border-ink px-3 py-1 text-sm font-semibold ${
    ativo ? 'bg-ink text-paper' : 'hover:bg-ink/10'
  }`;

type Props = {
  id: string;
  titulo: string;
  itens: Entry[];
  aberta?: boolean;
};

export default function Secao({
  id,
  titulo,
  itens,
  aberta = false,
}: Props) {
  const [open, setOpen] = useState(aberta);
  const [filtro, setFiltro] = useState<string | null>(null);

  useEffect(() => {
    const abrirSeHash = () => {
      if (location.hash === `#${id}`) setOpen(true);
    };
    abrirSeHash();
    window.addEventListener('hashchange', abrirSeHash);
    return () => window.removeEventListener('hashchange', abrirSeHash);
  }, [id]);

  const categorias = Array.from(new Set(itens.flatMap(categoriasDe)));
  const visiveis = filtro
    ? itens.filter((entry) => categoriasDe(entry).includes(filtro))
    : itens;

  return (
    <section id={id} className="scroll-mt-6 border-t-2 border-ink">
      <h2 className="text-2xl font-bold">
        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={`${id}-conteudo`}
          className="flex w-full cursor-pointer items-center py-5 text-left"
        >
          <span>{titulo}</span>
          <span className="ml-auto text-sm font-normal text-ink/70">
            {itens.length} {itens.length === 1 ? 'item' : 'itens'}
          </span>
          <span aria-hidden className="ml-4 text-3xl font-semibold">
            {open ? '−' : '+'}
          </span>
        </button>
      </h2>

      {open && (
        <div id={`${id}-conteudo`} className="pb-8">
          {categorias.length > 0 && (
            <div
              className="mb-6 flex flex-wrap gap-2"
              role="group"
              aria-label={`Categorias de ${titulo}`}
            >
              <button
                onClick={() => setFiltro(null)}
                aria-pressed={filtro === null}
                className={chip(filtro === null)}
              >
                Todas
              </button>
              {categorias.map((categoria) => (
                <button
                  key={categoria}
                  onClick={() => setFiltro(categoria)}
                  aria-pressed={filtro === categoria}
                  className={chip(filtro === categoria)}
                >
                  {categoria}
                </button>
              ))}
            </div>
          )}

          <ul className="space-y-8">
            {visiveis.map((entry) => (
              <li key={entry.id}>
                <p className="text-sm text-ink/70">
                  {[entry.startDate, entry.endDate || (entry.startDate ? 'atual' : null)]
                    .filter(Boolean)
                    .join(' – ')}
                </p>
                <h3 className="text-lg font-semibold">
                  {entry.url ? (
                    <a
                      href={entry.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-cobalt underline"
                    >
                      {entry.title}
                    </a>
                  ) : (
                    entry.title
                  )}
                  {entry.org && (
                    <span className="font-normal"> · {entry.org}</span>
                  )}
                </h3>
                {entry.description && (
                  <p className="mt-1 max-w-prose whitespace-pre-line">
                    {entry.description}
                  </p>
                )}
                {entry.type === 'PROJECT' && entry.imageUrl && (
                  <Image
                    src={entry.imageUrl}
                    alt={entry.title}
                    width={1200}
                    height={675}
                    sizes="(max-width: 768px) 100vw, 768px"
                    className="mt-4 max-h-[28rem] w-full rounded-xl border border-ink/15 object-cover"
                  />
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  {categoriasDe(entry).map((categoria) => (
                    <button
                      key={categoria}
                      onClick={() => setFiltro(categoria)}
                      className="cursor-pointer rounded-full bg-ink/10 px-2.5 py-0.5 text-xs font-semibold hover:bg-ink/20"
                    >
                      {categoria}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
