'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { api } from '../../services/api';
import { authenticateWithGoogleWeb } from '../../services/googleAuth';
import { tokenStorage } from '../../services/tokenStorage';
import { EMAIL_REGEX, GoogleLogoIcon, type ShowAuthAlert } from './authShared';
import { sanitizeErrorMessage } from '../../utils/friendlyError';

interface LoginFormCardProps {
  onShowAlert: ShowAuthAlert;
  onNavigateToRegister?: () => void;
  onNavigateToGuest?: () => void | Promise<void>;
  onLoginSuccess?: () => void;
}

/**
 * Cartão direito do login com formulário de e-mail/senha, recuperação de senha,
 * autenticação via Google e links de navegação no rodapé.
 */
export const LoginFormCard: React.FC<LoginFormCardProps> = ({
  onShowAlert,
  onNavigateToRegister,
  onNavigateToGuest,
  onLoginSuccess,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const validateLoginForm = (normalizedEmail: string): boolean => {
    if (!normalizedEmail || !password.trim()) {
      onShowAlert(
        'Campos Incompletos!',
        'Por favor, preencha seu e-mail e senha para continuar.',
        'Corrigir Dados'
      );
      return false;
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      onShowAlert(
        'E-mail Inválido!',
        'Por favor, insira um endereço de e-mail válido (ex: seu.nome@exemplo.com).',
        'Entendi!'
      );
      return false;
    }

    if (password.length < 6) {
      onShowAlert(
        'Senha Muito Curta!',
        'Sua senha precisa conter pelo menos 6 caracteres para garantir a segurança.',
        'Ajustar Senha'
      );
      return false;
    }

    return true;
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      await authenticateWithGoogleWeb();
      tokenStorage.setGuestMode(false);
      setIsLoading(false);
      if (onLoginSuccess) {
        onLoginSuccess();
      } else {
        onShowAlert(
          'Login Efetuado!',
          'Você entrou com sua conta Google no Tempera. Bom apetite!',
          'Ir para Receitas',
          'success'
        );
      }
    } catch (err: unknown) {
      setIsLoading(false);
      const errorMessage = sanitizeErrorMessage(
        err,
        'Não foi possível entrar com sua conta Google.',
        'autenticacao'
      );
      onShowAlert('Falha no Login com Google', errorMessage, 'Entendi!', 'confused');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();
    if (!validateLoginForm(normalizedEmail)) return;

    setIsLoading(true);

    try {
      await api.auth.login({
        email: normalizedEmail,
        password,
      });

      tokenStorage.setGuestMode(false);
      setIsLoading(false);
      if (onLoginSuccess) {
        onLoginSuccess();
      } else {
        onShowAlert(
          'Que bom te ver de novo!',
          'Bem-vindo de volta ao Tempera, Chef! O Nano está radiante em te receber novamente na nossa cozinha!',
          'Bora Cozinhar!',
          'success'
        );
      }
    } catch (err: unknown) {
      setIsLoading(false);
      const errorMessage = sanitizeErrorMessage(
        err,
        'E-mail ou senha incorretos. Por favor, tente novamente.',
        'autenticacao'
      );
      onShowAlert('Falha no Login', errorMessage, 'Tentar Novamente', 'confused');
    }
  };

  const handleGuestClick = async () => {
    if (!onNavigateToGuest || isLoading) return;
    setIsLoading(true);
    try {
      await onNavigateToGuest();
    } finally {
      setIsLoading(false);
    }
  };

  return (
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
              onClick={() =>
                onShowAlert(
                  'Recuperação de Senha',
                  'Enviaremos um link de redefinição para o e-mail cadastrado.',
                  'Entendi!'
                )
              }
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
          <GoogleLogoIcon />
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
            type="button"
            disabled={isLoading}
            onClick={handleGuestClick}
            className="text-xs font-bold text-[#787878] hover:text-[#0C0A09] disabled:opacity-50 underline cursor-pointer mt-1"
          >
            Continuar sem conta (Modo Visitante)
          </button>
        )}
      </div>
    </div>
  );
};

export default LoginFormCard;
