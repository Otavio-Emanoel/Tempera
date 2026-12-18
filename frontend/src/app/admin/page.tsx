'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldAlert, RefreshCw, Pause, Play, Radio } from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import AdminVpsHealthCards from '../../components/admin/AdminVpsHealthCards';
import AdminTelemetryCards from '../../components/admin/AdminTelemetryCards';
import AdminLiveTrafficPanel from '../../components/admin/AdminLiveTrafficPanel';
import AdminUsersTable from '../../components/admin/AdminUsersTable';
import { api, ApiError } from '../../services/api';
import { tokenStorage } from '../../services/tokenStorage';
import type { SystemMetrics, UserProfile, UserRole } from '../../types/api';

type StreamStatus = 'connecting' | 'live' | 'paused' | 'error';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [hasNonAdminSession, setHasNonAdminSession] = useState<boolean>(false);
  const [isLive, setIsLive] = useState(true);
  const [streamStatus, setStreamStatus] = useState<StreamStatus>('connecting');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const checkRole = async () => {
      if (tokenStorage.isGuest()) {
        if (active) {
          setHasNonAdminSession(true);
          setIsAuthorized(false);
        }
        return;
      }
      try {
        const user = await api.auth.getMe();
        if (!active) return;
        if (user && user.role === 'ADMIN') {
          setIsAuthorized(true);
        } else {
          setHasNonAdminSession(Boolean(user));
          setIsAuthorized(false);
          if (user) {
            router.replace('/feed');
          }
        }
      } catch {
        if (active) {
          setHasNonAdminSession(false);
          setIsAuthorized(false);
        }
      }
    };
    void checkRole();
    return () => {
      active = false;
    };
  }, [router]);

  const fetchAdminData = useCallback(async () => {
    setIsLoading(true);
    setErrorBanner(null);
    try {
      const [metricsData, usersData] = await Promise.all([
        api.admin.getMetrics(),
        api.admin.getUsers(),
      ]);
      setMetrics(metricsData);
      setUsers(usersData.users);
    } catch (err) {
      if (err instanceof ApiError && (err.statusCode === 401 || err.statusCode === 403)) {
        setIsAuthorized(false);
      } else {
        setErrorBanner('Não foi possível atualizar os dados da API agora.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthorized !== true) return;
    let active = true;
    (async () => {
      try {
        const [metricsData, usersData] = await Promise.all([
          api.admin.getMetrics(),
          api.admin.getUsers(),
        ]);
        if (!active) return;
        setMetrics(metricsData);
        setUsers(usersData.users);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && (err.statusCode === 401 || err.statusCode === 403)) {
          setIsAuthorized(false);
        } else {
          setErrorBanner('Não foi possível atualizar os dados da API agora.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isAuthorized]);

  useEffect(() => {
    if (isAuthorized !== true || !isLive) return;

    let cancelled = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let controller = new AbortController();

    const startStream = async () => {
      if (cancelled) return;
      controller = new AbortController();
      setStreamStatus('connecting');

      try {
        await api.admin.streamMetrics(
          {
            onOpen: () => {
              if (!cancelled) {
                setStreamStatus('live');
                setErrorBanner(null);
              }
            },
            onMetrics: (nextMetrics) => {
              if (!cancelled) {
                setMetrics(nextMetrics);
                setIsLoading(false);
              }
            },
            onError: (err) => {
              if (cancelled) return;
              if (err instanceof ApiError && (err.statusCode === 401 || err.statusCode === 403)) {
                setIsAuthorized(false);
                setStreamStatus('error');
              }
            },
          },
          controller.signal
        );

        if (!cancelled && isLive) {
          setStreamStatus('connecting');
          reconnectTimer = setTimeout(() => {
            void startStream();
          }, 3000);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && (err.statusCode === 401 || err.statusCode === 403)) {
          return;
        }
        setStreamStatus('error');
        reconnectTimer = setTimeout(() => {
          void startStream();
        }, 3000);
      }
    };

    void startStream();

    return () => {
      cancelled = true;
      controller.abort();
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };
  }, [isAuthorized, isLive]);

  const handleToggleRole = async (user: UserProfile) => {
    const nextRole: UserRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    setUpdatingUid(user.uid);

    try {
      const updated = await api.admin.updateUserRole(user.uid, nextRole);
      setUsers((prev) => prev.map((u) => (u.uid === user.uid ? { ...u, role: updated.role } : u)));
    } catch {
      setErrorBanner('Não foi possível alterar o papel do usuário.');
    } finally {
      setUpdatingUid(null);
    }
  };

  if (isAuthorized === null) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FFF9F2] items-center justify-center p-4">
        <p className="text-sm font-bold text-[#787878] font-display">
          Verificando permissões de administrador...
        </p>
      </div>
    );
  }

  if (isAuthorized === false) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 items-center justify-center p-4">
        <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-8 max-w-md text-center space-y-4">
          <ShieldAlert className="w-12 h-12 text-[#DC2626] mx-auto" />
          <h1 className="text-xl font-black text-[#0C0A09] font-display">Acesso Restrito</h1>
          <p className="text-xs text-[#787878]">
            Esta área é reservada para administradores autenticados do sistema Tempera.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="bg-[#FED74C] text-[#0C0A09] px-4 py-2 rounded-xl neo-border-sm font-display text-xs font-black"
            >
              Fazer Login
            </Link>
            <Link
              href={hasNonAdminSession ? '/feed' : '/?screen=choice'}
              className="bg-white text-[#0C0A09] px-4 py-2 rounded-xl neo-border-sm font-display text-xs font-black"
            >
              {hasNonAdminSession ? 'Voltar ao Feed' : 'Tela Inicial'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const effectiveStatus: StreamStatus = isLive ? streamStatus : 'paused';

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex-1 w-full">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="bg-[#FED74C] neo-border-sm p-1.5 rounded-lg text-[#0C0A09]">
                <ShieldAlert className="w-5 h-5 text-[#0C0A09]" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
                Torre de Controle & Telemetria
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full neo-border-sm text-[11px] font-black font-display ${
                  effectiveStatus === 'live'
                    ? 'bg-[#DCFCE7] text-[#166534]'
                    : effectiveStatus === 'paused'
                      ? 'bg-gray-100 text-[#787878]'
                      : 'bg-[#FEF3C7] text-[#92400E]'
                }`}
              >
                <Radio
                  className={`w-3.5 h-3.5 ${effectiveStatus === 'live' ? 'animate-pulse text-[#16A34A]' : ''}`}
                />
                {effectiveStatus === 'live'
                  ? 'Ao Vivo (2s)'
                  : effectiveStatus === 'paused'
                    ? 'Pausado'
                    : effectiveStatus === 'error'
                      ? 'Reconectando...'
                      : 'Conectando...'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#787878] font-medium">
              Monitoramento em tempo real da VPS, tráfego do site, Security Shield e usuários
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <button
              onClick={() => setIsLive((prev) => !prev)}
              className="bg-white hover:bg-[#FED74C] text-[#0C0A09] px-3.5 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              {isLive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isLive ? 'Pausar Live' : 'Retomar Live'}</span>
            </button>

            <button
              onClick={fetchAdminData}
              className="bg-white hover:bg-[#FED74C] text-[#0C0A09] px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Atualizar</span>
            </button>
          </div>
        </div>

        {errorBanner && (
          <div className="mb-6 bg-[#FEE2E2] text-[#991B1B] neo-border-sm rounded-2xl px-4 py-3 text-xs font-bold">
            {errorBanner}
          </div>
        )}

        {/* SAÚDE DA VPS E USO DO SITE AO VIVO */}
        <AdminVpsHealthCards metrics={metrics} />

        {/* MÉTRICAS DA API E SEGURANÇA */}
        <AdminTelemetryCards metrics={metrics} />

        {/* GRÁFICO DE TRÁFEGO AO VIVO E TOP ROTAS */}
        <AdminLiveTrafficPanel metrics={metrics} />

        {/* GESTÃO DE USUÁRIOS */}
        <AdminUsersTable
          users={users}
          updatingUid={updatingUid}
          onToggleRole={handleToggleRole}
        />
      </main>
    </div>
  );
}
