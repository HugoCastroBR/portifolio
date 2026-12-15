import { notFound } from 'next/navigation';
import Secao from '@/components/Secao';
import { API, type Entry } from '@/lib/api';

const CATEGORIAS = {
  experiencia: {
    api: 'experience',
    titulo: 'Experiência',
    tipo: 'EXPERIENCE',
  },
  projetos: {
    api: 'project',
    titulo: 'Projetos',
    tipo: 'PROJECT',
  },
  cursos: {
    api: 'course',
    titulo: 'Cursos',
    tipo: 'COURSE',
  },
} as const;

type Props = {
  params: Promise<{ categoria: string }>;
};

export default async function Categoria({ params }: Props) {
  const { categoria } = await params;
  const categoriaSelecionada =
    CATEGORIAS[categoria as keyof typeof CATEGORIAS];

  if (!categoriaSelecionada) notFound();

  let itens: Entry[] = [];
  try {
    const res = await fetch(`${API}/public/${categoriaSelecionada.api}`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error('Não foi possível carregar esta categoria.');
    }
    itens = (await res.json()) as Entry[];
  } catch {
    return (
      <p role="alert" className="py-16">
        Não consegui carregar {categoriaSelecionada.titulo.toLocaleLowerCase()}.
      </p>
    );
  }

  const itensDaCategoria = itens.filter(
    (entry) => entry.type === categoriaSelecionada.tipo,
  );

  return (
    <>
      <h1 className="py-12 text-5xl font-extrabold tracking-tight sm:text-7xl">
        {categoriaSelecionada.titulo}
      </h1>
      {itensDaCategoria.length ? (
        <Secao
          id={categoria}
          titulo={categoriaSelecionada.titulo}
          itens={itensDaCategoria}
          aberta
        />
      ) : (
        <p className="border-t-2 border-ink py-8">
          Nenhum item publicado nesta categoria.
        </p>
      )}
    </>
  );
}
