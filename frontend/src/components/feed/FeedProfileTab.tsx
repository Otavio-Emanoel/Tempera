'use client';

import React from 'react';
import {
  Flame,
  ChefHat,
  LogOut,
  Trophy,
  Wheat,
  Milk,
} from 'lucide-react';

interface FeedProfileTabProps {
  onNavigateToAuthChoice?: () => void;
}

/**
 * Aba de perfil culinário e restrições alimentares salvas do usuário.
 */
export default function FeedProfileTab({ onNavigateToAuthChoice }: FeedProfileTabProps) {
  return (
    <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 flex flex-col gap-6">
      <div className="flex items-center gap-5 border-b-2 border-zinc-100 pb-6">
        <div className="w-16 h-16 bg-[#FED74C] neo-border rounded-full flex items-center justify-center font-black text-2xl text-[#0C0A09] font-display">
          TP
        </div>
        <div>
          <h2 className="text-2xl font-black text-[#0C0A09] font-display flex items-center gap-2">
            <span>Chef Tempera</span>
            <ChefHat className="w-6 h-6 text-[#F57820]" />
          </h2>
          <div className="inline-flex items-center gap-1.5 bg-[#DCFCE7] neo-border-sm px-3 py-0.5 rounded-md text-xs font-black text-[#16A34A] mt-1 font-display">
            <Trophy className="w-3.5 h-3.5" />
            <span>Nível 3: Mestre Culinário</span>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-black text-[#0C0A09] font-display uppercase tracking-wider mb-3">
          Restrições Alimentares Salvas
        </h3>
        <div className="flex flex-wrap gap-2">
          <span className="bg-[#FFF9F2] neo-border-sm px-3 py-1.5 rounded-xl text-xs font-bold text-[#0C0A09] flex items-center gap-1.5">
            <Milk className="w-4 h-4 text-[#0C0A09]" />
            <span>Zero Lactose</span>
          </span>
          <span className="bg-[#FFF9F2] neo-border-sm px-3 py-1.5 rounded-xl text-xs font-bold text-[#0C0A09] flex items-center gap-1.5">
            <Wheat className="w-4 h-4 text-[#0C0A09]" />
            <span>Sem Glúten</span>
          </span>
          <span className="bg-[#FFF9F2] neo-border-sm px-3 py-1.5 rounded-xl text-xs font-bold text-[#0C0A09] flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-[#F57820]" />
            <span>Anti-inflamatório</span>
          </span>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-black text-[#0C0A09] font-display uppercase tracking-wider mb-3">
          Estatísticas Culinárias
        </h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-[#FFF9F2] neo-border p-4 rounded-2xl text-center transform hover:scale-105 transition-transform">
            <span className="text-2xl font-black text-[#F57820] font-display block">14</span>
            <span className="text-xs font-bold text-[#4A4A4A]">Pratos Cozinhados</span>
          </div>
          <div className="bg-[#FFF9F2] neo-border p-4 rounded-2xl text-center transform hover:scale-105 transition-transform">
            <span className="text-2xl font-black text-[#F57820] font-display block">28h</span>
            <span className="text-xs font-bold text-[#4A4A4A]">Sem Sujeira na Tela</span>
          </div>
          <div className="bg-[#FFF9F2] neo-border p-4 rounded-2xl text-center transform hover:scale-105 transition-transform">
            <span className="text-2xl font-black text-[#F57820] font-display block">4.9</span>
            <span className="text-xs font-bold text-[#4A4A4A]">Nota Média</span>
          </div>
        </div>
      </div>

      <button
        onClick={() => {
          if (onNavigateToAuthChoice) onNavigateToAuthChoice();
        }}
        className="bg-[#FEE2E2] hover:bg-red-200 active:scale-95 text-[#DC2626] font-black text-sm py-3.5 px-6 rounded-2xl neo-border font-display cursor-pointer transition-all duration-200 text-center mt-2 flex items-center justify-center gap-2"
      >
        <LogOut className="w-4 h-4" />
        <span>Sair da Conta / Desconectar</span>
      </button>
    </div>
  );
}
