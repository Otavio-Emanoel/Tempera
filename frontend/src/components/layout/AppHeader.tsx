'use client';

import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  Utensils,
  Calendar,
  ShoppingCart,
  Refrigerator,
  Trophy,
  Crown,
  User,
  PlusCircle,
  ShieldAlert,
  Menu,
  X,
  RotateCcwClock,
  LogOut,
  LogIn,
} from 'lucide-react';
import { api } from '../../services/api';
import { tokenStorage } from '../../services/tokenStorage';
import type { UserProfile } from '../../types/api';
import { resolveAvatarUrl } from '../../utils/avatarUrl';

const emptySubscribe = () => () => {};

export const AppHeader: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [notificationCount, setNotificationCount] = useState<number>(0);
  const isLoggingOutRef = useRef(false);

  // Detecta montagem no cliente sem disparo síncrono de setState em useEffect
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    let active = true;

    const syncSessionState = () => {
      if (!active || isLoggingOutRef.current) return;
      const guest = tokenStorage.isGuest();
      const cachedUser = tokenStorage.getUser<UserProfile>();
      setIsGuest(guest);
      setUser(guest ? null : cachedUser);
      setHasSession(!guest && Boolean(cachedUser));
    };

    queueMicrotask(syncSessionState);

    if (pathname !== '/profile' && !tokenStorage.isGuest()) {
      api.auth
        .getMe()
        .then((me) => {
          if (!active || isLoggingOutRef.current || tokenStorage.isGuest()) return;
          setUser(me);
          setIsGuest(false);
          setHasSession(true);
        })
        .catch(() => {
          if (!active || isLoggingOutRef.current || tokenStorage.isGuest()) return;
          tokenStorage.removeToken();
          setUser(null);
          setIsGuest(false);
          setHasSession(false);
        });
    }

    return () => {
      active = false;
    };
  }, [pathname]);

  React.useEffect(() => {
    queueMicrotask(() => {
      try {
        const stored = localStorage.getItem('tempera_unread_notifications');
        if (stored) {
          const parsed = parseInt(stored, 10);
          if (!Number.isNaN(parsed)) setNotificationCount(parsed);
        }
      } catch {}
    });

    const handleNotificationUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<number>;
      if (typeof customEvent.detail === 'number') {
        setNotificationCount(customEvent.detail);
      }
    };
    window.addEventListener('notifications-updated', handleNotificationUpdate);
    return () => window.removeEventListener('notifications-updated', handleNotificationUpdate);
  }, []);

  const formatBadgeCount = (count: number): string | null => {
    if (count <= 0) return null;
    return count > 99 ? '99+' : `${count}`;
  };

  React.useEffect(() => {
    const handleProfileUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<UserProfile>;
      const guest = tokenStorage.isGuest();
      setIsGuest(guest);
      if (guest) {
        setUser(null);
        setHasSession(false);
        return;
      }
      if (customEvent.detail) {
        setUser(customEvent.detail);
        setHasSession(true);
      } else {
        setUser(tokenStorage.getUser<UserProfile>());
        setHasSession(tokenStorage.isAuthenticated());
      }
    };
    window.addEventListener('user-profile-updated', handleProfileUpdate);
    return () => window.removeEventListener('user-profile-updated', handleProfileUpdate);
  }, []);

  const handleLogout = async () => {
    isLoggingOutRef.current = true;
    await api.auth.logout();
    setUser(null);
    setIsGuest(false);
    setHasSession(false);
    setMobileMenuOpen(false);
    router.replace('/login');
  };

  const navLinks = [
    { href: '/feed', label: 'Início', icon: Utensils },
    { href: '/meal-planner', label: 'Planejador', icon: Calendar },
    { href: '/shopping-list', label: 'Lista', icon: ShoppingCart },
    { href: '/ai-fridge', label: 'Geladeira', icon: Refrigerator },
    ...(!isGuest && hasSession
      ? [
          { href: '/achievements', label: 'Conquistas', icon: Trophy },
          { href: '/subscription', label: 'Assinatura', icon: Crown },
        ]
      : []),
    ...(user?.role === 'ADMIN' ? [{ href: '/admin', label: 'Admin', icon: ShieldAlert }] : []),
  ];

  return (
    <header className="w-full bg-white neo-border-b sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">

        {/* LOGO & BRANDING */}
        <Link href="/feed" className="flex items-center gap-2.5 group flex-shrink-0">
          <div className="relative w-10 h-10 neo-border-sm rounded-xl overflow-hidden neo-shadow-sm bg-[#FED74C] flex items-center justify-center group-hover:rotate-6 transition-transform duration-200">
            <Image
              src="/tempera.webp"
              alt="Nano Tempera"
              width={40}
              height={40}
              className="object-cover w-full h-full"
              priority
            />
          </div>
          <div>
            <span className="font-black text-xl text-[#0C0A09] font-display tracking-tight leading-none block group-hover:text-[#F57820] transition-colors">
              Tempera
            </span>
          </div>
        </Link>

        {/* DESKTOP NAVIGATION LINKS */}
        <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
          {navLinks.map((link) => {
            const isActive = pathname === link.href || (link.href !== '/feed' && pathname?.startsWith(link.href));
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-display text-xs font-black transition-all duration-150 ${
                  isActive
                    ? 'bg-[#FED74C] text-[#0C0A09] neo-border-sm neo-shadow-sm'
                    : 'text-[#4A4A4A] hover:bg-[#FFF9F2] hover:text-[#ebaf91]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#0C0A09]' : 'text-[#787878]'}`} />
                <span>{link.label}</span>
                {link.href === '/shopping-list' && formatBadgeCount(notificationCount) && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#EF4444] text-white text-[9px] font-black leading-none shrink-0">
                    {formatBadgeCount(notificationCount)}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* ACTIONS & USER PROFILE */}
        <div className="flex items-center gap-2.5">
          {/* MEUS PRATOS (APENAS AUTENTICADOS) */}
          {isMounted && !isGuest && hasSession && (
            <Link
              href="/history"
              className={`hidden sm:flex items-center gap-1.5 text-[#0C0A09] px-3 py-1.5 rounded-xl neo-border-sm neo-shadow-sm font-display text-xs font-black transition-transform active:scale-95 ${
                pathname === '/history' ? 'bg-[#FED74C]' : 'bg-white hover:bg-[#FED74C]'
              }`}
              title="Pratos Salvos & Histórico de Preparos"
            >
              <RotateCcwClock className="w-3.5 h-3.5 text-[#F57820]" />
              <span className="hidden xl:inline">Meus Pratos</span>
            </Link>
          )}

          {/* NOVA RECEITA (CTA APENAS PARA AUTENTICADOS) */}
          {isMounted && !isGuest && hasSession && (
            <Link
              href="/recipes/create"
              className="hidden sm:flex items-center gap-1.5 bg-[#F57820] hover:bg-[#D8620D] text-white px-3.5 py-1.5 rounded-xl neo-border-sm neo-shadow-sm font-display text-xs font-black transition-transform active:scale-95"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Criar</span>
            </Link>
          )}

          {/* PROFILE BUTTON (AUTENTICADO) OU BADGE VISITANTE */}
          {isMounted && !isGuest && hasSession ? (
            <Link
              href="/profile"
              className={`flex items-center gap-2 p-1 sm:px-3 sm:py-1.5 rounded-xl neo-border-sm font-display text-xs font-black transition-all ${
                pathname === '/profile'
                  ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm'
                  : 'bg-white hover:bg-[#FFF9F2] text-[#0C0A09]'
              }`}
            >
              <div className="w-7 h-7 rounded-lg bg-[#FED74C] neo-border-sm flex items-center justify-center overflow-hidden">
                {user?.photoURL ? (
                  <Image src={resolveAvatarUrl(user.photoURL)} alt="Avatar" width={28} height={28} className="object-cover" unoptimized />
                ) : (
                  <User className="w-4 h-4 text-[#0C0A09]" />
                )}
              </div>
              <span className="hidden md:inline max-w-[100px] truncate">
                {user?.displayName || user?.email || 'Minha Conta'}
              </span>
            </Link>
          ) : isMounted && isGuest ? (
            <span className="flex items-center gap-1.5 bg-[#FFF9F2] text-[#787878] px-3 py-1.5 rounded-xl neo-border-sm font-display text-xs font-black">
              <User className="w-3.5 h-3.5" />
              <span>Visitante</span>
            </span>
          ) : null}

          {/* BOTÃO SAIR (AUTENTICADO) OU ENTRAR (VISITANTE) */}
          {isMounted && !isGuest && hasSession && (
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sair"
              title="Sair da conta"
              className="hidden sm:flex items-center gap-1.5 bg-[#FEE2E2] hover:bg-[#FCA5A5] text-[#DC2626] px-2.5 py-1.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-transform active:scale-95"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Sair</span>
            </button>
          )}

          {isMounted && isGuest && (
            <Link
              href="/login"
              className="hidden sm:flex items-center gap-1.5 bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-2.5 py-1.5 rounded-xl neo-border-sm font-display text-xs font-black transition-transform active:scale-95"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Entrar</span>
            </Link>
          )}

          {/* MOBILE HAMBURGER BUTTON */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl bg-[#FFF9F2] neo-border-sm text-[#0C0A09] cursor-pointer active:scale-95"
            aria-label="Abrir menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* MOBILE DROPDOWN MENU */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white neo-border-t px-4 pt-3 pb-6 space-y-2 animate-page-enter">
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl font-display text-xs font-black ${
                    isActive
                      ? 'bg-[#FED74C] text-[#0C0A09] neo-border-sm'
                      : 'bg-[#FFF9F2] text-[#4A4A4A]'
                  }`}
                >
                  <Icon className="w-4 h-4 text-[#0C0A09]" />
                  <span>{link.label}</span>
                  {link.href === '/shopping-list' && formatBadgeCount(notificationCount) && (
                    <span className="ml-auto px-1.5 py-0.5 rounded-full bg-[#EF4444] text-white text-[9px] font-black leading-none shrink-0">
                      {formatBadgeCount(notificationCount)}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-stretch justify-between gap-2">
            {isMounted && !isGuest && hasSession && (
              <Link
                href="/history"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 bg-[#FED74C] text-[#0C0A09] p-2.5 rounded-xl neo-border-sm font-display text-xs font-black"
              >
                <RotateCcwClock className="w-4 h-4 text-[#F57820]" />
                <span>Pratos Salvos & Histórico</span>
              </Link>
            )}
            {isMounted && !isGuest && hasSession && (
              <Link
                href="/recipes/create"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 flex items-center justify-center gap-2 bg-[#F57820] text-white p-2.5 rounded-xl neo-border-sm font-display text-xs font-black"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Criar Nova Receita</span>
              </Link>
            )}
            {isMounted && !isGuest && hasSession && (
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center justify-center gap-2 bg-[#FEE2E2] text-[#DC2626] p-2.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sair</span>
              </button>
            )}
            {isMounted && isGuest && (
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 bg-[#FED74C] text-[#0C0A09] p-2.5 rounded-xl neo-border-sm font-display text-xs font-black"
              >
                <LogIn className="w-4 h-4" />
                <span>Entrar ou Criar Conta</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default AppHeader;
