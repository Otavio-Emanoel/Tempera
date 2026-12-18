'use client';

import React from 'react';
import { AuthBrandSidePanel } from './AuthBrandSidePanel';
import { LoginFormCard } from './LoginFormCard';
import { AuthScreenShell, enterIsolatedGuestMode, useAuthAlert } from './authShared';

interface LoginScreenProps {
  onBack?: () => void;
  onNavigateToRegister?: () => void;
  onNavigateToGuest?: () => void;
  onLoginSuccess?: () => void;
}

/**
 * Tela de login do Tempera composta pelo painel lateral do mascote Nano,
 * formulário de autenticação e modal de alertas.
 */
export const LoginScreen: React.FC<LoginScreenProps> = ({
  onBack,
  onNavigateToRegister,
  onNavigateToGuest,
  onLoginSuccess,
}) => {
  const { alertConfig, showAlert, closeAlert } = useAuthAlert();

  const handleGuestAccess = async () => {
    const allowed = await enterIsolatedGuestMode();
    if (!allowed) {
      window.location.replace('/feed');
      return;
    }
    onNavigateToGuest?.();
  };

  return (
    <AuthScreenShell
      variant="login"
      onBack={onBack}
      alertConfig={alertConfig}
      onCloseAlert={closeAlert}
    >
      {/* 1. PAINEL ESQUERDO: PAINEL DA MARCA E NANO */}
      <AuthBrandSidePanel variant="login" />

      {/* 2. PAINEL DIREITO: FORMULÁRIO DE LOGIN RESPONSIVO */}
      <LoginFormCard
        onShowAlert={showAlert}
        onNavigateToRegister={onNavigateToRegister}
        onNavigateToGuest={onNavigateToGuest ? handleGuestAccess : undefined}
        onLoginSuccess={onLoginSuccess}
      />
    </AuthScreenShell>
  );
};

export default LoginScreen;
