'use client';

import React from 'react';
import { Activity, Radio, Server, Zap } from 'lucide-react';
import type { SystemMetrics } from '../../types/api';

interface TelemetryRow {
  label: string;
  value: string;
  valueClassName: string;
}

interface TelemetryCardConfig {
  title: string;
  icon: React.ReactNode;
  rows: TelemetryRow[];
}

interface AdminTelemetryCardsProps {
  metrics: SystemMetrics | null;
}

const formatNumber = (num: number, decimals = 0): string => {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
};

/**
 * Cards de telemetria em tempo real: latência HTTP, Security Shield,
 * métricas do motor de IA e uso de memória / ambiente do servidor.
 */
export default function AdminTelemetryCards({ metrics }: AdminTelemetryCardsProps) {
  if (!metrics) return null;

  const cards: TelemetryCardConfig[] = [
    {
      title: 'Latência HTTP',
      icon: <Activity className="w-4 h-4 text-[#16A34A]" />,
      rows: [
        {
          label: 'p50 (Mediana):',
          value: `${formatNumber(metrics.httpLatencyPercentilesMs.p50, 1)} ms`,
          valueClassName: 'font-mono text-[#16A34A]',
        },
        {
          label: 'p95:',
          value: `${formatNumber(metrics.httpLatencyPercentilesMs.p95, 1)} ms`,
          valueClassName: 'font-mono text-[#EAB308]',
        },
        {
          label: 'p99 (Pico):',
          value: `${formatNumber(metrics.httpLatencyPercentilesMs.p99, 1)} ms`,
          valueClassName: 'font-mono text-[#DC2626]',
        },
      ],
    },
    {
      title: 'Security Shield',
      icon: <Radio className="w-4 h-4 text-[#DC2626]" />,
      rows: [
        {
          label: 'IPs Bloqueados:',
          value: formatNumber(metrics.security.blockedIpCount),
          valueClassName: 'font-mono font-black text-[#DC2626]',
        },
        {
          label: 'Rate Limit Hits:',
          value: formatNumber(metrics.security.rateLimitHits),
          valueClassName: 'font-mono text-[#F57820]',
        },
        {
          label: 'Ataques Barrados:',
          value: formatNumber(metrics.security.suspiciousRequestsBlocked),
          valueClassName: 'font-mono text-[#16A34A]',
        },
      ],
    },
    {
      title: 'Motor de IA',
      icon: <Zap className="w-4 h-4 text-[#F57820]" />,
      rows: [
        {
          label: 'Chamadas:',
          value: formatNumber(metrics.aiEngine.totalCalls),
          valueClassName: 'font-mono font-black',
        },
        {
          label: 'Taxa de Sucesso:',
          value: `${formatNumber(metrics.aiEngine.successRate, 1)}%`,
          valueClassName: 'font-mono text-[#16A34A]',
        },
        {
          label: 'Tempo Médio:',
          value: `${formatNumber(metrics.aiEngine.averageResponseTimeMs)} ms`,
          valueClassName: 'font-mono',
        },
      ],
    },
    {
      title: 'Memória Servidor',
      icon: <Server className="w-4 h-4 text-[#0284C7]" />,
      rows: [
        {
          label: 'Heap Utilizado:',
          value: `${formatNumber(metrics.server.heapUsedMB, 1)} MB`,
          valueClassName: 'font-mono',
        },
        {
          label: 'RSS Total:',
          value: `${formatNumber(metrics.server.rssMB, 1)} MB`,
          valueClassName: 'font-mono',
        },
        {
          label: 'Ambiente:',
          value: metrics.server.nodeEnv,
          valueClassName: 'font-mono uppercase text-[10px] bg-gray-100 px-1 rounded',
        },
      ],
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {cards.map((card) => (
        <div
          key={card.title}
          className="bg-white neo-border neo-shadow-sm rounded-3xl p-5 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-[#787878] font-display">
              {card.title}
            </span>
            {card.icon}
          </div>
          <div className="space-y-1">
            {card.rows.map((row) => (
              <div key={row.label} className="flex justify-between text-xs font-bold">
                <span>{row.label}</span>
                <span className={row.valueClassName}>{row.value}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
