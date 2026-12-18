'use client';

import React from 'react';
import { BarChart3, Globe } from 'lucide-react';
import type { SystemMetrics } from '../../types/api';

interface AdminLiveTrafficPanelProps {
  metrics: SystemMetrics | null;
}

/**
 * Gráfico de tráfego dos últimos 60 segundos (buckets de 2s) + ranking das rotas mais acessadas.
 */
export default function AdminLiveTrafficPanel({ metrics }: AdminLiveTrafficPanelProps) {
  const traffic = metrics?.traffic;
  if (!traffic) return null;

  const timeline = traffic.timeline || [];
  const maxRequests = Math.max(1, ...timeline.map((point) => point.requests));
  const topRoutes = traffic.topRoutes || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      {/* Gráfico ao vivo (últimos 60s) */}
      <section className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <h2 className="text-base font-black text-[#0C0A09] font-display flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#16A34A]" />
              <span>Tráfego nos últimos 60s</span>
            </h2>
            <p className="text-[11px] text-[#787878]">
              Cada barra representa uma janela de 2 segundos
            </p>
          </div>
          <span className="font-mono text-xs font-black bg-[#FFF9F2] px-2.5 py-1 rounded-xl neo-border-sm">
            Pico: {maxRequests} req/2s
          </span>
        </div>

        <div className="h-36 flex items-end gap-1 pt-2 px-1 bg-[#FFF9F2] rounded-2xl neo-border-sm p-3">
          {timeline.map((point) => {
            const heightPct = Math.max(6, Math.round((point.requests / maxRequests) * 100));
            const hasErrors = point.errors > 0;
            const timeLabel = new Date(point.timestamp).toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });

            return (
              <div
                key={point.timestamp}
                title={`${timeLabel} — ${point.requests} reqs (${point.errors} erros, ${point.avgLatencyMs} ms)`}
                className="flex-1 h-full flex items-end group relative"
              >
                <div
                  className={`w-full rounded-t transition-all duration-300 ${
                    point.requests === 0
                      ? 'bg-gray-200'
                      : hasErrors
                        ? 'bg-[#DC2626]'
                        : 'bg-[#16A34A] group-hover:bg-[#F57820]'
                  }`}
                  style={{ height: point.requests === 0 ? '4px' : `${heightPct}%` }}
                />
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[11px] font-bold text-[#787878]">
          <span>-60s</span>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#16A34A] inline-block" /> Sucesso
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#DC2626] inline-block" /> Com erros
            </span>
          </div>
          <span>Agora</span>
        </div>
      </section>

      {/* Top rotas mais acessadas */}
      <section className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <h2 className="text-base font-black text-[#0C0A09] font-display flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#0284C7]" />
              <span>Rotas Mais Acessadas</span>
            </h2>
            <p className="text-[11px] text-[#787878]">
              Contagem acumulada desde a última inicialização da API
            </p>
          </div>
        </div>

        {topRoutes.length === 0 ? (
          <p className="text-xs text-[#787878] py-6 text-center">
            Nenhuma requisição registrada ainda.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b text-[#787878] font-black uppercase text-[10px] font-display">
                  <th className="pb-2">Rota</th>
                  <th className="pb-2 text-right">Hits</th>
                  <th className="pb-2 text-right">Erros</th>
                  <th className="pb-2 text-right">Média</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {topRoutes.map((item) => (
                  <tr key={`${item.method}:${item.route}`} className="hover:bg-[#FFF9F2]">
                    <td className="py-2 pr-2 font-mono text-[11px] truncate max-w-[220px]">
                      <span className="inline-block px-1.5 py-0.5 mr-1.5 rounded bg-[#FED74C] text-[#0C0A09] font-black text-[10px]">
                        {item.method}
                      </span>
                      {item.route}
                    </td>
                    <td className="py-2 text-right font-mono font-black">{item.count}</td>
                    <td className="py-2 text-right font-mono text-[#DC2626]">
                      {item.errorCount}
                    </td>
                    <td className="py-2 text-right font-mono text-[#787878]">
                      {item.avgLatencyMs.toFixed(1)} ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
