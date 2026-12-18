'use client';

import React from 'react';
import { Cpu, HardDrive, MemoryStick, Users } from 'lucide-react';
import type { SystemMetrics } from '../../types/api';

interface AdminVpsHealthCardsProps {
  metrics: SystemMetrics | null;
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

function progressColor(percent: number): string {
  if (percent >= 85) return 'bg-[#DC2626]';
  if (percent >= 65) return 'bg-[#F57820]';
  return 'bg-[#16A34A]';
}

function formatMbOrGb(mb: number): string {
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${Math.round(mb)} MB`;
}

/**
 * Cards em tempo real com uso de CPU, RAM e Disco da VPS + atividade ao vivo do site.
 */
export default function AdminVpsHealthCards({ metrics }: AdminVpsHealthCardsProps) {
  if (!metrics) return null;

  const host = metrics.host;
  const traffic = metrics.traffic;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* CPU da VPS */}
      <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black uppercase text-[#787878] font-display">
            CPU da VPS
          </span>
          <Cpu className="w-4 h-4 text-[#F57820]" />
        </div>
        {host ? (
          <>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black font-mono text-[#0C0A09]">
                {host.cpu.usagePercent.toFixed(1)}%
              </span>
              <span className="text-[11px] font-bold text-[#787878]">
                {host.cpu.cores} vCPUs
              </span>
            </div>
            <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden neo-border-sm">
              <div
                className={`h-full transition-all duration-500 ${progressColor(host.cpu.usagePercent)}`}
                style={{ width: `${Math.min(100, host.cpu.usagePercent)}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-bold text-[#787878]">
              <span>Load (1/5/15m):</span>
              <span className="font-mono text-[#0C0A09]">
                {host.cpu.loadAvg1m} / {host.cpu.loadAvg5m} / {host.cpu.loadAvg15m}
              </span>
            </div>
          </>
        ) : (
          <p className="text-xs text-[#787878] font-medium">Aguardando coletor da VPS...</p>
        )}
      </div>

      {/* Memória RAM da VPS */}
      <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black uppercase text-[#787878] font-display">
            Memória RAM (VPS)
          </span>
          <MemoryStick className="w-4 h-4 text-[#0284C7]" />
        </div>
        {host ? (
          <>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black font-mono text-[#0C0A09]">
                {host.memory.usagePercent.toFixed(1)}%
              </span>
              <span className="text-[11px] font-bold text-[#787878]">
                {formatMbOrGb(host.memory.usedMb)} / {formatMbOrGb(host.memory.totalMb)}
              </span>
            </div>
            <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden neo-border-sm">
              <div
                className={`h-full transition-all duration-500 ${progressColor(host.memory.usagePercent)}`}
                style={{ width: `${Math.min(100, host.memory.usagePercent)}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-bold text-[#787878]">
              <span>Disponível:</span>
              <span className="font-mono text-[#16A34A]">
                {formatMbOrGb(host.memory.availableMb)}
              </span>
            </div>
          </>
        ) : (
          <p className="text-xs text-[#787878] font-medium">Aguardando coletor da VPS...</p>
        )}
      </div>

      {/* Disco da VPS */}
      <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black uppercase text-[#787878] font-display">
            Armazenamento (/)
          </span>
          <HardDrive className="w-4 h-4 text-[#7C3AED]" />
        </div>
        {host?.disk ? (
          <>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black font-mono text-[#0C0A09]">
                {host.disk.usagePercent.toFixed(1)}%
              </span>
              <span className="text-[11px] font-bold text-[#787878]">
                {host.disk.usedGb.toFixed(1)} / {host.disk.totalGb.toFixed(1)} GB
              </span>
            </div>
            <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden neo-border-sm">
              <div
                className={`h-full transition-all duration-500 ${progressColor(host.disk.usagePercent)}`}
                style={{ width: `${Math.min(100, host.disk.usagePercent)}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-bold text-[#787878]">
              <span>Livre ({host.hostname}):</span>
              <span className="font-mono text-[#16A34A]">
                {host.disk.availableGb.toFixed(1)} GB
              </span>
            </div>
          </>
        ) : (
          <p className="text-xs text-[#787878] font-medium">Disco indisponível neste ambiente.</p>
        )}
      </div>

      {/* Uso do Site em Tempo Real */}
      <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black uppercase text-[#787878] font-display">
            Uso do Site (Ao Vivo)
          </span>
          <Users className="w-4 h-4 text-[#16A34A]" />
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-black font-mono text-[#0C0A09]">
            {(traffic?.requestsPerSecond ?? 0).toFixed(1)}
            <span className="text-xs font-bold text-[#787878] ml-1">req/s</span>
          </span>
          <span className="text-[11px] font-black bg-[#FED74C] text-[#0C0A09] px-2 py-0.5 rounded-full neo-border-sm">
            {traffic?.activeUsers5m ?? 0} online (5m)
          </span>
        </div>
        <div className="space-y-1 pt-1 text-xs font-bold">
          <div className="flex justify-between">
            <span>Total HTTP:</span>
            <span className="font-mono">{traffic?.totalRequests ?? 0}</span>
          </div>
          <div className="flex justify-between">
            <span>Erros 4xx / 5xx:</span>
            <span className="font-mono text-[#DC2626]">
              {traffic?.status4xx ?? 0} / {traffic?.status5xx ?? 0}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Uptime VPS:</span>
            <span className="font-mono text-[#787878]">
              {host ? formatUptime(host.uptimeSeconds) : formatUptime(metrics.server.uptimeSeconds)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
