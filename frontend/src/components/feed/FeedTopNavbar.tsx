'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Home,
  Refrigerator,
  Hand,
  User,
  Search,
  Lock,
  LogOut,
} from 'lucide-react';
import { api } from '../../services/api';
import type { NavTab } from './feedConstants';

interface FeedTopNavbarProps {
  activeTab: NavTab;
  isGuest: boolean;
  onTabChange: (tab: NavTab) => void;
  onNavigateToRegister?: () => void;
  onLogout?: () => void;
}

const TOP_NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: typeof Home;
  iconClassName: string;
  hideForGuest?: boolean;
}> = [
  { id: 'home', label: 'Início', icon: Home, iconClassName: 'w-4 h-4' },
  { id: 'search', label: 'Pesquisar', icon: Search, iconClassName: 'w-4 h-4 text-[#F57820]' },
  { id: 'aiFridge', label: 'Geladeira', icon: Refrigerator, iconClassName: 'w-4 h-4 text-[#F57820]' },
  { id: 'handsFree', label: 'Hands-Free', icon: Hand, iconClassName: 'w-4 h-4' },
  { id: 'profile', label: 'Perfil', icon: User, iconClassName: 'w-4 h-4', hideForGuest: true },
];

/**
 * Barra de navegação superior responsiva do FeedScreen.
 */
export default function FeedTopNavbar({
  activeTab,
  isGuest,
  onTabChange,
  onNavigateToRegister,
  onLogout,
}: FeedTopNavbarProps) {
  const router = useRouter();

  const handleLogout = async () => {
    await api.auth.logout();
    if (onLogout) {
      onLogout();
    } else {
      router.replace('/login');
    }
  };

  return (
    <header className="w-full bg-[#FFFFFF] neo-border-b px-4 sm:px-8 py-3.5 sticky top-0 z-30 flex items-center justify-between shadow-xs">
      {/* LOGO TEMPERA */}
      <div className="flex items-center gap-3 group cursor-pointer">
        <Image
          src="/tempera.webp"
          alt="Logo Tempera"
          width={40}
          height={40}
          className="w-10 h-10 neo-border-sm rounded-xl object-cover neo-shadow-sm flex-shrink-0 group-hover:rotate-6 group-hover:scale-105 transition-all duration-300"
          priority
        />
      </div>

      {/* NAVEGAÇÃO DE TABS DESKTOP */}
      <div className="hidden md:flex items-center gap-2 bg-[#FFF9F2] p-1.5 rounded-2xl neo-border-sm">
        {TOP_NAV_ITEMS.filter((item) => !(item.hideForGuest && isGuest)).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`px-4 py-2 rounded-xl font-black text-xs font-display transition-all duration-200 cursor-pointer flex items-center gap-2 ${activeTab === item.id
                ? 'bg-[#FED74C] text-[#0C0A09] neo-border-sm neo-shadow-sm scale-105'
                : 'text-[#787878] hover:text-[#0C0A09] hover:bg-white/60'
                }`}
            >
              <Icon className={item.iconClassName} />
              <span>{item.label}</span>
            </button>
          );
        })}
        <Link
          href="/goal"
          className="px-3 py-2 text-xs font-black text-[#F57820] hover:underline font-display transition-transform hover:scale-105"
        >
          Sobre
        </Link>
      </div>

      {/* PERFIL / BOTÃO CONTA */}
      <div className="flex items-center gap-3">
        {isGuest ? (
          <button
            onClick={onNavigateToRegister}
            className="bg-[#FED74C] hover:bg-[#E5C038] active:scale-95 text-[#0C0A09] font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl neo-border neo-shadow-sm transition-all duration-200 cursor-pointer font-display flex items-center gap-2"
          >
            <Lock className="w-4 h-4" />
            <span>Criar Conta</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => onTabChange('profile')}
              className="w-10 h-10 bg-[#FED74C] neo-border neo-shadow-sm rounded-full flex items-center justify-center font-black text-sm text-[#0C0A09] hover:scale-110 active:scale-95 transition-all duration-200 cursor-pointer"
            >
              TP
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sair"
              className="bg-[#FEE2E2] hover:bg-[#FCA5A5] active:scale-95 text-[#DC2626] font-black text-xs px-3 py-2 rounded-xl neo-border-sm transition-all duration-200 cursor-pointer font-display flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
