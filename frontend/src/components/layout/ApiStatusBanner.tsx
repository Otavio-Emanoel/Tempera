'use client';

import React, { useState, useEffect } from 'react';
import { AlertTriangle, RefreshCw, X } from 'lucide-react';
import { api } from '../../services/api';

export const ApiStatusBanner: React.FC = () => {
  const [isOffline, setIsOffline] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  const checkStatus = async () => {
    setIsChecking(true);
    try {
      await api.health.check();
      setIsOffline(false);
    } catch {
      setIsOffline(true);
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    api.health.check()
      .then(() => {
        if (mounted) setIsOffline(false);
      })
      .catch(() => {
        if (mounted) setIsOffline(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (!isOffline || isDismissed) {
    return null;
  }

  return (
    <div className="bg-[#FED74C] neo-border-b px-4 py-2.5 text-[#0C0A09] text-xs font-bold flex items-center justify-between gap-3 shadow-xs">
      <div className="flex items-center gap-2 max-w-4xl">
        <AlertTriangle className="w-4 h-4 text-[#F57820] flex-shrink-0" />
        <span>
          <strong>Backend Fastify Desconectado:</strong> As telas estão ativas em modo de demonstração. Para conectar a API real, execute{' '}
          <code className="bg-white px-1.5 py-0.5 rounded neo-border-sm font-mono text-[11px]">docker compose up</code> ou{' '}
          <code className="bg-white px-1.5 py-0.5 rounded neo-border-sm font-mono text-[11px]">npm run dev</code> na pasta <code className="bg-white px-1 py-0.5 rounded neo-border-sm font-mono text-[11px]">backend/</code>.
        </span>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={checkStatus}
          disabled={isChecking}
          className="flex items-center gap-1 bg-white hover:bg-[#FFF9F2] px-2.5 py-1 rounded-lg neo-border-sm text-[11px] font-black cursor-pointer active:scale-95 transition-transform"
        >
          <RefreshCw className={`w-3 h-3 ${isChecking ? 'animate-spin' : ''}`} />
          <span>Reconectar</span>
        </button>
        <button
          onClick={() => setIsDismissed(true)}
          className="p-1 hover:bg-black/10 rounded-lg cursor-pointer"
          title="Fechar aviso"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export default ApiStatusBanner;
