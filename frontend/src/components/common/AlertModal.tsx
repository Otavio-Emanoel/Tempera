'use client';

import React, { useEffect } from 'react';

export interface AlertModalProps {
  isOpen: boolean;
  title?: string;
  message: string;
  buttonText?: string;
  variant?: 'angry' | 'success' | 'info' | 'confused';
  secondaryButtonText?: string;
  onSecondaryPress?: () => void;
  onConfirm?: () => void;
  onClose: () => void;
}

export const AlertModal: React.FC<AlertModalProps> = ({
  isOpen,
  title = 'Opa! Pensei que faltava algo...',
  message,
  buttonText = 'Entendi!',
  variant = 'angry',
  secondaryButtonText,
  onSecondaryPress,
  onConfirm,
  onClose,
}) => {
  // Fechar com a tecla ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 min-h-screen min-h-[100dvh] w-full z-50 flex items-center justify-center p-4 bg-[#0C0A09]/70 backdrop-blur-xs select-none animate-fade-in"
      onClick={onClose}
    >
      {/* CARD DO MODAL NEO-BRUTALIST */}
      <div
        className="relative w-full max-w-sm bg-[#FFFFFF] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 flex flex-col items-center text-center animate-spring-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* BOTÃO X FECHAR NO CANTO */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 bg-[#FFF9F2] hover:bg-[#FED74C] neo-border-sm rounded-full flex items-center justify-center font-black text-sm text-[#0C0A09] transition-colors cursor-pointer"
          aria-label="Fechar aviso"
        >
          ✕
        </button>

        {/* MASCOTE NANO REATIVO (DESIGN FIEL AO MOBILE) */}
        <div className="relative flex flex-col items-center mb-4 mt-2">
          {/* Chapéu de Cozinheiro Mini */}
          <div className="relative z-20 flex flex-col items-center -mb-2">
            <div className="w-13 h-7 bg-[#FFFFFF] neo-border-sm rounded-t-xl" />
            <div className="w-11 h-2.5 bg-[#FFFFFF] -mt-1 neo-border-sm rounded-sm z-30" />
          </div>

          {/* Cabeça Amarela do Nano */}
          <div className="relative w-22 h-18 bg-[#FED74C] rounded-[33px] neo-border neo-shadow flex flex-col items-center justify-center pt-2 animate-wiggle">
            
            {/* Sobrancelhas Adaptativas */}
            <div className="flex justify-between w-10 z-30 mb-0.5 -mt-1">
              <div
                className={`w-4 h-1.5 bg-[#0C0A09] rounded-full transition-transform ${
                  variant === 'success' ? '-rotate-12' : variant === 'info' ? 'rotate-0' : 'rotate-22'
                }`}
              />
              <div
                className={`w-4 h-1.5 bg-[#0C0A09] rounded-full transition-transform ${
                  variant === 'success' ? 'rotate-12' : variant === 'info' ? 'rotate-0' : '-rotate-22'
                }`}
              />
            </div>

            {/* Olhos Focados */}
            <div className="flex justify-between w-9 mb-1 z-20">
              <div className="w-3.5 h-3.5 bg-[#0C0A09] rounded-full flex justify-end p-0.5">
                <div className="w-1 h-1 bg-white rounded-full" />
              </div>
              <div className="w-3.5 h-3.5 bg-[#0C0A09] rounded-full flex justify-end p-0.5">
                <div className="w-1 h-1 bg-white rounded-full" />
              </div>
            </div>

            {/* Bochechas Adaptativas */}
            <div
              className={`absolute left-2.5 top-8 w-3 h-2 rounded-full ${
                variant === 'success' ? 'bg-[#F472B6]' : 'bg-[#F87171]'
              } opacity-90`}
            />
            <div
              className={`absolute right-2.5 top-8 w-3 h-2 rounded-full ${
                variant === 'success' ? 'bg-[#F472B6]' : 'bg-[#F87171]'
              } opacity-90`}
            />

            {/* Bico Sério / Alegre */}
            <div className="w-2.5 h-2.5 bg-[#F57820] border border-[#0C0A09] rotate-45 z-20" />
          </div>
        </div>

        {/* TÍTULO DO AVISO */}
        <h3 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display tracking-tight mb-2">
          {title}
        </h3>

        {/* MENSAGEM EXPLICATIVA */}
        <p className="text-xs sm:text-sm font-semibold text-[#4A4A4A] leading-relaxed mb-6">
          {message}
        </p>

        {/* BOTÃO ENTENDI / AÇÃO NEO-BRUTALISM */}
        {secondaryButtonText ? (
          <div className="flex items-center gap-3 w-full">
            <button
              onClick={onSecondaryPress || onClose}
              className="flex-1 bg-[#E5E0D8] hover:bg-[#D6D0C7] text-[#0C0A09] font-black text-sm py-3 px-4 rounded-2xl neo-border neo-shadow-sm transition-all cursor-pointer font-display"
            >
              {secondaryButtonText}
            </button>
            <button
              onClick={onConfirm || onClose}
              className={`flex-1 ${
                variant === 'confused'
                  ? 'bg-[#EF4444] text-white hover:bg-[#DC2626]'
                  : variant === 'success'
                  ? 'bg-[#34D399] hover:bg-[#22C55E] text-[#0C0A09]'
                  : 'bg-[#FED74C] hover:bg-[#E5C038] text-[#0C0A09]'
              } font-black text-sm py-3 px-4 rounded-2xl neo-border neo-shadow-sm transition-all cursor-pointer font-display`}
            >
              {buttonText}
            </button>
          </div>
        ) : (
          <button
            onClick={onClose}
            className={`w-full ${
              variant === 'success' ? 'bg-[#34D399] hover:bg-[#22C55E]' : 'bg-[#FED74C] hover:bg-[#E5C038]'
            } text-[#0C0A09] font-black text-base py-3 px-6 rounded-2xl neo-border neo-shadow transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer font-display`}
          >
            {buttonText}
          </button>
        )}
      </div>
    </div>
  );
};

export default AlertModal;
