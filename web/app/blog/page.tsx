import Image from 'next/image';
import Link from 'next/link';
import { API, type BlogPost } from '@/lib/api';

async function getPosts(): Promise<BlogPost[] | null> {
  try {
    const response = await fetch(`${API}/blog`, { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.json()) as BlogPost[];
  } catch {
    return null;
  }
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(
    new Date(value),
  );
}

export default async function BlogPage() {
  const posts = await getPosts();

  return (
    <>
      <header className="py-12">
        <p className="text-sm uppercase tracking-[0.2em] text-ink/60">
          Ideias, projetos e aprendizados
        </p>
        <h1 className="mt-2 text-5xl font-extrabold tracking-tight sm:text-7xl">
          Blog
        </h1>
      </header>
      {posts === null ? (
        <p role="alert" className="border-t border-ink/20 py-8 text-rose-300">
          Não foi possível carregar o blog. Tente novamente mais tarde.
        </p>
      ) : posts.length ? (
        <div className="grid gap-6 border-t border-ink/20 pt-8 md:grid-cols-2">
          {posts.map((post) => (
            <article
              key={post.id}
              className="overflow-hidden rounded-2xl border border-ink/10 bg-surface/65 transition-colors hover:border-cobalt/35"
            >
              {post.coverImageUrl && (
                <Link
                  href={`/blog/${post.slug}`}
                  aria-label={`Ler ${post.title}`}
                  className="block overflow-hidden"
                >
                  <Image
                    src={post.coverImageUrl}
                    alt=""
                    width={1200}
                    height={675}
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="aspect-video w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                  />
                </Link>
              )}
              <div className="p-6">
                <p className="text-xs text-ink/60">
                  {formatDate(post.createdAt)} · {post.readingMinutes} min de
                  leitura
                </p>
                <h2 className="mt-3 text-2xl font-bold">
                  <Link
                    href={`/blog/${post.slug}`}
                    className="transition-colors hover:text-cobalt"
                  >
                    {post.title}
                  </Link>
                </h2>
                {post.excerpt && (
                  <p className="mt-2 line-clamp-3 text-ink/75">
                    {post.excerpt}
                  </p>
                )}
                <p className="mt-5 text-sm text-ink/60">
                  {post.likeCount} curtidas · {post.commentCount} comentários
                </p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="border-t border-ink/20 py-8 text-ink/70">
          Ainda não há publicações. Volte em breve.
        </p>
      )}
    </>
  );
}
