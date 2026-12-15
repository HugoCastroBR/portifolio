'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { api, type User, type UserRole } from '@/lib/api';

export default function UsersPage() {
  const { token, user: me } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [msg, setMsg] = useState('');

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

  async function changeRole(id: string, role: UserRole) {
    try {
      await api(
        `/users/${id}/role`,
        { method: 'PATCH', body: JSON.stringify({ role }) },
        token,
      );
      await load('Cargo atualizado.');
    } catch (error) {
      setMsg(error instanceof Error ? error.message : 'Não foi possível atualizar o cargo.');
    }
  }

  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">Usuários e cargos</h1>
      <p className="mb-4 max-w-prose text-sm">
        Admin gerencia tudo. Editor gerencia os itens do portfólio. Usuário só
        tem conta.
      </p>
      {msg && (
        <p role="status" className="mb-3 text-sm">
          {msg}
        </p>
      )}
      <ul className="divide-y divide-ink/20">
        {users.map((user) => (
          <li
            key={user.id}
            className="flex flex-wrap items-center justify-between gap-3 py-3"
          >
            <span>
              <b>{user.name}</b>{' '}
              <span className="text-sm text-ink/70">{user.email}</span>
            </span>
            {user.id === me?.id ? (
              <span className="text-sm">Você (Admin)</span>
            ) : (
              <select
                value={user.role}
                onChange={(event) =>
                  void changeRole(user.id, event.target.value as UserRole)
                }
                className="input w-auto"
                aria-label={`Cargo de ${user.name}`}
              >
                <option value="USER">Usuário</option>
                <option value="EDITOR">Editor</option>
                <option value="ADMIN">Admin</option>
              </select>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
