'use client';

import React, { useState } from 'react';
import { TermsModal } from './TermsModal';
import { AuthBrandSidePanel } from './AuthBrandSidePanel';
import { RegisterFormCard } from './RegisterFormCard';
import { AuthScreenShell, enterIsolatedGuestMode, useAuthAlert } from './authShared';

interface RegisterScreenProps {
  onBack?: () => void;
  onNavigateToLogin?: () => void;
  onNavigateToGuest?: () => void;
  onRegisterSuccess?: () => void;
}

/**
 * Tela de cadastro do Tempera composta pelo painel lateral do mascote Nano,
 * formulário de registro, modal de termos de uso e modal de alertas.
 */
export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  onBack,
  onNavigateToLogin,
  onNavigateToGuest,
  onRegisterSuccess,
}) => {
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [sensitiveHealthConsent, setSensitiveHealthConsent] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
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
      variant="register"
      onBack={onBack}
      alertConfig={alertConfig}
      onCloseAlert={closeAlert}
      extraModal={
        /* MODAL DE TERMOS DE USO COM O NANO ADVOGADO */
        <TermsModal
          isOpen={isTermsModalOpen}
          onClose={() => setIsTermsModalOpen(false)}
          sensitiveHealthConsent={sensitiveHealthConsent}
          onChangeSensitiveHealthConsent={setSensitiveHealthConsent}
          onAccept={(acceptedSensitiveConsent) => {
            setAcceptTerms(true);
            if (typeof acceptedSensitiveConsent === 'boolean') {
              setSensitiveHealthConsent(acceptedSensitiveConsent);
            }
          }}
        />
      }
    >
      {/* 1. PAINEL ESQUERDO (EXIBIDO EM DESKTOP / TELAS GRANDES): PAINEL DA MARCA E NANO */}
      <AuthBrandSidePanel variant="register" />

      {/* 2. PAINEL DIREITO (FORMULÁRIO DE CADASTRO RESPONSIVO) */}
      <RegisterFormCard
        acceptTerms={acceptTerms}
        sensitiveHealthConsent={sensitiveHealthConsent}
        onAcceptTermsChange={setAcceptTerms}
        onOpenTermsModal={() => setIsTermsModalOpen(true)}
        onShowAlert={showAlert}
        onNavigateToLogin={onNavigateToLogin}
        onNavigateToGuest={onNavigateToGuest ? handleGuestAccess : undefined}
        onRegisterSuccess={onRegisterSuccess}
      />
    </AuthScreenShell>
  );
};

export default RegisterScreen;
