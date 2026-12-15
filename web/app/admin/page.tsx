'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import ImageUploadField from '@/components/ImageUploadField';
import { api, type Entry } from '@/lib/api';

const TYPES: Record<string, string> = {
  EXPERIENCE: 'Experiência',
  PROJECT: 'Projeto',
  COURSE: 'Curso',
};

export default function AdminPage() {
  const { token } = useAuth();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [version, setVersion] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<Entry[]>('/entries', {}, token);
      setEntries(data);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar os itens.');
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setImageUrl(editing?.imageUrl ?? '');
  }, [editing?.id, editing?.imageUrl, version]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const body = {
      ...Object.fromEntries(formData),
      imageUrl: imageUrl || undefined,
      published: formData.get('published') === 'on',
    };
    setBusy(true);
    setError('');
    try {
      await api(
        editing ? `/entries/${editing.id}` : '/entries',
        {
          method: editing ? 'PATCH' : 'POST',
          body: JSON.stringify(body),
        },
        token,
      );
      setEditing(null);
      setVersion((value) => value + 1);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar o item.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm('Excluir este item?')) return;
    setError('');
    try {
      await api(`/entries/${id}`, { method: 'DELETE' }, token);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível excluir o item.');
    }
  }

  return (
    <div className="grid gap-10 md:grid-cols-2">
      <form
        key={editing?.id ?? `novo-${version}`}
        onSubmit={onSubmit}
        className="flex flex-col gap-3"
      >
        <h1 className="text-2xl font-bold">
          {editing ? 'Editar item' : 'Novo item'}
        </h1>
        <select
          name="type"
          defaultValue={
            editing && editing.type in TYPES ? editing.type : 'EXPERIENCE'
          }
          className="input"
        >
          {Object.entries(TYPES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <input
          name="title"
          required
          placeholder="Título (cargo, projeto ou curso)"
          defaultValue={editing?.title}
          className="input"
        />
        <input
          name="org"
          placeholder="Empresa ou instituição"
          defaultValue={editing?.org ?? ''}
          className="input"
        />
        <div className="flex gap-3">
          <label className="flex-1 text-sm">
            Início
            <input
              type="month"
              name="startDate"
              defaultValue={editing?.startDate ?? ''}
              className="input"
            />
          </label>
          <label className="flex-1 text-sm">
            Fim
            <input
              type="month"
              name="endDate"
              defaultValue={editing?.endDate ?? ''}
              className="input"
            />
          </label>
        </div>
        <input
          name="url"
          type="url"
          placeholder="Link (repositório, certificado, site)"
          defaultValue={editing?.url ?? ''}
          className="input"
        />
        <input type="hidden" name="imageUrl" value={imageUrl} />
        <ImageUploadField
          label="Imagem do projeto"
          token={token}
          value={imageUrl}
          onChange={setImageUrl}
        />
        <input
          name="tags"
          placeholder="Categorias e tecnologias, separadas por vírgula"
          defaultValue={editing?.tags}
          className="input"
        />
        <textarea
          name="description"
          rows={5}
          placeholder="Descrição"
          defaultValue={editing?.description ?? ''}
          className="input"
        />
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="published"
            defaultChecked={editing?.published ?? true}
          />
          Publicado no portfólio
        </label>
        {error && (
          <p role="alert" className="text-sm text-rose-300">
            {error}
          </p>
        )}
        <div className="flex gap-3">
          <button disabled={busy} className="btn">
            {busy ? 'Salvando…' : 'Salvar item'}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="underline"
            >
              Cancelar
            </button>
          )}
        </div>
      </form>

      <section>
        <h2 className="mb-3 text-2xl font-bold">Itens cadastrados</h2>
        {!entries.length && (
          <p>Nenhum item ainda. Use o formulário para criar o primeiro.</p>
        )}
        <ul className="divide-y divide-ink/20">
          {entries.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 py-3"
            >
              <span>
                <b>{item.title}</b>{' '}
                <span className="text-sm text-ink/70">
                  ({TYPES[item.type] ?? item.type}
                  {item.published ? '' : ', rascunho'})
                </span>
              </span>
              <span className="flex gap-3 text-sm">
                <button
                  onClick={() => setEditing(item)}
                  className="cursor-pointer underline"
                >
                  Editar
                </button>
                <button
                  onClick={() => void remove(item.id)}
                  className="cursor-pointer text-rose-300 underline"
                >
                  Excluir
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
