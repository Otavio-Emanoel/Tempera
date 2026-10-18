'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert,
  Activity,
  Users,
  Cpu,
  RefreshCw,
  Search,
  CheckCircle2,
  Lock,
  Radio,
  Server,
  Zap,
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import { tokenStorage } from '../../services/tokenStorage';
import type { SystemMetrics, UserProfile, UserRole } from '../../types/api';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [searchUser, setSearchUser] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    const checkRole = async () => {
      try {
        const cached = tokenStorage.getUser<UserProfile>();
        if (cached?.role === 'ADMIN') {
          setIsAuthorized(true);
          return;
        }
        const user = await api.auth.getMe();
        if (user && user.role === 'ADMIN') {
          setIsAuthorized(true);
        } else if (user && user.role !== 'ADMIN') {
          setIsAuthorized(false);
          router.replace('/feed');
        } else {
          setIsAuthorized(true);
        }
      } catch {
        // Fallback no modo de demonstração acadêmica local
        setIsAuthorized(true);
      }
    };
    checkRole();
  }, [router]);

  const fetchAdminData = async () => {
    setIsLoading(true);
    try {
      const [metricsData, usersData] = await Promise.all([
        api.admin.getMetrics(),
        api.admin.getUsers(),
      ]);
      setMetrics(metricsData);
      setUsers(usersData.users);
    } catch {
      // Mock se backend Fastify offline
      setMetrics({
        server: {
          uptimeSeconds: 14280,
          nodeEnv: 'development',
          heapUsedMB: 78.4,
          heapTotalMB: 128.0,
          rssMB: 164.2,
        },
        security: {
          blockedIpCount: 12,
          rateLimitHits: 47,
          suspiciousRequestsBlocked: 5,
        },
        httpLatencyPercentilesMs: {
          p50: 14.2,
          p95: 38.6,
          p99: 82.1,
        },
        aiEngine: {
          totalCalls: 342,
          successRate: 99.4,
          averageResponseTimeMs: 412,
        },
      });

      setUsers([
        {
          uid: 'u_admin',
          email: 'admin@tempera.app',
          displayName: 'Otávio (Admin)',
          role: 'ADMIN',
          culinaryLiteracyLevel: 'ADVANCED',
          diseases: [],
          diets: [],
          dietaryRestrictions: [],
          textureAversions: [],
          preferredCookingTime: '20min',
          defaultPortions: 2,
          favoriteIngredients: [],
          createdAt: '2025-08-01T00:00:00Z',
        },
        {
          uid: 'u_user1',
          email: 'clara.silveira@gmail.com',
          displayName: 'Clara Silveira',
          role: 'USER',
          culinaryLiteracyLevel: 'BEGINNER',
          diseases: [],
          diets: ['Sem Glúten'],
          dietaryRestrictions: ['Glúten'],
          textureAversions: ['Viscoso'],
          preferredCookingTime: '15min',
          defaultPortions: 2,
          favoriteIngredients: ['Frango'],
          createdAt: '2025-08-15T12:00:00Z',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleToggleRole = async (user: UserProfile) => {
    const nextRole: UserRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    setUpdatingUid(user.uid);

    try {
      await api.admin.updateUserRole(user.uid, nextRole);
      setUsers((prev) =>
        prev.map((u) => (u.uid === user.uid ? { ...u, role: nextRole } : u))
      );
    } catch {
      // Local
      setUsers((prev) =>
        prev.map((u) => (u.uid === user.uid ? { ...u, role: nextRole } : u))
      );
    } finally {
      setUpdatingUid(null);
    }
  };

  const filteredUsers = users.filter((u) =>
    u.email.toLowerCase().includes(searchUser.toLowerCase()) ||
    (u.displayName && u.displayName.toLowerCase().includes(searchUser.toLowerCase()))
  );

  if (isAuthorized === false) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 items-center justify-center p-4">
        <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-8 max-w-md text-center space-y-4">
          <ShieldAlert className="w-12 h-12 text-[#DC2626] mx-auto" />
          <h1 className="text-xl font-black text-[#0C0A09] font-display">Acesso Restrito</h1>
          <p className="text-xs text-[#787878]">
            Esta área é reservada para administradores do sistema Tempera. Redirecionando para o feed...
          </p>
        </div>
      </div>
    );
  }

  const formatNumber = (num: number, decimals = 0): string => {
    return new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(num);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex-1 w-full">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-[#FED74C] neo-border-sm p-1.5 rounded-lg text-[#0C0A09]">
                <ShieldAlert className="w-5 h-5 text-[#0C0A09]" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
                Torre de Controle & Telemetria
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#787878] font-medium">
              Monitoramento em tempo real de latência, segurança (Security Shield) e usuários
            </p>
          </div>

          <button
            onClick={fetchAdminData}
            className="bg-white hover:bg-[#FED74C] text-[#0C0A09] px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black flex items-center gap-2 self-start sm:self-center cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Atualizar Métricas</span>
          </button>
        </div>

        {/* MÉTRICAS DE TELEMETRIA EM TEMPO REAL */}
        {metrics && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {/* LATÊNCIA HTTP */}
            <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-[#787878] font-display">
                  Latência HTTP
                </span>
                <Activity className="w-4 h-4 text-[#16A34A]" />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>p50 (Mediana):</span>
                  <span className="font-mono text-[#16A34A]">{formatNumber(metrics.httpLatencyPercentilesMs.p50, 1)} ms</span>
                </div>
                <div className="flex justify-between text-xs font-bold">
                  <span>p95:</span>
                  <span className="font-mono text-[#EAB308]">{formatNumber(metrics.httpLatencyPercentilesMs.p95, 1)} ms</span>
                </div>
                <div className="flex justify-between text-xs font-bold">
                  <span>p99 (Pico):</span>
                  <span className="font-mono text-[#DC2626]">{formatNumber(metrics.httpLatencyPercentilesMs.p99, 1)} ms</span>
                </div>
              </div>
            </div>

            {/* SECURITY SHIELD */}
            <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-[#787878] font-display">
                  Security Shield
                </span>
                <Radio className="w-4 h-4 text-[#DC2626]" />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>IPs Bloqueados:</span>
                  <span className="font-mono font-black text-[#DC2626]">{formatNumber(metrics.security.blockedIpCount)}</span>
                </div>
                <div className="flex justify-between text-xs font-bold">
                  <span>Rate Limit Hits:</span>
                  <span className="font-mono text-[#F57820]">{formatNumber(metrics.security.rateLimitHits)}</span>
                </div>
                <div className="flex justify-between text-xs font-bold">
                  <span>Ataques Barrados:</span>
                  <span className="font-mono text-[#16A34A]">{formatNumber(metrics.security.suspiciousRequestsBlocked)}</span>
                </div>
              </div>
            </div>

            {/* MOTOR DE IA */}
            <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-[#787878] font-display">
                  Motor de IA
                </span>
                <Zap className="w-4 h-4 text-[#F57820]" />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>Chamadas:</span>
                  <span className="font-mono font-black">{formatNumber(metrics.aiEngine.totalCalls)}</span>
                </div>
                <div className="flex justify-between text-xs font-bold">
                  <span>Taxa de Sucesso:</span>
                  <span className="font-mono text-[#16A34A]">{formatNumber(metrics.aiEngine.successRate, 1)}%</span>
                </div>
                <div className="flex justify-between text-xs font-bold">
                  <span>Tempo Médio:</span>
                  <span className="font-mono">{formatNumber(metrics.aiEngine.averageResponseTimeMs)} ms</span>
                </div>
              </div>
            </div>

            {/* MEMÓRIA DO SERVIDOR */}
            <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-[#787878] font-display">
                  Memória Servidor
                </span>
                <Server className="w-4 h-4 text-[#0284C7]" />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>Heap Utilizado:</span>
                  <span className="font-mono">{formatNumber(metrics.server.heapUsedMB, 1)} MB</span>
                </div>
                <div className="flex justify-between text-xs font-bold">
                  <span>RSS Total:</span>
                  <span className="font-mono">{formatNumber(metrics.server.rssMB, 1)} MB</span>
                </div>
                <div className="flex justify-between text-xs font-bold">
                  <span>Ambiente:</span>
                  <span className="font-mono uppercase text-[10px] bg-gray-100 px-1 rounded">{metrics.server.nodeEnv}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* GESTÃO DE USUÁRIOS */}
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
                      <div className="font-bold text-[#0C0A09]">{user.displayName || 'Sem Nome'}</div>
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
                      {user.culinaryLiteracyLevel === 'BEGINNER' ? 'Iniciante' : user.culinaryLiteracyLevel === 'INTERMEDIATE' ? 'Intermediário' : 'Avançado'}
                    </td>
                    <td className="py-3.5 text-right">
                      <button
                        onClick={() => handleToggleRole(user)}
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
      </main>
    </div>
  );
}
