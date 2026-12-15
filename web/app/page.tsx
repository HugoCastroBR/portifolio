import Cena3D, { type Botao } from '@/components/Cena3D';
import { API } from '@/lib/api';

const BOTOES: Botao[] = [
  {
    href: '/portfolio/experiencia',
    n: '01',
    titulo: 'Experiência',
    sub: 'Onde já trabalhei',
    cor: '#263567',
    texto: '#edf2ff',
  },
  {
    href: '/portfolio/projetos',
    n: '02',
    titulo: 'Projetos',
    sub: 'O que já construí',
    cor: '#4f3518',
    texto: '#ffe2a8',
  },
  {
    href: '/portfolio/cursos',
    n: '03',
    titulo: 'Cursos',
    sub: 'O que estudei',
    cor: '#164a45',
    texto: '#c0fff3',
  },
  {
    href: '/admin',
    n: '04',
    titulo: 'Painel',
    sub: 'Gerenciar o conteúdo',
    cor: '#263348',
    texto: '#e7edf8',
  },
];

async function getOwner(): Promise<{ owner: string | null; apiError: boolean }> {
  try {
    const res = await fetch(`${API}/public`, { cache: 'no-store' });
    if (!res.ok) return { owner: null, apiError: true };
    const data = (await res.json()) as { owner: string | null };
    return { owner: data.owner, apiError: false };
  } catch {
    return { owner: null, apiError: true };
  }
}

export default async function Home() {
  const { owner, apiError } = await getOwner();

  return (
    <>
      {apiError && (
        <p role="alert" className="mt-4 text-sm text-rose-300">
          Não consegui carregar os dados do portfólio. Confira se a API está
          rodando em {API}.
        </p>
      )}
      <p className="mt-6 text-sm uppercase tracking-widest text-ink/70">
        Portfólio
      </p>
      <h1 className="mt-1 text-6xl font-extrabold tracking-tight sm:text-8xl">
        {owner ?? 'Hugo Castro'}
      </h1>
      <p className="mt-2 max-w-lg text-xl">
        Experiências, projetos e cursos reunidos em um só lugar. Escolha por
        onde começar.
      </p>
      <div className="relative left-1/2 mt-6 w-screen -translate-x-1/2 overflow-x-clip">
        <div className="mx-auto max-w-[1500px] px-4 sm:px-8">
          <Cena3D botoes={BOTOES} />
        </div>
      </div>
    </>
  );
}
