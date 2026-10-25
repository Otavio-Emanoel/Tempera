'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
  Shield,
  Eye,
  Hand,
  Mic,
  Save,
  LogOut,
  Cookie,
  Camera,
  Trash2,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import AlertModal from '../../components/common/AlertModal';
import { ModalPortal } from '../../components/common/ModalPortal';
import { NANO_AVATAR_PRESETS } from '../../constants/nanoAvatars';
import { api } from '../../services/api';
import { tokenStorage } from '../../services/tokenStorage';
import type { UserProfile, DifficultyLevel } from '../../types/api';
import { resolveAvatarUrl } from '../../utils/avatarUrl';

const ALLERGEN_OPTIONS = [
  'Glúten (Doença Celíaca)',
  'Lactose / Proteína do Leite',
  'Soja',
  'Ovos',
  'Amendoim e Castanhas',
  'Frutos do Mar e Crustáceos',
  'Peixes',
  'Gergelim',
];

const TEXTURE_AVERSIONS = [
  'Pastoso / Purê espesso',
  'Viscoso / Gelatinoso',
  'Crocante excessivo',
  'Fibroso / Carnes duras',
  'Arenoso / Farinhento',
  'Oleoso / Gorduroso',
];

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveFeedback, setSaveFeedback] = useState<string>('');

  // Estados dos campos
  const [displayName, setDisplayName] = useState('');
  const [culinaryLevel, setCulinaryLevel] = useState<DifficultyLevel>('BEGINNER');
  const [selectedRestrictions, setSelectedRestrictions] = useState<string[]>([]);
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  const [selectedTextures, setSelectedTextures] = useState<string[]>([]);
  const [voiceControl, setVoiceControl] = useState(true);
  const [gestureControl, setGestureControl] = useState(true);
  const [highContrast, setHighContrast] = useState(false);
  const [largeFont, setLargeFont] = useState(false);

  // Estados e ref para Avatar
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [canUpdateAvatar, setCanUpdateAvatar] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [avatarError, setAvatarError] = useState('');

  // Modal de Confirmação e Alertas do Tempera
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    title?: string;
    message: string;
    buttonText?: string;
    variant?: 'angry' | 'success' | 'info' | 'confused';
    secondaryButtonText?: string;
    onConfirm?: () => void;
  }>({
    isOpen: false,
    message: '',
  });

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAvatarError('');

    // Validação estrita de formato (JPG, PNG, WebP e fotos de iPhone HEIC/HEIF)
    const fileName = (file.name || '').toLowerCase();
    const isHeic =
      file.type === 'image/heic' ||
      file.type === 'image/heif' ||
      fileName.endsWith('.heic') ||
      fileName.endsWith('.heif');
    const hasSupportedExtension = /\.(jpe?g|png|webp|heic|heif)$/.test(fileName);
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/jpg',
      'image/heic',
      'image/heif',
    ];

    const hasUnknownMimeType = !file.type || file.type === 'application/octet-stream';
    if (!allowedTypes.includes(file.type) && !isHeic && !(hasUnknownMimeType && hasSupportedExtension)) {
      setAvatarError('Formato inválido. Envie uma imagem em JPG, PNG, WebP ou HEIC (iPhone).');
      return;
    }

    // Validação estrita de tamanho (máx 5MB e mín > 0 bytes)
    if (file.size === 0) {
      setAvatarError('O arquivo selecionado está vazio ou corrompido.');
      return;
    }

    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setAvatarError(`Imagem muito grande (${(file.size / 1024 / 1024).toFixed(1)}MB). O limite é de 5MB.`);
      return;
    }

    setIsUploadingAvatar(true);
    try {
      const res = await api.auth.uploadAvatar(file);
      setProfile((prev) => (prev ? { ...prev, photoURL: res.photoURL } : null));
      setSaveFeedback('✓ Foto de perfil atualizada com sucesso!');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('user-profile-updated', {
            detail: res.user || (profile ? { ...profile, photoURL: res.photoURL } : null),
          })
        );
      }
      setTimeout(() => setSaveFeedback(''), 4000);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Falha ao processar e salvar foto de perfil.';
      setAvatarError(errorMessage);
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = () => {
    setModalConfig({
      isOpen: true,
      title: 'Remover Foto de Perfil?',
      message: 'Tem certeza que deseja remover sua foto? Você voltará a exibir o avatar padrão do Tempera.',
      variant: 'confused',
      secondaryButtonText: 'Cancelar',
      buttonText: 'Sim, Remover',
      onConfirm: async () => {
        setModalConfig((prev) => ({ ...prev, isOpen: false }));
        setIsUploadingAvatar(true);
        setAvatarError('');
        try {
          const res = await api.auth.removeAvatar();
          setProfile((prev) => (prev ? { ...prev, photoURL: null } : null));
          setSaveFeedback('✓ Foto de perfil removida.');
          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('user-profile-updated', {
                detail: res.user || (profile ? { ...profile, photoURL: null } : null),
              })
            );
          }
          setTimeout(() => setSaveFeedback(''), 4000);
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
      setProfile((prev) => (prev ? { ...prev, photoURL: res.photoURL || photoURL } : null));
      setSaveFeedback('✓ Avatar do Mascote Nano atualizado!');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('user-profile-updated', {
            detail: res,
          })
        );
      }
      setTimeout(() => setSaveFeedback(''), 4000);
      setModalConfig({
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


  useEffect(() => {
    const loadProfile = async () => {
      setIsLoading(true);
      try {
        const user = await api.auth.getMe();
        setProfile(user);
        setCanUpdateAvatar(true);
        setDisplayName(user.displayName || 'Cozinheiro Tempera');
        setCulinaryLevel(user.culinaryLiteracyLevel || 'BEGINNER');
        setSelectedRestrictions(user.dietaryRestrictions || ['Glúten (Doença Celíaca)', 'Lactose / Proteína do Leite']);
        setSelectedConditions(user.diseases || []);
        setSelectedTextures(user.textureAversions || ['Viscoso / Gelatinoso']);
        setVoiceControl(user.accessibilitySettings?.voiceControlEnabled ?? true);
        setGestureControl(user.accessibilitySettings?.gestureControlEnabled ?? true);
        setHighContrast(user.accessibilitySettings?.highContrastMode ?? false);
        setLargeFont(user.accessibilitySettings?.largeFont ?? false);
      } catch {
        setCanUpdateAvatar(false);
        // Fallback local
        const cached = tokenStorage.getUser<UserProfile>();
        const defaultUser: UserProfile = cached || {
          uid: 'guest_1',
          email: 'usuario@tempera.app',
          displayName: 'Otávio Emanoel',
          culinaryLiteracyLevel: 'BEGINNER',
          diseases: [],
          diets: ['Sem Glúten'],
          dietaryRestrictions: ['Glúten (Doença Celíaca)', 'Lactose / Proteína do Leite'],
          textureAversions: ['Viscoso / Gelatinoso'],
          preferredCookingTime: '20min',
          defaultPortions: 2,
          favoriteIngredients: ['Frango', 'Azeite', 'Tomate'],
        };

        setProfile(defaultUser);
        setDisplayName(defaultUser.displayName || 'Otávio Emanoel');
        setSelectedRestrictions(defaultUser.dietaryRestrictions);
        setSelectedTextures(defaultUser.textureAversions);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, []);

  const toggleArrayItem = (setList: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    setList((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = displayName.trim();
    if (trimmedName.length < 2) {
      setSaveFeedback('⚠️ O nome de exibição deve ter pelo menos 2 caracteres.');
      setTimeout(() => setSaveFeedback(''), 4000);
      return;
    }

    setIsSaving(true);
    setSaveFeedback('');

    const updatedData: Partial<UserProfile> = {
      displayName: trimmedName,
      culinaryLiteracyLevel: culinaryLevel,
      dietaryRestrictions: selectedRestrictions,
      diseases: selectedConditions,
      textureAversions: selectedTextures,
      accessibilitySettings: {
        voiceControlEnabled: voiceControl,
        gestureControlEnabled: gestureControl,
        highContrastMode: highContrast,
        largeFont,
      },
    };

    try {
      const savedProfile = await api.auth.updateMe(updatedData);
      setProfile(savedProfile);
      tokenStorage.setUser(savedProfile);
      window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: savedProfile }));
      setSaveFeedback('✓ Preferências e perfil salvos com sucesso!');
    } catch {
      // Salva em localStorage se backend offline
      if (profile) {
        const merged = { ...profile, ...updatedData };
        setProfile(merged as UserProfile);
        tokenStorage.setUser(merged);
        window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: merged }));
      }
      setSaveFeedback('✓ Preferências atualizadas localmente!');
    } finally {
      setIsSaving(false);
      setTimeout(() => setSaveFeedback(''), 4000);
    }
  };

  const handleLogout = () => {
    api.auth.logout();
    router.push('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex-1 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-[#FED74C] neo-border-sm p-1.5 rounded-lg text-[#0C0A09]">
                <User className="w-5 h-5" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
                Perfil & Restrições Inclusivas
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#787878] font-medium">
              Configure seus alérgenos, aversões a texturas e preferências de acessibilidade
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="bg-[#FEE2E2] hover:bg-[#FCA5A5] text-[#DC2626] px-4 py-2.5 rounded-xl neo-border-sm font-display text-xs font-black flex items-center gap-1.5 cursor-pointer self-start sm:self-center active:scale-95 transition-transform"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair da Conta</span>
          </button>
        </div>

        {saveFeedback && (
          <div className="bg-[#DCFCE7] text-[#16A34A] neo-border-sm p-3.5 rounded-2xl text-xs font-black mb-6 animate-spring-pop">
            {saveFeedback}
          </div>
        )}

        {isLoading ? (
          <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-12 text-center space-y-4">
            <div className="w-10 h-10 border-3 border-[#0C0A09] border-t-[#F57820] rounded-full animate-spin mx-auto" />
            <p className="font-display font-black text-sm text-[#0C0A09]">
              Carregando seu perfil e preferências inclusivas...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
          
          {/* 1. DADOS PESSOAIS */}
          <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-6 sm:p-7 space-y-4">
            <h2 className="text-base font-black text-[#0C0A09] font-display border-b pb-2">
              1. Identificação Culinária
            </h2>

            {/* Foto de Perfil / Avatar Seguro */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 p-4 bg-[#FFF9F2] neo-border-sm rounded-2xl">
              <div className="relative group">
                <div
                  onClick={() => profile?.photoURL && setShowViewModal(true)}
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
                      onClick={() => setShowViewModal(true)}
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
                  onChange={(e) => setDisplayName(e.target.value)}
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
                  onChange={(e) => setCulinaryLevel(e.target.value as DifficultyLevel)}
                  className="w-full bg-[#FFF9F2] neo-border-sm p-3 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
                >
                  <option value="BEGINNER">Iniciante (Receitas simples e guiadas)</option>
                  <option value="INTERMEDIATE">Intermediário (Gosto de cozinhar no dia a dia)</option>
                  <option value="ADVANCED">Avançado (Técnicas e preparos complexos)</option>
                </select>
              </div>
            </div>
          </div>

          {/* 2. ALÉRGENOS & RESTRIÇÕES ALIMENTARES */}
          <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 border-b pb-2">
              <Shield className="w-5 h-5 text-[#DC2626]" />
              <h2 className="text-base font-black text-[#0C0A09] font-display">
                2. Alérgenos & Intolerâncias Críticas
              </h2>
            </div>
            <p className="text-xs text-[#787878]">
              A IA do Tempera filtrará automaticamente receitas com estes ingredientes para evitar contaminação:
            </p>

            <div className="flex flex-wrap gap-2">
              {ALLERGEN_OPTIONS.map((item) => {
                const isSelected = selectedRestrictions.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleArrayItem(setSelectedRestrictions, item)}
                    className={`px-3.5 py-2 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-all active:scale-95 ${
                      isSelected
                        ? 'bg-[#DC2626] text-white neo-shadow-sm'
                        : 'bg-[#FFF9F2] text-[#0C0A09] hover:bg-white'
                    }`}
                  >
                    {isSelected ? `✕ ${item}` : `+ ${item}`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. MATRIZ DE AVERSÕES A TEXTURAS SENSORIAIS */}
          <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 border-b pb-2">
              <Cookie className="w-5 h-5 text-[#F57820]" />
              <h2 className="text-base font-black text-[#0C0A09] font-display">
                3. Matriz Sensorial de Texturas Alimentares
              </h2>
            </div>
            <p className="text-xs text-[#787878]">
              Selecione as texturas que causam desconforto sensorial ou aversão na mastigação:
            </p>

            <div className="flex flex-wrap gap-2">
              {TEXTURE_AVERSIONS.map((item) => {
                const isSelected = selectedTextures.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleArrayItem(setSelectedTextures, item)}
                    className={`px-3.5 py-2 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-all active:scale-95 ${
                      isSelected
                        ? 'bg-[#F57820] text-white neo-shadow-sm'
                        : 'bg-[#FFF9F2] text-[#0C0A09] hover:bg-white'
                    }`}
                  >
                    {isSelected ? `✓ ${item}` : item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. ACESSIBILIDADE VISUAL & MOTORA */}
          <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 border-b pb-2">
              <Eye className="w-5 h-5 text-[#16A34A]" />
              <h2 className="text-base font-black text-[#0C0A09] font-display">
                4. Acessibilidade & Modo Cozinha
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="bg-[#FFF9F2] neo-border-sm p-3.5 rounded-2xl flex items-center justify-between cursor-pointer">
                <span className="text-xs font-black text-[#0C0A09] font-display flex items-center gap-2">
                  <Mic className="w-4 h-4 text-[#F57820]" />
                  <span>Comandos de Voz & Síntese de Fala</span>
                </span>
                <input
                  type="checkbox"
                  checked={voiceControl}
                  onChange={(e) => setVoiceControl(e.target.checked)}
                  className="w-4 h-4 accent-[#F57820]"
                />
              </label>

              <label className="bg-[#FFF9F2] neo-border-sm p-3.5 rounded-2xl flex items-center justify-between cursor-pointer">
                <span className="text-xs font-black text-[#0C0A09] font-display flex items-center gap-2">
                  <Hand className="w-4 h-4 text-[#F57820]" />
                  <span>Navegação por Teclado e Gestos</span>
                </span>
                <input
                  type="checkbox"
                  checked={gestureControl}
                  onChange={(e) => setGestureControl(e.target.checked)}
                  className="w-4 h-4 accent-[#F57820]"
                />
              </label>

              <label className="bg-[#FFF9F2] neo-border-sm p-3.5 rounded-2xl flex items-center justify-between cursor-pointer">
                <span className="text-xs font-black text-[#0C0A09] font-display">
                  Modo de Alto Contraste
                </span>
                <input
                  type="checkbox"
                  checked={highContrast}
                  onChange={(e) => setHighContrast(e.target.checked)}
                  className="w-4 h-4 accent-[#F57820]"
                />
              </label>

              <label className="bg-[#FFF9F2] neo-border-sm p-3.5 rounded-2xl flex items-center justify-between cursor-pointer">
                <span className="text-xs font-black text-[#0C0A09] font-display">
                  Tipografia com Letras Grandes
                </span>
                <input
                  type="checkbox"
                  checked={largeFont}
                  onChange={(e) => setLargeFont(e.target.checked)}
                  className="w-4 h-4 accent-[#F57820]"
                />
              </label>
            </div>
          </div>

          {/* BOTÃO SALVAR */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-8 py-3.5 rounded-2xl neo-border neo-shadow font-display text-sm font-black flex items-center gap-2 cursor-pointer active:scale-95 transition-transform disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Salvando...' : 'Salvar Todas as Preferências'}</span>
            </button>
          </div>
        </form>
        )}
      </main>

      {/* MODAL DE ALERTA E CONFIRMAÇÃO DO TEMPERA */}
      <AlertModal
        isOpen={modalConfig.isOpen}
        title={modalConfig.title}
        message={modalConfig.message}
        variant={modalConfig.variant}
        buttonText={modalConfig.buttonText}
        secondaryButtonText={modalConfig.secondaryButtonText}
        onConfirm={modalConfig.onConfirm}
        onClose={() => setModalConfig((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* MODAL DE VISUALIZAÇÃO EXPANDIDA DA FOTO DE PERFIL */}
      {showViewModal && profile?.photoURL && (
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
            onClick={() => setShowViewModal(false)}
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
                onClick={() => setShowViewModal(false)}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-[#0C0A09] neo-border-sm cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="w-64 h-64 mx-auto rounded-full neo-border overflow-hidden bg-[#FED74C] shadow-inner flex items-center justify-center">
              <img
                src={resolveAvatarUrl(profile.photoURL)}
                alt={displayName}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowViewModal(false);
                  fileInputRef.current?.click();
                }}
                className="flex-1 bg-[#FED74C] hover:bg-[#FCD34D] text-[#0C0A09] py-2.5 rounded-xl neo-border-sm font-display text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Alterar Foto</span>
              </button>
              <button
                type="button"
                onClick={() => setShowViewModal(false)}
                className="flex-1 bg-white hover:bg-gray-100 text-[#0C0A09] py-2.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer active:scale-95"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
    </div>
  );
}
