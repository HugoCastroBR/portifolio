import Secao from '@/components/Secao';
import { API, type Entry } from '@/lib/api';

const SECOES = [
  ['EXPERIENCE', 'experiencia', 'Experiência'],
  ['PROJECT', 'projetos', 'Projetos'],
  ['COURSE', 'cursos', 'Cursos'],
  ['OTHER', 'outros', 'Outros'],
] as const;

async function getData() {
  try {
    const res = await fetch(`${API}/public`, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as { owner: string | null; entries: Entry[] };
  } catch {
    return null;
  }
}

export default async function Portfolio() {
  const data = await getData();
  if (!data) {
    return (
      <p role="alert" className="py-16">
        Não consegui falar com a API. Ela está rodando em {API}?
      </p>
    );
  }

  const { owner, entries } = data;
  return (
    <>
      <h1 className="py-12 text-5xl font-extrabold tracking-tight sm:text-7xl">
        {owner ?? 'Hugo Castro'}
      </h1>
      <div className="border-b-2 border-ink">
        {SECOES.map(([tipo, id, titulo]) => {
          const itens = entries.filter((entry) => entry.type === tipo);
          if (!itens.length) return null;
          return (
            <Secao
              key={id}
              id={id}
              titulo={titulo}
              itens={itens}
              aberta={tipo === 'EXPERIENCE'}
            />
          );
        })}
      </div>
      {!entries.length && (
        <p className="py-8">
          Nada publicado ainda. Cadastre o primeiro item no painel.
        </p>
      )}
    </>
  );
}
