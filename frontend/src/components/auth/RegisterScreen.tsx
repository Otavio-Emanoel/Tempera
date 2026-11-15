'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Eye, EyeOff } from 'lucide-react';
import { NanoMascot } from '../mascot/NanoMascot';
import { AlertModal } from '../common/AlertModal';
import { TermsModal } from './TermsModal';
import { api } from '../../services/api';
import { authenticateWithGoogleWeb } from '../../services/googleAuth';

interface RegisterScreenProps {
  onBack?: () => void;
  onNavigateToLogin?: () => void;
  onNavigateToGuest?: () => void;
  onRegisterSuccess?: () => void;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  onBack,
  onNavigateToLogin,
  onNavigateToGuest,
  onRegisterSuccess,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [sensitiveHealthConsent, setSensitiveHealthConsent] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // ESTADO DO MODAL DE ALERTA (NANO FELIZ OU CONFUSO)
  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    buttonText?: string;
    variant?: 'angry' | 'success' | 'info' | 'confused';
    onConfirm?: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    variant: 'confused',
  });

  // Estados do Mascote Nano no painel lateral
  const [laughState, setLaughState] = useState<'idle' | 'laughing' | 'recovering'>('idle');
  const [isNanoHovered, setIsNanoHovered] = useState(false);
  const [laughText, setLaughText] = useState('Bem-vindo ao Tempera!');
  const [showToast, setShowToast] = useState(false);

  const showAlert = (
    title: string,
    message: string,
    buttonText: string = 'Entendi!',
    variant: 'angry' | 'success' | 'info' | 'confused' = 'confused',
    onConfirm?: () => void
  ) => {
    setAlertConfig({
      isOpen: true,
      title,
      message,
      buttonText,
      variant,
      onConfirm,
    });
  };

  const closeAlert = () => {
    const callback = alertConfig.onConfirm;
    setAlertConfig((prev) => ({ ...prev, isOpen: false }));
    if (callback) callback();
  };

  const handleNanoClick = () => {
    if (laughState !== 'idle') return;

    const laughs = [
      'Bem-vindo ao Tempera!',
      'Vamos criar sua conta!',
      'Receitas incríveis por IA!',
      'Vamos cozinhar juntos!',
    ];
    const randomLaugh = laughs[Math.floor(Math.random() * laughs.length)];
    setLaughText(randomLaugh);
    setLaughState('laughing');
    setShowToast(true);

    setTimeout(() => setLaughState('recovering'), 1100);
    setTimeout(() => setLaughState('idle'), 1550);
    setTimeout(() => setShowToast(false), 2200);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    // VALIDAÇÕES COM NANO BRAVO (SEM BROWSER PREVENT DEFAULT OU ALERT NATIVO)
    if (!normalizedName || !normalizedEmail || !password.trim() || !confirmPassword.trim()) {
      showAlert(
        'Campos Incompletos',
        'Por favor, preencha todos os campos do formulário para concluir seu cadastro.',
        'Corrigir Dados'
      );
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      showAlert(
        'E-mail Inválido',
        'Por favor, insira um endereço de e-mail válido (ex: seu.nome@exemplo.com).',
        'Entendi!'
      );
      return;
    }

    if (password.length < 6) {
      showAlert(
        'Senha Muito Fraca',
        'Sua senha precisa ter no mínimo 6 caracteres para garantir a segurança da sua conta.',
        'Ajustar Senha'
      );
      return;
    }

    if (password !== confirmPassword) {
      showAlert(
        'Senhas Não Coincidem',
        'A senha e a confirmação de senha estão diferentes. Verifique e digite novamente.',
        'Corrigir Senhas'
      );
      return;
    }

    if (!acceptTerms) {
      showAlert(
        'Termos Obrigatórios',
        'Você precisa ler e aceitar os Termos de Uso para criar sua conta no Tempera.',
        'Ler os Termos',
        'confused',
        () => setIsTermsModalOpen(true)
      );
      return;
    }

    setIsLoading(true);

    try {
      await api.auth.register({
        displayName: normalizedName,
        email: normalizedEmail,
        password,
        lgpdConsent: {
          termsAccepted: true,
          privacyAccepted: true,
          sensitiveHealthDataConsent: sensitiveHealthConsent,
          aiPersonalizationConsent: true,
          termsVersion: '1.0.0',
        },
      });

      setIsLoading(false);
      if (onRegisterSuccess) {
        onRegisterSuccess();
      } else {
        showAlert(
          'Conta Criada!',
          'Bem-vindo ao Tempera! Sua conta foi criada com sucesso.',
          'Começar Culinária',
          'success'
        );
      }
    } catch (err: unknown) {
      setIsLoading(false);
      const errorMessage = err instanceof Error ? err.message : 'Não foi possível criar sua conta. Por favor, tente novamente.';
      showAlert('Falha no Cadastro', errorMessage, 'Corrigir Dados', 'confused');
    }
  };

  const handleGoogleRegister = async () => {
    if (!acceptTerms) {
      showAlert(
        'Termos Obrigatórios',
        'Leia e aceite os Termos de Uso e Privacidade antes de cadastrar com sua conta Google.',
        'Ler os Termos',
        'confused',
        () => setIsTermsModalOpen(true)
      );
      return;
    }

    setIsLoading(true);
    try {
      await authenticateWithGoogleWeb({
        termsAccepted: true,
        privacyAccepted: true,
        sensitiveHealthDataConsent: sensitiveHealthConsent,
        aiPersonalizationConsent: true,
        termsVersion: '1.0.0',
      });

      setIsLoading(false);
      if (onRegisterSuccess) {
        onRegisterSuccess();
      } else {
        showAlert(
          'Conta Criada com Google!',
          'Bem-vindo ao Tempera! Sua conta Google foi vinculada com sucesso.',
          'Começar Culinária',
          'success'
        );
      }
    } catch (err: unknown) {
      setIsLoading(false);
      const errorMessage =
        err instanceof Error ? err.message : 'Não foi possível concluir o cadastro com o Google.';
      showAlert('Falha no Cadastro com Google', errorMessage, 'Entendi!', 'confused');
    }
  };

  return (
    <div className="min-h-screen min-h-[100dvh] w-full bg-[#FFF9F2] text-[#0C0A09] flex flex-col justify-between select-none animate-page-enter">
      
      {/* MODAL DE AVISO COM NANO FELIZ OU CONFUSO */}
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        buttonText={alertConfig.buttonText}
        variant={alertConfig.variant}
        onClose={closeAlert}
      />

      {/* MODAL DE TERMOS DE USO COM O NANO ADVOGADO */}
      <TermsModal
        isOpen={isTermsModalOpen}
        onClose={() => setIsTermsModalOpen(false)}
        onAccept={() => setAcceptTerms(true)}
      />

      {/* HEADER SUPERIOR COM BOTÃO VOLTAR E LOGO OFICIAL DA MARCA */}
      <header className="w-full px-6 py-4 flex items-center justify-between z-20">
        <button
          onClick={onBack}
          className="group flex items-center gap-2 bg-[#FFFFFF] hover:bg-[#FED74C] text-[#0C0A09] font-black text-sm sm:text-base px-4 py-2 rounded-xl neo-border neo-shadow-sm transition-all duration-200 cursor-pointer"
          aria-label="Voltar para a tela anterior"
        >
          <span className="text-lg transition-transform duration-200 group-hover:-translate-x-1">←</span>
          <span className="font-display">Voltar</span>
        </button>

        {/* LOGO OFICIAL DO TEMPERA (IMAGEM WEBP OTIMIZADA) */}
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
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        
        {/* 1. PAINEL ESQUERDO (EXIBIDO EM DESKTOP / TELAS GRANDES): PAINEL DA MARCA E NANO */}
        <div className="hidden lg:flex flex-col items-center justify-center bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-8 lg:p-12 relative overflow-hidden text-center min-h-[560px]">
          
          {/* TOAST FLUTUANTE DE RISADA */}
          <div className="h-10 flex items-center justify-center mb-2">
            {showToast && (
              <div className="animate-spring-pop bg-[#0C0A09] text-[#FED74C] font-black text-xs sm:text-sm px-5 py-2 rounded-full neo-border neo-shadow-sm flex items-center gap-2">
                <span>{laughText}</span>
              </div>
            )}
          </div>

          {/* MASCOTE NANO INTERATIVO */}
          <button
            onClick={handleNanoClick}
            onMouseEnter={() => setIsNanoHovered(true)}
            onMouseLeave={() => setIsNanoHovered(false)}
            className="group relative cursor-pointer focus:outline-none transition-transform duration-300 hover:scale-105 active:scale-95 mb-6"
            title="Clique no Nano!"
          >
            <NanoMascot
              eyesOpen={laughState === 'idle'}
              showSweat={false}
              hatTilted={false}
              isLaughing={laughState === 'laughing'}
              isRecovering={laughState === 'recovering'}
              isHovered={isNanoHovered}
              isFloating={laughState === 'idle'}
              scale={1}
            />
          </button>

          {/* BADGE E FRASE SOBRE O SITE */}
          <div className="bg-[#F57820] neo-border neo-shadow px-6 py-2 rounded-2xl mb-4 transform hover:rotate-1 transition-transform">
            <h2 className="text-2xl font-black text-white tracking-wider font-display">
              Junte-se ao Tempera
            </h2>
          </div>

          <p className="text-sm font-bold text-[#0C0A09] max-w-sm mb-6 leading-relaxed">
            Crie sua conta e configure seu perfil nutricional, restrições alimentares e nível de habilidade culinária!
          </p>

          {/* BADGES DOS DIFERENCIAIS */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="bg-[#FFFFFF] neo-border-sm px-3 py-1 rounded-full text-xs font-black text-[#0C0A09]">
              Restrições Alimentares
            </span>
            <span className="bg-[#FFFFFF] neo-border-sm px-3 py-1 rounded-full text-xs font-black text-[#0C0A09]">
              Nível Culinário
            </span>
            <span className="bg-[#FFFFFF] neo-border-sm px-3 py-1 rounded-full text-xs font-black text-[#0C0A09]">
              Receitas sob Medida
            </span>
          </div>
        </div>

        {/* 2. PAINEL DIREITO (FORMULÁRIO DE CADASTRO RESPONSIVO) */}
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
                    setIsTermsModalOpen(true);
                  }
                }}
                onChange={(e) => {
                  if (acceptTerms) {
                    setAcceptTerms(e.target.checked);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (!acceptTerms) {
                      setIsTermsModalOpen(true);
                    } else {
                      setAcceptTerms(false);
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
                onClick={onNavigateToGuest}
                className="text-xs font-bold text-[#787878] hover:text-[#0C0A09] underline cursor-pointer mt-1"
              >
                Continuar sem conta (Modo Visitante)
              </button>
            )}
          </div>

        </div>
      </main>

      {/* RODAPÉ DA TELA */}
      <footer className="z-10 text-center py-4">
        <p className="text-xs font-semibold text-[#787878]">
          TCC • Culinária Acessível com Inteligência Artificial
        </p>
      </footer>
    </div>
  );
};

export default RegisterScreen;
