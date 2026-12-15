'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { api, type BlogComment } from '@/lib/api';

type Props = {
  slug: string;
  initialLikes: number;
  initialComments: number;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export default function BlogInteractions({
  slug,
  initialLikes,
  initialComments,
}: Props) {
  const { token, user } = useAuth();
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [likeCount, setLikeCount] = useState(initialLikes);
  const [commentCount, setCommentCount] = useState(initialComments);
  const [liked, setLiked] = useState(false);
  const [content, setContent] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadComments = useCallback(async () => {
    try {
      const data = await api<BlogComment[]>(
        `/blog/${encodeURIComponent(slug)}/comments`,
      );
      setComments(data);
      setCommentCount(data.length);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Não foi possível carregar os comentários.',
      );
    }
  }, [slug]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  useEffect(() => {
    if (!token) {
      setLiked(false);
      return;
    }
    api<{ liked: boolean; likeCount: number }>(
      `/blog/${encodeURIComponent(slug)}/like`,
      {},
      token,
    )
      .then((status) => {
        setLiked(status.liked);
        setLikeCount(status.likeCount);
      })
      .catch((statusError: unknown) => {
        setError(
          statusError instanceof Error
            ? statusError.message
            : 'Não foi possível carregar as curtidas.',
        );
      });
  }, [slug, token]);

  async function toggleLike() {
    if (!token || busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await api<{ liked: boolean; likeCount: number }>(
        `/blog/${encodeURIComponent(slug)}/like`,
        { method: liked ? 'DELETE' : 'PUT' },
        token,
      );
      setLiked(result.liked);
      setLikeCount(result.likeCount);
    } catch (likeError) {
      setError(
        likeError instanceof Error
          ? likeError.message
          : 'Não foi possível atualizar a curtida.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !content.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      await api<BlogComment>(
        `/blog/${encodeURIComponent(slug)}/comments`,
        {
          method: 'POST',
          body: JSON.stringify({ content: content.trim() }),
        },
        token,
      );
      setContent('');
      await loadComments();
    } catch (commentError) {
      setError(
        commentError instanceof Error
          ? commentError.message
          : 'Não foi possível publicar o comentário.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-14 border-t border-ink/15 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">
          Comentários <span className="text-ink/60">({commentCount})</span>
        </h2>
        {user ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void toggleLike()}
            aria-pressed={liked}
            className={`rounded-full border px-4 py-2 font-semibold transition-colors ${
              liked
                ? 'border-cobalt bg-cobalt/15 text-cobalt'
                : 'border-ink/20 hover:border-cobalt/60'
            }`}
          >
            {liked ? '♥ Curtido' : '♡ Curtir'} · {likeCount}
          </button>
        ) : (
          <Link href="/login" className="rounded-full border border-ink/20 px-4 py-2">
            Entre para curtir · {likeCount}
          </Link>
        )}
      </div>

      {user ? (
        <form onSubmit={submitComment} className="mt-6 grid gap-3">
          <label htmlFor="blog-comment" className="text-sm font-semibold">
            Comentar como {user.name}
          </label>
          <textarea
            id="blog-comment"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={1200}
            rows={4}
            required
            placeholder="Compartilhe sua opinião…"
            className="input"
          />
          <button
            disabled={busy || !content.trim()}
            className="btn w-fit"
          >
            {busy ? 'Enviando…' : 'Publicar comentário'}
          </button>
        </form>
      ) : (
        <p className="mt-6 text-ink/70">
          <Link href="/login" className="text-cobalt underline">
            Entre na sua conta
          </Link>{' '}
          para participar da conversa.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-rose-300">
          {error}
        </p>
      )}
      <ul className="mt-8 divide-y divide-ink/10">
        {comments.map((comment) => (
          <li key={comment.id} className="py-5">
            <div className="flex flex-wrap justify-between gap-2">
              <b>{comment.author.name}</b>
              <time
                dateTime={comment.createdAt}
                className="text-xs text-ink/55"
              >
                {formatDate(comment.createdAt)}
              </time>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-ink/80">
              {comment.content}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
