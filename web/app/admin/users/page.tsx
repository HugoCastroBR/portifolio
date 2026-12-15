'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { api, type User } from '@/lib/api';

export default function UsersPage() {
  const { token, user: me } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [editing, setEditing] = useState<User | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (successMessage = '') => {
    try {
      const data = await api<User[]>('/users', {}, token);
      setUsers(data);
      setMsg(successMessage);
    } catch (error) {
      setMsg(
        error instanceof Error ? error.message : 'Não foi possível carregar os usuários.',
      );
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const formData = new FormData(event.currentTarget);
    const body: Record<string, FormDataEntryValue> = {
      name: formData.get('name') ?? '',
      email: formData.get('email') ?? '',
    };
    const password = formData.get('password');
    const role = formData.get('role');
    if (password) body.password = password;
    if (role) body.role = role;

    setBusy(true);
    setMsg('');
    try {
      await api(
        `/users/${editing.id}`,
        { method: 'PATCH', body: JSON.stringify(body) },
        token,
      );
      setEditing(null);
      await load('Usuário atualizado.');
    } catch (error) {
      setMsg(error instanceof Error ? error.message : 'Não foi possível atualizar o usuário.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">Usuários cadastrados</h1>
      <p className="mb-4 max-w-prose text-sm">
        Somente administradores podem editar nome, e-mail, senha e cargo.
      </p>
      {msg && (
        <p role="status" className="mb-3 text-sm">
          {msg}
        </p>
      )}
      {editing && (
        <form
          key={editing.id}
          onSubmit={saveUser}
          className="mb-8 grid gap-3 rounded-xl border border-ink/15 bg-surface/70 p-5 sm:grid-cols-2"
        >
          <h2 className="text-xl font-bold sm:col-span-2">
            Editando {editing.name}
          </h2>
          <label className="grid gap-1 text-sm">
            Nome
            <input
              name="name"
              required
              minLength={2}
              maxLength={80}
              defaultValue={editing.name}
              className="input"
            />
          </label>
          <label className="grid gap-1 text-sm">
            E-mail
            <input
              name="email"
              type="email"
              required
              maxLength={254}
              defaultValue={editing.email}
              className="input"
            />
          </label>
          {editing.id !== me?.id && (
            <label className="grid gap-1 text-sm">
              Cargo
              <select
                name="role"
                defaultValue={editing.role}
                className="input"
              >
                <option value="USER">Usuário</option>
                <option value="EDITOR">Editor</option>
                <option value="ADMIN">Admin</option>
              </select>
            </label>
          )}
          <label className="grid gap-1 text-sm">
            Nova senha (opcional)
            <input
              name="password"
              type="password"
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              className="input"
            />
          </label>
          <div className="flex items-end gap-3 sm:col-span-2">
            <button disabled={busy} className="btn">
              {busy ? 'Salvando…' : 'Salvar alterações'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="cursor-pointer underline"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
      <ul className="divide-y divide-ink/20">
        {users.map((user) => (
          <li
            key={user.id}
            className="flex flex-wrap items-center justify-between gap-3 py-3"
          >
            <span>
              <b>{user.name}</b>{' '}
              <span className="text-sm text-ink/70">
                {user.email} · {user.role}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setEditing(user)}
              className="cursor-pointer underline"
            >
              Editar
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
