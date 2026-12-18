'use client';

import React, { useCallback, useState } from 'react';
import Image from 'next/image';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { AlertModal } from '../common/AlertModal';
import { api } from '../../services/api';
import { verifyAuthenticatedSession } from '../../services/authSession';
import { tokenStorage } from '../../services/tokenStorage';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Verifica se há uma sessão autenticada ativa validada pelo backend.
 */
export async function checkHasActiveSession(): Promise<boolean> {
  if (tokenStorage.isGuest()) {
    return false;
  }

  const user = await verifyAuthenticatedSession(true);
  return Boolean(user) && !tokenStorage.isGuest();
}

/**
 * Inicia o modo visitante apenas quando não há sessão autenticada ativa.
 * Retorna `false` caso o usuário já esteja logado (exige logout explícito antes).
 */
export async function enterIsolatedGuestMode(): Promise<boolean> {
  if (!tokenStorage.isGuest()) {
    const activeUser = await verifyAuthenticatedSession(true);
    if (activeUser) {
      return false;
    }
  }
  await api.auth.logout();
  tokenStorage.setGuestMode(true);
  return true;
}

export type AuthAlertVariant = 'angry' | 'success' | 'info' | 'confused';

export interface AuthAlertConfig {
  isOpen: boolean;
  title: string;
  message: string;
  buttonText?: string;
  variant?: AuthAlertVariant;
  onConfirm?: () => void;
}

export type ShowAuthAlert = (
  title: string,
  message: string,
  buttonText?: string,
  variant?: AuthAlertVariant,
  onConfirm?: () => void
) => void;

/**
 * Gerencia o estado e os callbacks do modal de alerta nas telas de autenticação.
 */
export function useAuthAlert() {
  const [alertConfig, setAlertConfig] = useState<AuthAlertConfig>({
    isOpen: false,
    title: '',
    message: '',
    variant: 'confused',
  });

  const showAlert: ShowAuthAlert = useCallback(
    (
      title,
      message,
      buttonText = 'Entendi!',
      variant = 'confused',
      onConfirm
    ) => {
      setAlertConfig({
        isOpen: true,
        title,
        message,
        buttonText,
        variant,
        onConfirm,
      });
    },
    []
  );

  const closeAlert = useCallback(() => {
    const callback = alertConfig.onConfirm;
    setAlertConfig((prev) => ({ ...prev, isOpen: false }));
    if (callback) callback();
  }, [alertConfig.onConfirm]);

  return { alertConfig, showAlert, closeAlert };
}

/**
 * Ícone oficial colorido do Google usado nos botões de autenticação social.
 */
export function GoogleLogoIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

interface PasswordVisibilityButtonProps {
  visible: boolean;
  onToggle: () => void;
  showLabel?: string;
  hideLabel?: string;
}

/**
 * Botão estável para alternar a visibilidade da senha sem perder o foco do input.
 */
export function PasswordVisibilityButton({
  visible,
  onToggle,
  showLabel = 'Exibir senha',
  hideLabel = 'Ocultar senha',
}: PasswordVisibilityButtonProps) {
  const label = visible ? hideLabel : showLabel;

  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onToggle}
      aria-label={label}
      aria-pressed={visible}
      title={label}
      className="absolute inset-y-1 right-1.5 z-10 flex w-9 items-center justify-center rounded-lg text-[#0C0A09] opacity-80 hover:bg-[#0C0A09]/5 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F57820] cursor-pointer select-none transition-colors"
    >
      {visible ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
    </button>
  );
}

interface AuthScreenShellProps {
  variant: 'login' | 'register';
  onBack?: () => void;
  alertConfig: AuthAlertConfig;
  onCloseAlert: () => void;
  extraModal?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Estrutura compartilhada das telas de login e cadastro com cabeçalho,
 * container responsivo em duas colunas, modais e rodapé institucional.
 */
export function AuthScreenShell({
  variant,
  onBack,
  alertConfig,
  onCloseAlert,
  extraModal,
  children,
}: AuthScreenShellProps) {
  const isLogin = variant === 'login';

  return (
    <div className="min-h-screen min-h-[100dvh] w-full bg-[#FFF9F2] text-[#0C0A09] flex flex-col justify-between overflow-x-hidden select-none animate-page-enter">
      {/* MODAL DE AVISO COM NANO FELIZ OU CONFUSO */}
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        buttonText={alertConfig.buttonText}
        variant={alertConfig.variant}
        onClose={onCloseAlert}
      />

      {extraModal}

      {/* HEADER SUPERIOR COM BOTÃO VOLTAR E LOGO OFICIAL DA MARCA */}
      <header className="w-full px-6 py-4 flex items-center justify-between z-20">
        <button
          onClick={onBack}
          className={`group flex items-center gap-2 bg-[#FFFFFF] hover:bg-[#FED74C] ${
            isLogin ? 'active:scale-95 ' : ''
          }text-[#0C0A09] font-black text-sm sm:text-base px-4 py-2 rounded-xl neo-border neo-shadow-sm transition-all duration-200 cursor-pointer`}
          aria-label="Voltar para a tela anterior"
        >
          {isLogin ? (
            <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-1" />
          ) : (
            <span className="text-lg transition-transform duration-200 group-hover:-translate-x-1">←</span>
          )}
          <span className="font-display">Voltar</span>
        </button>

        {/* LOGO OFICIAL DO TEMPERA */}
        <div className="flex items-center gap-2.5">
          <Image
            src="/tempera.webp"
            alt="Logo Tempera"
            width={36}
            height={36}
            className="w-9 h-9 neo-border-sm rounded-xl object-cover neo-shadow-sm flex-shrink-0"
            priority
          />
          <span className="font-black text-xl text-[#0C0A09] font-display tracking-wide">
            Tempera
          </span>
        </div>
      </header>

      {/* CONTAINER PRINCIPAL RESPONSIVO: SPLIT-SCREEN EM DESKTOP (lg:grid-cols-2) */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-6 my-auto grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {children}
      </main>

      {/* RODAPÉ DA TELA */}
      <footer className="z-10 text-center py-4">
        <p className="text-xs font-semibold text-[#787878]">
          Tempera — Culinária Acessível
        </p>
      </footer>
    </div>
  );
}
