'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Eye, EyeOff, Sparkles, Hand, Mic, ArrowRight, ArrowLeft, Lock } from 'lucide-react';
import { NanoMascot } from '../mascot/NanoMascot';
import { AlertModal } from '../common/AlertModal';
import { api } from '../../services/api';
import { authenticateWithGoogleWeb } from '../../services/googleAuth';

interface LoginScreenProps {
  onBack?: () => void;
  onNavigateToRegister?: () => void;
  onNavigateToGuest?: () => void;
  onLoginSuccess?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onBack,
  onNavigateToRegister,
  onNavigateToGuest,
  onLoginSuccess,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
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
  const [laughText, setLaughText] = useState('HAHAHAHA!!');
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
      'HAHAHAHA!!',
      'Pronto para cozinhar?',
      'O Tempera está te esperando!',
      'Vamos lá! Faça seu login!',
    ];
    const randomLaugh = laughs[Math.floor(Math.random() * laughs.length)];
    setLaughText(randomLaugh);
    setLaughState('laughing');
    setShowToast(true);

    setTimeout(() => setLaughState('recovering'), 1100);
    setTimeout(() => setLaughState('idle'), 1550);
    setTimeout(() => setShowToast(false), 2200);
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      await authenticateWithGoogleWeb();
      setIsLoading(false);
      if (onLoginSuccess) {
        onLoginSuccess();
      } else {
        showAlert(
          'Login Efetuado!',
          'Você entrou com sua conta Google no Tempera. Bom apetite!',
          'Ir para Receitas',
          'success'
        );
      }
    } catch (err: unknown) {
      setIsLoading(false);
      const errorMessage =
        err instanceof Error ? err.message : 'Não foi possível entrar com sua conta Google.';
      showAlert('Falha no Login com Google', errorMessage, 'Entendi!', 'confused');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password.trim()) {
      showAlert(
        'Campos Incompletos!',
        'Por favor, preencha seu e-mail e senha para continuar.',
        'Corrigir Dados'
      );
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      showAlert(
        'E-mail Inválido!',
        'Por favor, insira um endereço de e-mail válido (ex: seu.nome@exemplo.com).',
        'Entendi!'
      );
      return;
    }

    if (password.length < 6) {
      showAlert(
        'Senha Muito Curta!',
        'Sua senha precisa conter pelo menos 6 caracteres para garantir a segurança.',
        'Ajustar Senha'
      );
      return;
    }

    setIsLoading(true);

    try {
      await api.auth.login({
        email: normalizedEmail,
        password,
      });

      setIsLoading(false);
      if (onLoginSuccess) {
        onLoginSuccess();
      } else {
        showAlert(
          'Que bom te ver de novo!',
          'Bem-vindo de volta ao Tempera, Chef! O Nano está radiante em te receber novamente na nossa cozinha!',
          'Bora Cozinhar!',
          'success'
        );
      }
    } catch (err: unknown) {
      setIsLoading(false);
      const errorMessage = err instanceof Error ? err.message : 'E-mail ou senha incorretos. Por favor, tente novamente.';
      showAlert('Falha no Login', errorMessage, 'Tentar Novamente', 'confused');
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

      {/* HEADER SUPERIOR COM BOTÃO VOLTAR E LOGO OFICIAL DA MARCA */}
      <header className="w-full px-6 py-4 flex items-center justify-between z-20">
        <button
          onClick={onBack}
          className="group flex items-center gap-2 bg-[#FFFFFF] hover:bg-[#FED74C] active:scale-95 text-[#0C0A09] font-black text-sm sm:text-base px-4 py-2 rounded-xl neo-border neo-shadow-sm transition-all duration-200 cursor-pointer"
          aria-label="Voltar para a tela anterior"
        >
          <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-1" />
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

      {/* CONTAINER PRINCIPAL RESPONSIVO */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        
        {/* 1. PAINEL ESQUERDO: PAINEL DA MARCA E NANO */}
        <div className="hidden lg:flex flex-col items-center justify-center bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-8 lg:p-12 relative overflow-hidden text-center min-h-[520px]">
          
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
              Sua Cozinha Assistida
            </h2>
          </div>

          <p className="text-sm font-bold text-[#0C0A09] max-w-sm mb-6 leading-relaxed">
            Acesse suas receitas personalizadas, comandos de voz e navegação por gestos das mãos sem sujar a tela!
          </p>

          {/* BADGES DOS DIFERENCIAIS */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="bg-[#FFFFFF] neo-border-sm px-3 py-1 rounded-full text-xs font-black text-[#0C0A09] flex items-center gap-1.5">
              <Hand className="w-3.5 h-3.5 text-[#0284C7]" />
              <span>Gestos MediaPipe</span>
            </span>
            <span className="bg-[#FFFFFF] neo-border-sm px-3 py-1 rounded-full text-xs font-black text-[#0C0A09] flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5 text-[#0C0A09]" />
              <span>Controle por Voz</span>
            </span>
            <span className="bg-[#FFFFFF] neo-border-sm px-3 py-1 rounded-full text-xs font-black text-[#0C0A09] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#F57820]" />
              <span>IA Tempera</span>
            </span>
          </div>
        </div>

        {/* 2. PAINEL DIREITO: FORMULÁRIO DE LOGIN RESPONSIVO */}
        <div className="w-full max-w-md mx-auto bg-[#FFFFFF] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 md:p-10 flex flex-col justify-center">
          
          <div className="mb-6 text-center lg:text-left">
            <h1 className="text-3xl sm:text-4xl font-black text-[#0C0A09] font-display tracking-tight">
              Acesse sua conta
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-[#4A4A4A] mt-1">
              Bem-vindo de volta ao Tempera! Digite seus dados.
            </p>
          </div>

          {/* FORMULÁRIO DE LOGIN */}
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            
            {/* INPUT E-MAIL */}
            <div className="flex flex-col gap-1 text-left">
              <label htmlFor="email" className="text-xs sm:text-sm font-black text-[#0C0A09] font-display">
                E-mail
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                aria-label="Endereço de e-mail"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@exemplo.com"
                className="w-full bg-[#FFF9F2] neo-border neo-shadow-sm px-4 py-3 rounded-xl font-medium text-sm text-[#0C0A09] placeholder-[#787878] focus:outline-none focus:bg-white focus:border-[#F57820] transition-colors"
              />
            </div>

            {/* INPUT SENHA COM EXIBIR/OCULTAR */}
            <div className="flex flex-col gap-1 text-left">
              <div className="flex justify-between items-center">
                <label htmlFor="password" className="text-xs sm:text-sm font-black text-[#0C0A09] font-display">
                  Senha
                </label>
                <button
                  type="button"
                  onClick={() => showAlert('Recuperação de Senha', 'Enviaremos um link de redefinição para o e-mail cadastrado.', 'Entendi!')}
                  className="text-xs font-bold text-[#F57820] hover:underline cursor-pointer"
                >
                  Esqueceu a senha?
                </button>
              </div>
              
              <div className="relative flex items-center">
                <input
                  id="password"
                  name="password"
                  aria-label="Senha de acesso"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#FFF9F2] neo-border neo-shadow-sm px-4 py-3 rounded-xl font-medium text-sm text-[#0C0A09] placeholder-[#787878] focus:outline-none focus:bg-white focus:border-[#F57820] transition-colors pr-12"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 text-lg cursor-pointer select-none opacity-80 hover:opacity-100 active:scale-90 transition-transform"
                  title={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5 text-[#0C0A09]" /> : <Eye className="w-5 h-5 text-[#0C0A09]" />}
                </button>
              </div>
            </div>

            {/* LEMBRAR DE MIM */}
            <div className="flex items-center gap-2 mt-1">
              <input
                type="checkbox"
                id="rememberMe"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 border-2 border-[#0C0A09] rounded accent-[#F57820] cursor-pointer"
              />
              <label htmlFor="rememberMe" className="text-xs font-bold text-[#4A4A4A] cursor-pointer">
                Lembrar deste dispositivo
              </label>
            </div>

            {/* BOTÃO PRINCIPAL DE SUBMIT */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#F57820] hover:bg-[#D8620D] disabled:opacity-60 disabled:cursor-not-allowed active:scale-95 text-white font-black text-base sm:text-lg py-3.5 px-6 rounded-2xl neo-border neo-shadow transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 mt-2 font-display"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Entrar na Minha Conta</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>

            {/* DIVISOR DA OPÇÃO SOCIAL */}
            <div className="flex items-center my-2">
              <div className="flex-1 border-b-2 border-[#0C0A09] opacity-20" />
              <span className="px-3 text-xs font-bold text-[#787878] uppercase">ou</span>
              <div className="flex-1 border-b-2 border-[#0C0A09] opacity-20" />
            </div>

            {/* BOTÃO ENTRAR COM GOOGLE */}
            <button
              type="button"
              disabled={isLoading}
              onClick={handleGoogleLogin}
              className="w-full bg-[#FFFFFF] hover:bg-zinc-100 disabled:opacity-60 disabled:cursor-not-allowed active:scale-95 text-[#0C0A09] font-black text-sm sm:text-base py-3 px-4 rounded-xl neo-border neo-shadow-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-3 font-display"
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
              <span>Entrar com Google</span>
            </button>
          </form>

          {/* RODAPÉ DO FORMULÁRIO */}
          <div className="mt-6 pt-4 border-t-2 border-zinc-100 text-center flex flex-col gap-2">
            <p className="text-xs sm:text-sm font-semibold text-[#4A4A4A]">
              Não tem uma conta?{' '}
              <button
                onClick={onNavigateToRegister}
                className="font-black text-[#F57820] hover:underline cursor-pointer font-display"
              >
                Cadastre-se grátis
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

export default LoginScreen;
