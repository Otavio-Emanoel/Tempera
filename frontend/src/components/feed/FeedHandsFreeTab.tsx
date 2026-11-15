'use client';

import React from 'react';
import { Hand, Camera, Mic } from 'lucide-react';

/**
 * Aba explicativa dos comandos por gestos e voz do modo Hands-Free.
 */
export default function FeedHandsFreeTab() {
  return (
    <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-[#E0F2FE] neo-border rounded-2xl flex items-center justify-center text-2xl">
          <Hand className="w-6 h-6 text-[#0284C7]" />
        </div>
        <div>
          <h2 className="text-2xl font-black text-[#0C0A09] font-display">
            Painel de Controle Hands-Free (Gestos & Voz)
          </h2>
          <p className="text-xs font-semibold text-[#4A4A4A]">
            Visão por gestos de mãos + Reconhecimento por comando de voz
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#E0F2FE] neo-border p-6 rounded-2xl transform hover:-translate-y-1 transition-transform">
          <div className="flex items-center gap-2 mb-3">
            <Camera className="w-5 h-5 text-[#0284C7]" />
            <h3 className="text-lg font-black text-[#0C0A09] font-display">
              Gestos com as Mãos
            </h3>
          </div>
          <ul className="space-y-2 text-xs font-semibold text-[#0C0A09]">
            <li>• **Acenar para a Direita**: Avança para a próxima etapa da receita</li>
            <li>• **Acenar para a Esquerda**: Retorna à etapa anterior</li>
            <li>• **Palma Aberta Fixa**: Pausa o cronômetro de cozimento</li>
          </ul>
        </div>

        <div className="bg-[#FED74C] neo-border p-6 rounded-2xl transform hover:-translate-y-1 transition-transform">
          <div className="flex items-center gap-2 mb-3">
            <Mic className="w-5 h-5 text-[#0C0A09]" />
            <h3 className="text-lg font-black text-[#0C0A09] font-display">
              Comandos por Voz
            </h3>
          </div>
          <ul className="space-y-2 text-xs font-semibold text-[#0C0A09]">
            <li>• **&quot;Próximo passo&quot;**: Lê a próxima instrução em áudio</li>
            <li>• **&quot;Repetir ingredientes&quot;**: Relê os itens necessários</li>
            <li>• **&quot;Temporizador de 10 minutos&quot;**: Ativa o timer oral</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
