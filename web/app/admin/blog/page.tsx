'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import ImageUploadField from '@/components/ImageUploadField';
import RichTextEditor from '@/components/RichTextEditor';
import { api, type BlogPost } from '@/lib/api';

export default function AdminBlogPage() {
  const { token } = useAuth();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [editing, setEditing] = useState<BlogPost | null>(null);
  const [content, setContent] = useState('<p></p>');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [published, setPublished] = useState(false);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await api<BlogPost[]>('/admin/blog', {}, token);
      setPosts(data);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Não foi possível carregar as publicações.',
      );
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setContent(editing?.content ?? '<p></p>');
    setCoverImageUrl(editing?.coverImageUrl ?? '');
    setPublished(editing?.published ?? false);
  }, [
    editing?.id,
    editing?.content,
    editing?.coverImageUrl,
    editing?.published,
    version,
  ]);

  async function savePost(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await api(
        editing ? `/admin/blog/${editing.id}` : '/admin/blog',
        {
          method: editing ? 'PUT' : 'POST',
          body: JSON.stringify({
            title: formData.get('title'),
            excerpt: formData.get('excerpt'),
            content,
            coverImageUrl: coverImageUrl || undefined,
            published: formData.get('published') === 'on',
          }),
        },
        token,
      );
      setEditing(null);
      setVersion((current) => current + 1);
      setMessage(editing ? 'Publicação atualizada.' : 'Publicação criada.');
      await load();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Não foi possível salvar a publicação.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function deletePost(post: BlogPost) {
    if (!confirm(`Excluir "${post.title}" e todos os seus comentários?`)) {
      return;
    }
    setError('');
    setMessage('');
    try {
      await api(`/admin/blog/${post.id}`, { method: 'DELETE' }, token);
      if (editing?.id === post.id) setEditing(null);
      await load();
      setMessage('Publicação excluída.');
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Não foi possível excluir a publicação.',
      );
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
      <form
        key={`${editing?.id ?? 'new'}-${version}`}
        onSubmit={savePost}
        className="flex min-w-0 flex-col gap-4"
      >
        <h1 className="text-2xl font-bold">
          {editing ? 'Editar publicação' : 'Nova publicação'}
        </h1>
        <label className="grid gap-1 text-sm">
          Título
          <input
            name="title"
            required
            maxLength={140}
            defaultValue={editing?.title}
            className="input"
            placeholder="Um título claro e interessante"
          />
        </label>
        <label className="grid gap-1 text-sm">
          Resumo
          <textarea
            name="excerpt"
            maxLength={280}
            defaultValue={editing?.excerpt ?? ''}
            rows={2}
            className="input"
            placeholder="Resumo exibido na lista do blog (opcional)"
          />
        </label>
        <input type="hidden" name="coverImageUrl" value={coverImageUrl} />
        <ImageUploadField
          label="Imagem de capa"
          token={token}
          value={coverImageUrl}
          onChange={setCoverImageUrl}
        />
        <div className="grid gap-2">
          <span className="text-sm font-semibold">Conteúdo</span>
          <RichTextEditor
            key={`${editing?.id ?? 'new'}-${version}`}
            value={editing?.content ?? '<p></p>'}
            token={token}
            onChange={setContent}
          />
          <p className="text-xs text-ink/60">
            O tempo de leitura é estimado automaticamente a 200 palavras por
            minuto.
          </p>
        </div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="published"
            checked={published}
            onChange={(event) => setPublished(event.target.checked)}
          />
          Publicar no blog
        </label>
        {error && (
          <p role="alert" className="text-sm text-rose-300">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="text-sm text-emerald-300">
            {message}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button disabled={busy} className="btn">
            {busy ? 'Salvando…' : editing ? 'Salvar alterações' : 'Salvar rascunho'}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="cursor-pointer underline"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      <section>
        <h2 className="mb-3 text-xl font-bold">Publicações</h2>
        {!posts.length && (
          <p className="text-sm text-ink/70">Ainda não há publicações.</p>
        )}
        <ul className="divide-y divide-ink/15">
          {posts.map((post) => (
            <li
              key={post.id}
              className="flex items-start gap-3 py-4"
            >
              {post.coverImageUrl && (
                <Image
                  src={post.coverImageUrl}
                  alt=""
                  width={120}
                  height={80}
                  className="h-16 w-24 shrink-0 rounded-md object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{post.title}</p>
                <p className="text-xs text-ink/65">
                  {post.published ? 'Publicado' : 'Rascunho'} ·{' '}
                  {post.readingMinutes} min · {post.commentCount} comentários ·{' '}
                  {post.likeCount} curtidas
                </p>
                <div className="mt-2 flex gap-3 text-sm">
                  <button
                    type="button"
                    onClick={() => setEditing(post)}
                    className="cursor-pointer underline"
                  >
                    Editar
                  </button>
                  {post.published && (
                    <Link
                      href={`/blog/${post.slug}`}
                      target="_blank"
                      className="underline"
                    >
                      Ver
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => void deletePost(post)}
                    className="cursor-pointer text-rose-300 underline"
                  >
                    Excluir
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
