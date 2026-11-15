'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert, RefreshCw } from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import AdminTelemetryCards from '../../components/admin/AdminTelemetryCards';
import AdminUsersTable from '../../components/admin/AdminUsersTable';
import {
  MOCK_ADMIN_METRICS,
  MOCK_ADMIN_USERS,
} from '../../components/admin/adminConstants';
import { api } from '../../services/api';
import { tokenStorage } from '../../services/tokenStorage';
import type { SystemMetrics, UserProfile, UserRole } from '../../types/api';

async function loadAdminSnapshot(): Promise<{
  metrics: SystemMetrics;
  users: UserProfile[];
}> {
  try {
    const [metricsData, usersData] = await Promise.all([
      api.admin.getMetrics(),
      api.admin.getUsers(),
    ]);
    return { metrics: metricsData, users: usersData.users };
  } catch {
    // Mock se backend Fastify offline
    return { metrics: MOCK_ADMIN_METRICS, users: MOCK_ADMIN_USERS };
  }
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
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
    const snapshot = await loadAdminSnapshot();
    setMetrics(snapshot.metrics);
    setUsers(snapshot.users);
    setIsLoading(false);
  };

  useEffect(() => {
    let active = true;
    loadAdminSnapshot().then((snapshot) => {
      if (!active) return;
      setMetrics(snapshot.metrics);
      setUsers(snapshot.users);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleRole = async (user: UserProfile) => {
    const nextRole: UserRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    setUpdatingUid(user.uid);

    try {
      await api.admin.updateUserRole(user.uid, nextRole);
    } catch {
      // Local
    } finally {
      setUsers((prev) =>
        prev.map((u) => (u.uid === user.uid ? { ...u, role: nextRole } : u))
      );
      setUpdatingUid(null);
    }
  };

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
        <AdminTelemetryCards metrics={metrics} />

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
