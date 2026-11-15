'use client';

import React, { useState } from 'react';
import { Search, Users } from 'lucide-react';
import type { UserProfile } from '../../types/api';

const CULINARY_LITERACY_LABELS: Record<string, string> = {
  BEGINNER: 'Iniciante',
  INTERMEDIATE: 'Intermediário',
};

interface AdminUsersTableProps {
  users: UserProfile[];
  updatingUid: string | null;
  onToggleRole: (user: UserProfile) => void;
}

/**
 * Seção de gestão de usuários cadastrados com filtro por nome/e-mail
 * e tabela interativa para promoção ou rebaixamento de papel.
 */
export default function AdminUsersTable({
  users,
  updatingUid,
  onToggleRole,
}: AdminUsersTableProps) {
  const [searchUser, setSearchUser] = useState('');

  const normalizedQuery = searchUser.toLowerCase();
  const filteredUsers = users.filter(
    (u) =>
      u.email.toLowerCase().includes(normalizedQuery) ||
      (u.displayName && u.displayName.toLowerCase().includes(normalizedQuery))
  );

  return (
    <section className="bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h2 className="text-xl font-black text-[#0C0A09] font-display flex items-center gap-2">
            <Users className="w-5 h-5 text-[#F57820]" />
            <span>Gestão de Usuários Cadastrados ({users.length})</span>
          </h2>
          <p className="text-xs text-[#787878] mt-0.5">
            Alterne papéis de acesso entre Usuário comum e Administrador
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filtrar por nome ou e-mail..."
            value={searchUser}
            onChange={(e) => setSearchUser(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-[#FFF9F2] neo-border-sm rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b text-[#787878] font-black uppercase text-[10px] font-display">
              <th className="pb-3">Usuário</th>
              <th className="pb-3">Papel Atual</th>
              <th className="pb-3">Alfabetização Culinária</th>
              <th className="pb-3 text-right">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 font-medium">
            {filteredUsers.map((user) => (
              <tr key={user.uid} className="hover:bg-[#FFF9F2] transition-colors">
                <td className="py-3.5">
                  <div className="font-bold text-[#0C0A09]">
                    {user.displayName || 'Sem Nome'}
                  </div>
                  <div className="text-[11px] text-gray-500">{user.email}</div>
                </td>
                <td className="py-3.5">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full neo-border-sm font-display text-[10px] font-black uppercase ${
                      user.role === 'ADMIN'
                        ? 'bg-[#FED74C] text-[#0C0A09]'
                        : 'bg-gray-100 text-[#787878]'
                    }`}
                  >
                    {user.role === 'ADMIN' ? 'Administrador' : 'Usuário'}
                  </span>
                </td>
                <td className="py-3.5 text-[#0C0A09] font-bold">
                  {CULINARY_LITERACY_LABELS[user.culinaryLiteracyLevel] ?? 'Avançado'}
                </td>
                <td className="py-3.5 text-right">
                  <button
                    onClick={() => onToggleRole(user)}
                    disabled={updatingUid === user.uid}
                    className="bg-white hover:bg-[#FED74C] text-[#0C0A09] px-3 py-1.5 rounded-xl neo-border-sm font-display text-[11px] font-black cursor-pointer active:scale-95 transition-all disabled:opacity-50"
                  >
                    {user.role === 'ADMIN' ? 'Rebaixar para Usuário' : 'Promover a Admin'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
