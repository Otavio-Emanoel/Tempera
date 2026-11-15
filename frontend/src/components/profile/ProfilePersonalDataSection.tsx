'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  User,
  Eye,
  Camera,
  Trash2,
  Loader2,
  Upload,
} from 'lucide-react';
import { NANO_AVATAR_PRESETS } from '../../constants/nanoAvatars';
import { api } from '../../services/api';
import type { DifficultyLevel, UserProfile } from '../../types/api';
import { resolveAvatarUrl } from '../../utils/avatarUrl';
import {
  dispatchProfileUpdatedEvent,
  validateAvatarFile,
  type ProfileModalConfig,
} from './profileConstants';

interface ProfilePersonalDataSectionProps {
  profile: UserProfile | null;
  displayName: string;
  culinaryLevel: DifficultyLevel;
  canUpdateAvatar: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onDisplayNameChange: (value: string) => void;
  onCulinaryLevelChange: (value: DifficultyLevel) => void;
  onPhotoUrlUpdated: (photoURL: string | null) => void;
  onFeedback: (message: string) => void;
  onOpenViewModal: () => void;
  onSetModalConfig: React.Dispatch<React.SetStateAction<ProfileModalConfig>>;
}

/**
 * Seção 1 do perfil: upload/remoção de foto, seleção de avatar do mascote Nano,
 * nome de exibição e nível de alfabetização culinária.
 */
