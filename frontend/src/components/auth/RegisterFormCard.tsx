'use client';

import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { api } from '../../services/api';
import { authenticateWithGoogleWeb } from '../../services/googleAuth';
import { tokenStorage } from '../../services/tokenStorage';
import { EMAIL_REGEX, GoogleLogoIcon, type ShowAuthAlert } from './authShared';

interface RegisterFormCardProps {
  acceptTerms: boolean;
  onAcceptTermsChange: (accepted: boolean) => void;
  onOpenTermsModal: () => void;
  onShowAlert: ShowAuthAlert;
  onNavigateToLogin?: () => void;
  onNavigateToGuest?: () => void | Promise<void>;
  onRegisterSuccess?: () => void;
}

/**
 * Cartão direito do cadastro com formulário completo, consentimentos LGPD,
 * autenticação via Google e links de navegação no rodapé.
 */
export const RegisterFormCard: React.FC<RegisterFormCardProps> = ({
  acceptTerms,
  onAcceptTermsChange,
  onOpenTermsModal,
  onShowAlert,
  onNavigateToLogin,
  onNavigateToGuest,
  onRegisterSuccess,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [sensitiveHealthConsent, setSensitiveHealthConsent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const buildLgpdConsent = () => ({
    termsAccepted: true,
    privacyAccepted: true,
    sensitiveHealthDataConsent: sensitiveHealthConsent,
    aiPersonalizationConsent: true,
    termsVersion: '1.0.0',
  });

  const validateRegisterForm = (normalizedName: string, normalizedEmail: string): boolean => {
    // VALIDAÇÕES COM NANO BRAVO (SEM BROWSER PREVENT DEFAULT OU ALERT NATIVO)
    if (!normalizedName || !normalizedEmail || !password.trim() || !confirmPassword.trim()) {
      onShowAlert(
        'Campos Incompletos',
        'Por favor, preencha todos os campos do formulário para concluir seu cadastro.',
        'Corrigir Dados'
      );
      return false;
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      onShowAlert(
        'E-mail Inválido',
        'Por favor, insira um endereço de e-mail válido (ex: seu.nome@exemplo.com).',
        'Entendi!'
      );
      return false;
    }

    if (password.length < 6) {
      onShowAlert(
        'Senha Muito Fraca',
        'Sua senha precisa ter no mínimo 6 caracteres para garantir a segurança da sua conta.',
        'Ajustar Senha'
      );
      return false;
    }

    if (password !== confirmPassword) {
      onShowAlert(
        'Senhas Não Coincidem',
        'A senha e a confirmação de senha estão diferentes. Verifique e digite novamente.',
        'Corrigir Senhas'
      );
      return false;
    }

    if (!acceptTerms) {
      onShowAlert(
        'Termos Obrigatórios',
        'Você precisa ler e aceitar os Termos de Uso para criar sua conta no Tempera.',
        'Ler os Termos',
        'confused',
        onOpenTermsModal
      );
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    if (!validateRegisterForm(normalizedName, normalizedEmail)) return;

    setIsLoading(true);

    try {
      await api.auth.register({
        displayName: normalizedName,
        email: normalizedEmail,
        password,
        lgpdConsent: buildLgpdConsent(),
      });

      tokenStorage.setGuestMode(false);
      setIsLoading(false);
      if (onRegisterSuccess) {
        onRegisterSuccess();
      } else {
        onShowAlert(
          'Conta Criada!',
          'Bem-vindo ao Tempera! Sua conta foi criada com sucesso.',
          'Começar Culinária',
          'success'
        );
      }
    } catch (err: unknown) {
      setIsLoading(false);
      const errorMessage =
        err instanceof Error
          ? err.message
          : 'Não foi possível criar sua conta. Por favor, tente novamente.';
      onShowAlert('Falha no Cadastro', errorMessage, 'Corrigir Dados', 'confused');
    }
  };

  const handleGoogleRegister = async () => {
    if (!acceptTerms) {
      onShowAlert(
        'Termos Obrigatórios',
        'Leia e aceite os Termos de Uso e Privacidade antes de cadastrar com sua conta Google.',
        'Ler os Termos',
        'confused',
        onOpenTermsModal
      );
      return;
    }

    setIsLoading(true);
    try {
      await authenticateWithGoogleWeb(buildLgpdConsent());

      tokenStorage.setGuestMode(false);
      setIsLoading(false);
      if (onRegisterSuccess) {
        onRegisterSuccess();
      } else {
        onShowAlert(
          'Conta Criada com Google!',
          'Bem-vindo ao Tempera! Sua conta Google foi vinculada com sucesso.',
          'Começar Culinária',
          'success'
        );
      }
    } catch (err: unknown) {
      setIsLoading(false);
      const errorMessage =
        err instanceof Error
          ? err.message
          : 'Não foi possível concluir o cadastro com o Google.';
      onShowAlert('Falha no Cadastro com Google', errorMessage, 'Entendi!', 'confused');
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-[#FFFFFF] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 md:p-10 flex flex-col justify-center">
      <div className="mb-6 text-center lg:text-left">
        <h1 className="text-3xl sm:text-4xl font-black text-[#0C0A09] font-display tracking-tight">
          Criar nova conta
        </h1>
        <p className="text-xs sm:text-sm font-semibold text-[#4A4A4A] mt-1">
          É grátis e leva menos de 1 minuto.
        </p>
      </div>

      {/* FORMULÁRIO DE CADASTRO (noValidate para usar o AlertModal customizado) */}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
        {/* INPUT NOME COMPLETO */}
        <div className="flex flex-col gap-1 text-left">
          <label htmlFor="register-name" className="text-xs sm:text-sm font-black text-[#0C0A09] font-display">
            Nome completo
          </label>
          <input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Seu nome completo"
            className="w-full bg-[#FFF9F2] neo-border neo-shadow-sm px-4 py-2.5 rounded-xl font-medium text-sm text-[#0C0A09] placeholder-[#787878] focus:outline-none focus:bg-white focus:border-[#F57820] transition-colors"
          />
        </div>

        {/* INPUT E-MAIL */}
        <div className="flex flex-col gap-1 text-left">
          <label htmlFor="register-email" className="text-xs sm:text-sm font-black text-[#0C0A09] font-display">
            E-mail
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seu.email@exemplo.com"
            className="w-full bg-[#FFF9F2] neo-border neo-shadow-sm px-4 py-2.5 rounded-xl font-medium text-sm text-[#0C0A09] placeholder-[#787878] focus:outline-none focus:bg-white focus:border-[#F57820] transition-colors"
          />
        </div>

        {/* INPUT SENHA */}
        <div className="flex flex-col gap-1 text-left">
          <label htmlFor="new-password" className="text-xs sm:text-sm font-black text-[#0C0A09] font-display">
            Senha
          </label>
          <div className="relative flex items-center">
            <input
              id="new-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[#FFF9F2] neo-border neo-shadow-sm px-4 py-2.5 rounded-xl font-medium text-sm text-[#0C0A09] placeholder-[#787878] focus:outline-none focus:bg-white focus:border-[#F57820] transition-colors pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 text-lg cursor-pointer select-none opacity-80 hover:opacity-100 active:scale-90 transition-transform"
              title={showPassword ? 'Ocultar senha' : 'Exibir senha'}
            >
              {showPassword ? <EyeOff className="w-5 h-5 text-[#0C0A09]" /> : <Eye className="w-5 h-5 text-[#0C0A09]" />}
            </button>
          </div>
        </div>

        {/* INPUT CONFIRMAR SENHA */}
        <div className="flex flex-col gap-1 text-left">
          <label htmlFor="confirm-password" className="text-xs sm:text-sm font-black text-[#0C0A09] font-display">
            Confirmar senha
          </label>
          <input
            id="confirm-password"
            name="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            aria-invalid={Boolean(confirmPassword && password !== confirmPassword)}
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repita a senha"
            className={`w-full bg-[#FFF9F2] neo-border neo-shadow-sm px-4 py-2.5 rounded-xl font-medium text-sm text-[#0C0A09] placeholder-[#787878] focus:outline-none focus:bg-white transition-colors ${
              confirmPassword && password !== confirmPassword
                ? 'border-red-500 focus:border-red-600'
                : 'focus:border-[#F57820]'
            }`}
          />
          {confirmPassword && password !== confirmPassword && (
            <span className="text-[11px] font-bold text-red-600">
              As senhas não coincidem.
            </span>
          )}
          {confirmPassword && password === confirmPassword && (
            <span className="text-[11px] font-bold text-green-600">
              ✓ As senhas coincidem.
            </span>
          )}
        </div>

        {/* ACEITAR TERMOS DE USO (ABRE MODAL AO TENTAR MARCAR A CHECKBOX) */}
        <div className="bg-[#FFF9F2] neo-border-sm rounded-xl p-3 mt-1 flex items-center gap-2.5">
          <input
            type="checkbox"
            id="acceptTerms"
            aria-label="Li e concordo com os Termos de Uso e Privacidade"
            checked={acceptTerms}
            onClick={(e) => {
              if (!acceptTerms) {
                e.preventDefault();
                onOpenTermsModal();
              }
            }}
            onChange={(e) => {
              if (acceptTerms) {
                onAcceptTermsChange(e.target.checked);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (!acceptTerms) {
                  onOpenTermsModal();
                } else {
                  onAcceptTermsChange(false);
                }
              }
            }}
            className="w-4 h-4 border-2 border-[#0C0A09] rounded accent-[#FED74C] cursor-pointer flex-shrink-0"
          />
          <label
            htmlFor="acceptTerms"
            className="text-xs font-bold text-[#0C0A09] cursor-pointer leading-snug select-none"
          >
            Li e concordo com os{' '}
            <span className="underline decoration-2 underline-offset-2 text-[#1E3A8A]">
              Termos de Uso e Privacidade
            </span>
          </label>
        </div>

        {/* CONSENTIMENTO ESPECÍFICO LGPD ART. 11 (DADOS SENSÍVEIS DE SAÚDE) */}
        <div className="flex items-start gap-2.5 px-1">
          <input
            type="checkbox"
            id="sensitiveHealthConsent"
            checked={sensitiveHealthConsent}
            onChange={(e) => setSensitiveHealthConsent(e.target.checked)}
            className="w-4 h-4 mt-0.5 border-2 border-[#0C0A09] rounded accent-[#FED74C] cursor-pointer flex-shrink-0"
          />
          <label
            htmlFor="sensitiveHealthConsent"
            className="text-[11px] font-semibold text-[#4A4A4A] cursor-pointer leading-snug select-none"
          >
            Autorizo o uso de minhas restrições alimentares, condições de saúde e aversões sensoriais para personalizar receitas (LGPD Art. 11 — opcional).
          </label>
        </div>

        {/* BOTÃO PRINCIPAL DE SUBMIT */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-[#FED74C] hover:bg-[#E5C038] disabled:opacity-60 disabled:cursor-not-allowed text-[#0C0A09] font-black text-base sm:text-lg py-3.5 px-6 rounded-2xl neo-border neo-shadow transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer flex items-center justify-center gap-2 mt-2 font-display"
        >
          {isLoading ? (
            <div className="w-5 h-5 border-3 border-[#0C0A09] border-t-transparent rounded-full animate-spin" />
          ) : (
            <span>Criar Minha Conta Grátis →</span>
          )}
        </button>

        {/* DIVISOR DA OPÇÃO SOCIAL */}
        <div className="flex items-center my-1">
          <div className="flex-1 border-b-2 border-[#0C0A09] opacity-20" />
          <span className="px-3 text-xs font-bold text-[#787878] uppercase">ou</span>
          <div className="flex-1 border-b-2 border-[#0C0A09] opacity-20" />
        </div>

        {/* BOTÃO CADASTRAR COM GOOGLE */}
        <button
          type="button"
          disabled={isLoading}
          onClick={handleGoogleRegister}
          className="w-full bg-[#FFFFFF] hover:bg-zinc-100 disabled:opacity-60 disabled:cursor-not-allowed text-[#0C0A09] font-black text-sm sm:text-base py-2.5 px-4 rounded-xl neo-border neo-shadow-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-3 font-display"
        >
          <GoogleLogoIcon />
          <span>Cadastrar com Google</span>
        </button>
      </form>

      {/* RODAPÉ DO FORMULÁRIO */}
      <div className="mt-5 pt-3 border-t-2 border-zinc-100 text-center flex flex-col gap-1">
        <p className="text-xs sm:text-sm font-semibold text-[#4A4A4A]">
          Já possui uma conta?{' '}
          <button
            onClick={onNavigateToLogin}
            className="font-black text-[#F57820] hover:underline cursor-pointer font-display"
          >
            Fazer Login
          </button>
        </p>

        {onNavigateToGuest && (
          <button
            type="button"
            disabled={isLoading}
            onClick={async () => {
              if (isLoading) return;
              setIsLoading(true);
              try {
                await onNavigateToGuest();
              } finally {
                setIsLoading(false);
              }
            }}
            className="text-xs font-bold text-[#787878] hover:text-[#0C0A09] disabled:opacity-50 underline cursor-pointer mt-1"
          >
            Continuar sem conta (Modo Visitante)
          </button>
        )}
      </div>
    </div>
  );
};

export default RegisterFormCard;
