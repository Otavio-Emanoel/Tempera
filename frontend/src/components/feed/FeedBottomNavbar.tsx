'use client';

import React from 'react';
import {
  Home,
  Refrigerator,
  Hand,
  User,
  Search,
} from 'lucide-react';
import type { NavTab } from './feedConstants';

interface FeedBottomNavbarProps {
  activeTab: NavTab;
  isGuest: boolean;
  onTabChange: (tab: NavTab) => void;
}

/**
 * Barra de navegação inferior fixa neo-brutalist do FeedScreen.
 */
export default function FeedBottomNavbar({
  activeTab,
  isGuest,
  onTabChange,
}: FeedBottomNavbarProps) {
  return (
    <nav className="fixed bottom-4 left-4 right-4 max-w-lg mx-auto z-40 bg-white neo-border neo-shadow-lg rounded-3xl p-2 flex items-center justify-between">
      {[
        { id: 'home' as NavTab, label: 'Início', icon: Home },
        { id: 'search' as NavTab, label: 'Busca', icon: Search },
        { id: 'aiFridge' as NavTab, label: 'Geladeira', icon: Refrigerator },
        { id: 'handsFree' as NavTab, label: 'Hands-Free', icon: Hand },
        ...(!isGuest ? [{ id: 'profile' as NavTab, label: 'Perfil', icon: User }] : []),
      ].map((tab) => {
        const isActive = activeTab === tab.id;
        const TabIcon = tab.icon;
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex-1 flex flex-col items-center justify-center py-2 px-2 rounded-2xl font-display transition-all duration-200 cursor-pointer active:scale-90 ${isActive
              ? 'bg-[#FED74C] neo-border-sm text-[#0C0A09] font-black scale-105 neo-shadow-sm'
              : 'text-[#787878] hover:text-[#0C0A09] font-bold'
              }`}
          >
            <TabIcon className={`w-5 h-5 ${isActive ? 'text-[#0C0A09]' : 'text-[#787878]'}`} />
            <span className="text-[10px] mt-1">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