export default function ProfilePersonalDataSection({
  profile,
  displayName,
  culinaryLevel,
  canUpdateAvatar,
  fileInputRef,
  onDisplayNameChange,
  onCulinaryLevelChange,
  onPhotoUrlUpdated,
  onFeedback,
  onOpenViewModal,
  onSetModalConfig,
}: ProfilePersonalDataSectionProps) {
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState('');

  const applyAvatarUpdate = (
    photoURL: string | null,
    eventDetail: UserProfile | null,
    feedbackMessage: string
  ) => {
    onPhotoUrlUpdated(photoURL);
    onFeedback(feedbackMessage);
    dispatchProfileUpdatedEvent(eventDetail);
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAvatarError('');

    // Validação estrita de formato (JPG, PNG, WebP e fotos de iPhone HEIC/HEIF) e tamanho (máx 5MB)
    const validationError = validateAvatarFile(file);
    if (validationError) {
      setAvatarError(validationError);
      return;
    }

    setIsUploadingAvatar(true);
    try {
      const res = await api.auth.uploadAvatar(file);
      applyAvatarUpdate(
        res.photoURL,
        res.user || (profile ? { ...profile, photoURL: res.photoURL } : null),
        '✓ Foto de perfil atualizada com sucesso!'
      );
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Falha ao processar e salvar foto de perfil.';
      setAvatarError(errorMessage);
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = () => {
    onSetModalConfig({
      isOpen: true,
      title: 'Remover Foto de Perfil?',
      message: 'Tem certeza que deseja remover sua foto? Você voltará a exibir o avatar padrão do Tempera.',
      variant: 'confused',
      secondaryButtonText: 'Cancelar',
      buttonText: 'Sim, Remover',
      onConfirm: async () => {
        onSetModalConfig((prev) => ({ ...prev, isOpen: false }));
        setIsUploadingAvatar(true);
        setAvatarError('');
        try {
          const res = await api.auth.removeAvatar();
          applyAvatarUpdate(
            null,
            res.user || (profile ? { ...profile, photoURL: null } : null),
            '✓ Foto de perfil removida.'
          );
        } catch (err: unknown) {
          const errorMessage = err instanceof Error ? err.message : 'Falha ao remover foto de perfil.';
          setAvatarError(errorMessage);
        } finally {
          setIsUploadingAvatar(false);
        }
      },
    });
  };

  const handleSelectPreset = async (photoURL: string) => {
    try {
      setIsUploadingAvatar(true);
      setAvatarError('');
      const res = await api.auth.updateMe({ photoURL });
      applyAvatarUpdate(res.photoURL || photoURL, res, '✓ Avatar do Mascote Nano atualizado!');
      onSetModalConfig({
        isOpen: true,
        title: 'Avatar Atualizado!',
        message: 'O avatar oficial do mascote Nano foi definido com sucesso!',
        variant: 'success',
      });
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Falha ao atualizar avatar.';
      setAvatarError(errorMessage);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  return (
    /* 1. DADOS PESSOAIS */
    <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-6 sm:p-7 space-y-4">
      <h2 className="text-base font-black text-[#0C0A09] font-display border-b pb-2">
        1. Identificação Culinária
      </h2>

      {/* Foto de Perfil / Avatar Seguro */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 p-4 bg-[#FFF9F2] neo-border-sm rounded-2xl">
        <div className="relative group">
          <div
            onClick={() => profile?.photoURL && onOpenViewModal()}
            className={`w-24 h-24 rounded-full neo-border overflow-hidden bg-[#FED74C] flex items-center justify-center shadow-md relative ${
              profile?.photoURL ? 'cursor-pointer hover:opacity-90' : ''
            }`}
            title={profile?.photoURL ? 'Clique para ver foto de perfil' : 'Foto de perfil'}
          >
            {profile?.photoURL ? (
              <img
                src={resolveAvatarUrl(profile.photoURL)}
                alt={displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-8 h-8 text-[#0C0A09]" />
            )}
            {isUploadingAvatar && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white">
                <Loader2 className="w-6 h-6 animate-spin text-[#FED74C]" />
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingAvatar || !canUpdateAvatar}
            className="absolute bottom-0 right-0 bg-[#FF6B00] text-white p-2 rounded-full neo-border-sm hover:scale-110 active:scale-95 transition-transform cursor-pointer disabled:opacity-50"
            title="Alterar foto de perfil"
          >
            <Camera className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 text-center sm:text-left space-y-2">
          <div>
            <h3 className="text-sm font-black text-[#0C0A09] font-display">
              Foto de Perfil do Cozinheiro
            </h3>
            <p className="text-xs text-[#787878] font-medium mt-0.5">
              Envie uma foto em formato JPG, PNG, WebP ou HEIC (iPhone) (máx. 5MB). O Tempera converte automaticamente para WebP e ajusta para 512×512 sem metadados sensíveis.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
            <input
              type="file"
              ref={fileInputRef}
              aria-label="Upload de foto de perfil"
              onChange={handleAvatarChange}
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
              className="sr-only"
            />
            {profile?.photoURL && (
              <button
                type="button"
                onClick={onOpenViewModal}
                className="bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#15803D] px-3.5 py-1.5 rounded-xl neo-border-sm text-xs font-black flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
              >
                <Eye className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>Ver Foto</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingAvatar || !canUpdateAvatar}
              className="bg-white hover:bg-[#FFF3D6] text-[#0C0A09] px-3.5 py-1.5 rounded-xl neo-border-sm text-xs font-black flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span>{isUploadingAvatar ? 'Enviando...' : profile?.photoURL ? 'Alterar Foto' : 'Carregar Nova Foto'}</span>
            </button>

            {profile?.photoURL && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                disabled={isUploadingAvatar || !canUpdateAvatar}
                className="bg-[#FEE2E2] hover:bg-[#FCA5A5] text-[#DC2626] px-3 py-1.5 rounded-xl neo-border-sm text-xs font-black flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remover</span>
              </button>
            )}
          </div>

          {avatarError && (
            <p className="text-xs text-[#DC2626] font-black bg-[#FEE2E2] p-2 rounded-lg inline-block">
              {avatarError}
            </p>
          )}
          {!canUpdateAvatar && (
            <p className="text-xs text-[#787878] font-semibold">
              Entre na sua conta para alterar a foto ou escolher um avatar.{' '}
              <Link href="/login" className="font-black text-[#D8620D] underline">Entrar</Link>
            </p>
          )}
        </div>
      </div>

      {/* Avatares do Mascote Nano (Scrollável Horizontalmente) */}
      <div className="p-4 bg-[#FFF1E0] neo-border-sm rounded-2xl space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-[#0C0A09] font-display">
              Avatares do Mascote Nano
            </h3>
            <p className="text-xs text-[#787878] font-medium mt-0.5">
              Deslize para o lado e clique para usar uma versão especial do Nano:
            </p>
          </div>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2 pt-1 scrollbar-thin">
          {NANO_AVATAR_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={isUploadingAvatar || !canUpdateAvatar}
              onClick={() => handleSelectPreset(preset.url)}
              className="shrink-0 w-28 bg-white hover:bg-[#FFF9F2] p-2.5 rounded-2xl neo-border-sm text-center flex flex-col items-center gap-1.5 transition-all hover:-translate-y-1 active:translate-y-0 cursor-pointer disabled:opacity-50 group"
            >
              <div className="w-14 h-14 rounded-full overflow-hidden neo-border-sm bg-[#FFF9F2] flex items-center justify-center group-hover:scale-105 transition-transform">
                <img
                  src={preset.url}
                  alt={preset.name}
                  className="w-full h-full object-cover"
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = preset.base64Uri;
                  }}
                />
              </div>
              <span className="text-xs font-black text-[#0C0A09] line-clamp-1 font-display">
                {preset.name}
              </span>
              <span className="text-[10px] font-semibold text-[#787878] line-clamp-1">
                {preset.tagline}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-black text-[#0C0A09] font-display mb-1">
            Nome Exibido no Perfil
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => onDisplayNameChange(e.target.value)}
            className="w-full bg-[#FFF9F2] neo-border-sm p-3 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-black text-[#0C0A09] font-display mb-1">
            Nível de Alfabetização Culinária
          </label>
          <select
            value={culinaryLevel}
            onChange={(e) => onCulinaryLevelChange(e.target.value as DifficultyLevel)}
            className="w-full bg-[#FFF9F2] neo-border-sm p-3 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
          >
            <option value="BEGINNER">Iniciante (Receitas simples e guiadas)</option>
            <option value="INTERMEDIATE">Intermediário (Gosto de cozinhar no dia a dia)</option>
            <option value="ADVANCED">Avançado (Técnicas e preparos complexos)</option>
          </select>
        </div>
      </div>
    </div>
  );
}
