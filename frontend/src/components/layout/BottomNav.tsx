'use client';

import React, { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Utensils, Calendar, ShoppingCart, Refrigerator, User, LogIn } from 'lucide-react';
import { tokenStorage } from '../../services/tokenStorage';

const emptySubscribe = () => () => {};

export const BottomNav: React.FC = () => {
  const pathname = usePathname();
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const isGuest = isMounted && tokenStorage.isGuest();

  // Não exibir no modo de cozinha em tela cheia nem na splash/landing inicial ou telas de autenticação
  if (
    pathname?.includes('/cook') ||
    pathname === '/' ||
    pathname === '/goal' ||
    pathname === '/login' ||
    pathname === '/register'
  ) {
    return null;
  }

  const tabs = [
    { href: '/feed', label: 'Início', icon: Utensils },
    { href: '/meal-planner', label: 'Cardápio', icon: Calendar },
    { href: '/ai-fridge', label: 'Geladeira', icon: Refrigerator },
    { href: '/shopping-list', label: 'Lista', icon: ShoppingCart },
    isGuest
      ? { href: '/login', label: 'Entrar', icon: LogIn }
      : { href: '/profile', label: 'Perfil', icon: User },
  ];

  return (
    <nav aria-label="Navegação inferior principal" className="lg:hidden fixed bottom-3 left-3 right-3 max-w-lg mx-auto z-40 bg-white neo-border neo-shadow-lg rounded-3xl p-1.5 flex items-center justify-between">
      {tabs.map((tab) => {
        const isActive = pathname === tab.href || (tab.href !== '/feed' && pathname?.startsWith(tab.href));
        const Icon = tab.icon;

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-label={tab.label}
            aria-current={isActive ? 'page' : undefined}
            className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl font-display transition-all duration-150 active:scale-90 ${
              isActive
                ? 'bg-[#FED74C] neo-border-sm text-[#0C0A09] font-black scale-105 neo-shadow-sm'
                : 'text-[#787878] hover:text-[#0C0A09] font-bold'
            }`}
          >
            <Icon className={`w-4 h-4 ${isActive ? 'text-[#0C0A09]' : 'text-[#787878]'}`} />
            <span className="text-[9px] mt-0.5 tracking-tight">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
};

export default BottomNav;
