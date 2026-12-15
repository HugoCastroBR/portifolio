import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import BlogInteractions from '@/components/BlogInteractions';
import { API, type BlogPost } from '@/lib/api';

type Props = {
  params: Promise<{ slug: string }>;
};

async function getPost(slug: string): Promise<BlogPost | null> {
  const response = await fetch(
    `${API}/blog/${encodeURIComponent(slug)}`,
    { cache: 'no-store' },
  );
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error('Não foi possível carregar esta publicação.');
  }
  return (await response.json()) as BlogPost;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(
    new Date(value),
  );
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  let post: BlogPost | null;
  try {
    post = await getPost(slug);
  } catch {
    return (
      <p role="alert" className="py-16 text-rose-300">
        Não foi possível carregar a publicação. Tente novamente mais tarde.
      </p>
    );
  }
  if (!post) notFound();

  return (
    <article className="mx-auto max-w-3xl">
      <Link
        href="/blog"
        className="mt-8 inline-flex text-sm text-cobalt underline underline-offset-4"
      >
        ← Voltar ao blog
      </Link>
      <header className="py-8">
        <p className="text-sm text-ink/60">
          {formatDate(post.createdAt)} · {post.readingMinutes} min de leitura
        </p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-6xl">
          {post.title}
        </h1>
        {post.excerpt && (
          <p className="mt-4 text-xl leading-relaxed text-ink/75">
            {post.excerpt}
          </p>
        )}
      </header>
      {post.coverImageUrl && (
        <Image
          src={post.coverImageUrl}
          alt=""
          width={1600}
          height={900}
          priority
          sizes="(max-width: 768px) 100vw, 768px"
          className="mb-10 aspect-video w-full rounded-2xl border border-ink/10 object-cover"
        />
      )}
      <div
        className="blog-content"
        dangerouslySetInnerHTML={{ __html: post.content }}
      />
      <BlogInteractions
        slug={post.slug}
        initialLikes={post.likeCount}
        initialComments={post.commentCount}
      />
    </article>
  );
}
