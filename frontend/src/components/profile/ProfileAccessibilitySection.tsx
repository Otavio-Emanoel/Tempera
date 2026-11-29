'use client';

import React from 'react';
import { Eye, Hand, Mic, Camera, X } from 'lucide-react';
import { ModalPortal } from '../common/ModalPortal';
import { resolveAvatarUrl } from '../../utils/avatarUrl';

type AccessibilityToggleKey = 'voiceControl' | 'gestureControl' | 'highContrast' | 'largeFont';

interface ProfileAccessibilitySectionProps {
  voiceControl: boolean;
  gestureControl: boolean;
  highContrast: boolean;
  largeFont: boolean;
  onToggleSetting: (key: AccessibilityToggleKey, checked: boolean) => void;
}

/**
 * Seção 4 do perfil: preferências de acessibilidade visual, motora e modo cozinha.
 */
export default function ProfileAccessibilitySection({
  voiceControl,
  gestureControl,
  highContrast,
  largeFont,
  onToggleSetting,
}: ProfileAccessibilitySectionProps) {
  const toggles: Array<{
    key: AccessibilityToggleKey;
    label: string;
    checked: boolean;
    icon: React.ReactNode;
  }> = [
    {
      key: 'voiceControl',
      label: 'Comandos de Voz & Síntese de Fala',
      checked: voiceControl,
      icon: <Mic className="w-4 h-4 text-[#F57820]" />,
    },
    {
      key: 'gestureControl',
      label: 'Navegação por Teclado e Gestos',
      checked: gestureControl,
      icon: <Hand className="w-4 h-4 text-[#F57820]" />,
    },
    {
      key: 'highContrast',
      label: 'Modo de Alto Contraste',
      checked: highContrast,
      icon: null,
    },
    {
      key: 'largeFont',
      label: 'Tipografia com Letras Grandes',
      checked: largeFont,
      icon: null,
    },
  ];

  return (
    /* 4. ACESSIBILIDADE VISUAL & MOTORA */
    <div
      id="acessibilidade"
      className="scroll-mt-24 bg-white neo-border neo-shadow-sm rounded-3xl p-6 sm:p-7 space-y-4"
    >
      <div className="flex items-center gap-2 border-b pb-2">
        <Eye className="w-5 h-5 text-[#16A34A]" />
        <h2 className="text-base font-black text-[#0C0A09] font-display">
          4. Acessibilidade & Modo Cozinha
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {toggles.map((item) => (
          <label
            key={item.key}
            className="bg-[#FFF9F2] neo-border-sm p-3.5 rounded-2xl flex items-center justify-between cursor-pointer"
          >
            {item.icon ? (
              <span className="text-xs font-black text-[#0C0A09] font-display flex items-center gap-2">
                {item.icon}
                <span>{item.label}</span>
              </span>
            ) : (
              <span className="text-xs font-black text-[#0C0A09] font-display">
                {item.label}
              </span>
            )}
            <input
              type="checkbox"
              checked={item.checked}
              onChange={(e) => onToggleSetting(item.key, e.target.checked)}
              className="w-4 h-4 accent-[#F57820]"
            />
          </label>
        ))}
      </div>
    </div>
  );
}

interface ProfileAvatarModalProps {
  isOpen: boolean;
  photoURL?: string | null;
  displayName: string;
  onClose: () => void;
  onChangePhoto: () => void;
}

/**
 * Modal de visualização expandida da foto de perfil do usuário.
 */
export function ProfileAvatarModal({
  isOpen,
  photoURL,
  displayName,
  onClose,
  onChangePhoto,
}: ProfileAvatarModalProps) {
  if (!isOpen || !photoURL) return null;

  return (
    /* MODAL DE VISUALIZAÇÃO EXPANDIDA DA FOTO DE PERFIL */
    <ModalPortal>
      <div
        style={{
          position: 'fixed', top: 0, left: 0,
          width: '100vw', height: '100vh', zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '1rem',
          backgroundColor: 'rgba(0,0,0,0.75)',
          backdropFilter: 'blur(4px)',
        }}
        className="animate-fade-in"
        onClick={onClose}
      >
        <div
          className="bg-[#FFF9F2] neo-border neo-shadow-lg rounded-3xl p-6 max-w-sm w-full space-y-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b pb-2">
            <div className="flex items-center gap-2">
              <span className="bg-[#FED74C] p-1.5 rounded-lg neo-border-sm">
                <Eye className="w-4 h-4 text-[#0C0A09]" />
              </span>
              <div>
                <h3 className="font-display font-black text-sm text-[#0C0A09]">
                  Foto de Perfil
                </h3>
                <p className="text-[11px] text-[#787878] font-bold">
                  {displayName || 'Chef Tempera'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-[#0C0A09] neo-border-sm cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="w-64 h-64 mx-auto rounded-full neo-border overflow-hidden bg-[#FED74C] shadow-inner flex items-center justify-center">
            <img
              src={resolveAvatarUrl(photoURL)}
              alt={displayName}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onChangePhoto();
              }}
              className="flex-1 bg-[#FED74C] hover:bg-[#FCD34D] text-[#0C0A09] py-2.5 rounded-xl neo-border-sm font-display text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Alterar Foto</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-white hover:bg-gray-100 text-[#0C0A09] py-2.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer active:scale-95"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
