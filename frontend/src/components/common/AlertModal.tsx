'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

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
  variant = 'info',
  secondaryButtonText,
  onSecondaryPress,
  onConfirm,
  onClose,
}) => {
  // Garante que o portal só é montado no cliente (evita erro de SSR)
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // Fechar com a tecla ESC e bloquear rolagem de fundo do body
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  const modalContent = (
    // Overlay fixo na viewport — renderizado via portal no document.body,
    // fora de qualquer ancestral com transform (ex: .neo-shadow:hover),
    // garantindo centralização correta em qualquer nível de zoom.
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        backgroundColor: 'rgba(12, 10, 9, 0.70)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        userSelect: 'none',
      }}
      className="animate-fade-in"
      onClick={onClose}
    >
      {/* CARD DO MODAL NEO-BRUTALIST */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="alert-modal-title"
        aria-describedby="alert-modal-message"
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
          {/* Estrelinhas de Sucesso / Boas-vindas */}
          {variant === 'success' && (
            <>
              <span className="absolute -top-1 -right-3 text-lg animate-bounce select-none pointer-events-none">
                ✨
              </span>
              <span className="absolute top-1 -left-3 text-sm animate-pulse select-none pointer-events-none">
                ⭐
              </span>
            </>
          )}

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
                  variant === 'success'
                    ? '-translate-y-1 rotate-0'
                    : variant === 'info'
                    ? 'rotate-0'
                    : 'rotate-22'
                }`}
              />
              <div
                className={`w-4 h-1.5 bg-[#0C0A09] rounded-full transition-transform ${
                  variant === 'success'
                    ? '-translate-y-1 rotate-0'
                    : variant === 'info'
                    ? 'rotate-0'
                    : '-rotate-22'
                }`}
              />
            </div>

            {/* Olhos (Sorridentes no Sucesso, Focados nos Demais) */}
            <div className="flex justify-between w-9 mb-1 z-20">
              {variant === 'success' ? (
                <>
                  <div className="w-3.5 h-2 border-t-[3px] border-x-[1.2px] border-b-0 border-[#0C0A09] rounded-t-full bg-transparent" />
                  <div className="w-3.5 h-2 border-t-[3px] border-x-[1.2px] border-b-0 border-[#0C0A09] rounded-t-full bg-transparent" />
                </>
              ) : (
                <>
                  <div className="w-3.5 h-3.5 bg-[#0C0A09] rounded-full flex justify-end p-0.5">
                    <div className="w-1 h-1 bg-white rounded-full" />
                  </div>
                  <div className="w-3.5 h-3.5 bg-[#0C0A09] rounded-full flex justify-end p-0.5">
                    <div className="w-1 h-1 bg-white rounded-full" />
                  </div>
                </>
              )}
            </div>

            {/* Bochechas Adaptativas */}
            <div
              className={`absolute left-2.5 top-8 w-3.5 h-2 rounded-full ${
                variant === 'success' ? 'bg-[#F472B6]' : 'bg-[#F87171]'
              } opacity-95`}
            />
            <div
              className={`absolute right-2.5 top-8 w-3.5 h-2 rounded-full ${
                variant === 'success' ? 'bg-[#F472B6]' : 'bg-[#F87171]'
              } opacity-95`}
            />

            {/* Bico (Aberto Sorridente no Sucesso, Diamante nos Demais) */}
            {variant === 'success' ? (
              <div className="w-3.5 h-2.5 bg-[#F59E0B] border-[1.5px] border-[#0C0A09] rounded-b-md flex items-end justify-center overflow-hidden z-20">
                <div className="w-2 h-1 bg-[#EF4444] rounded-t-full" />
              </div>
            ) : (
              <div className="w-2.5 h-2.5 bg-[#F57820] border border-[#0C0A09] rotate-45 z-20" />
            )}
          </div>
        </div>

        {/* TÍTULO DO AVISO */}
        <h3 id="alert-modal-title" className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display tracking-tight mb-2">
          {title}
        </h3>

        {/* MENSAGEM EXPLICATIVA */}
        <p id="alert-modal-message" className="text-xs sm:text-sm font-semibold text-[#4A4A4A] leading-relaxed mb-6">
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
            onClick={onConfirm || onClose}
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

  // Renderiza diretamente no document.body via portal,
  // escapando de qualquer contexto de transform de ancestrais.
  return createPortal(modalContent, document.body);
};

export default AlertModal;
