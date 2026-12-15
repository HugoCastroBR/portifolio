import { notFound } from "next/navigation";
import Secao from "@/components/Secao";
import { API, type Entry } from "@/lib/api";

const CATEGORIAS = {
  experiencia: {
    api: "experience",
    titulo: "Experiência",
    tipo: "EXPERIENCE",
  },
  projetos: {
    api: "project",
    titulo: "Projetos",
    tipo: "PROJECT",
  },
  cursos: {
    api: "course",
    titulo: "Cursos",
    tipo: "COURSE",
  },
} as const;

type Props = {
  params: Promise<{ categoria: string }>;
  searchParams: Promise<{ orderby?: string; order?: string }>;
};

const ORDENAR_POR = [
  ["startDate", "Data de início"],
  ["title", "Título"],
  ["org", "Organização"],
  ["endDate", "Data de término"],
  ["createdAt", "Data de cadastro"],
] as const;

export default async function Categoria({ params, searchParams }: Props) {
  const { categoria } = await params;
  const { orderby = "startDate", order = "desc" } = await searchParams;
  const categoriaSelecionada = CATEGORIAS[categoria as keyof typeof CATEGORIAS];

  if (!categoriaSelecionada) notFound();

  let itens: Entry[] = [];
  try {
    const query = new URLSearchParams({ orderby, order });
    const res = await fetch(
      `${API}/public/${categoriaSelecionada.api}?${query.toString()}`,
      { cache: "no-store" },
    );
    if (!res.ok) {
      throw new Error("Não foi possível carregar esta categoria.");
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
      <form
        method="get"
        className="mb-8 flex flex-wrap items-end gap-3 rounded-xl border border-ink/10 bg-surface/70 p-4"
      >
        <label className="grid gap-1 text-sm text-ink/75">
          Ordenar por
          <select name="orderby" defaultValue={orderby} className="input">
            {ORDENAR_POR.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm text-ink/75">
          Ordem
          <select name="order" defaultValue={order} className="input">
            <option value="desc">Decrescente</option>
            <option value="asc">Crescente</option>
          </select>
        </label>
        <button className="btn">Aplicar</button>
      </form>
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
