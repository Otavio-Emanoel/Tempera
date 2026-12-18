'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { User, Save, LogOut, LogIn } from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import AlertModal from '../../components/common/AlertModal';
import ProfilePersonalDataSection from '../../components/profile/ProfilePersonalDataSection';
import ProfileDietaryAndSensorySection from '../../components/profile/ProfileDietaryAndSensorySection';
import ProfileAccessibilitySection, {
  ProfileAvatarModal,
} from '../../components/profile/ProfileAccessibilitySection';
import {
  buildProfileUpdatePayload,
  dispatchProfileUpdatedEvent,
  INITIAL_PROFILE_FORM_STATE,
  INITIAL_PROFILE_MODAL_CONFIG,
  mapUserToFormState,
  toggleListItem,
  type ProfileFormState,
  type ProfileModalConfig,
} from '../../components/profile/profileConstants';
import { api } from '../../services/api';
import { tokenStorage } from '../../services/tokenStorage';
import { useSessionGate } from '../../hooks/useSessionGate';
import type { UserProfile } from '../../types/api';
import {
  extractAccessibilityFromUser,
  writeAccessibilityPreferences,
} from '../../utils/accessibilityPreferences';

export default function ProfilePage() {
  const router = useRouter();
  const gate = useSessionGate('auth-only');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveFeedback, setSaveFeedback] = useState<string>('');
  const [form, setForm] = useState<ProfileFormState>(INITIAL_PROFILE_FORM_STATE);

  // Estados e ref para Avatar
  const fileInputRef = useRef<HTMLInputElement>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const [canUpdateAvatar, setCanUpdateAvatar] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);

  // Modal de Confirmação e Alertas do Tempera
  const [modalConfig, setModalConfig] = useState<ProfileModalConfig>(
    INITIAL_PROFILE_MODAL_CONFIG
  );

  const updateField = <K extends keyof ProfileFormState>(key: K, value: ProfileFormState[K]) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'highContrast' || key === 'largeFont') {
        writeAccessibilityPreferences({
          highContrast: next.highContrast,
          largeFont: next.largeFont,
        });
      }
      return next;
    });
  };

  const toggleArrayField = (key: 'selectedRestrictions' | 'selectedTextures', item: string) => {
    setForm((prev) => ({ ...prev, [key]: toggleListItem(prev[key], item) }));
  };

  const showFeedback = (message: string) => {
    setSaveFeedback(message);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setSaveFeedback('');
      feedbackTimerRef.current = null;
    }, 4000);
  };

  useEffect(() => {
    if (gate.status !== 'authenticated') return;

    const loadProfile = async () => {
      setIsLoading(true);
      try {
        const user = await api.auth.getMe();
        setProfile(user);
        setCanUpdateAvatar(true);
        setForm(mapUserToFormState(user));
        const userA11y = extractAccessibilityFromUser(user);
        if (userA11y) {
          writeAccessibilityPreferences(userA11y);
        }
      } catch {
        setCanUpdateAvatar(false);
        router.replace('/login');
      } finally {
        setIsLoading(false);
      }
    };

    void loadProfile();

    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isLoading || typeof window === 'undefined' || !window.location.hash) return;
    const target = document.getElementById(window.location.hash.slice(1));
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [isLoading]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = form.displayName.trim();
    if (trimmedName.length < 2) {
      showFeedback('⚠️ O nome de exibição deve ter pelo menos 2 caracteres.');
      return;
    }

    setIsSaving(true);
    setSaveFeedback('');
    const updatedData = buildProfileUpdatePayload(form, trimmedName);
    writeAccessibilityPreferences({
      highContrast: form.highContrast,
      largeFont: form.largeFont,
    });

    try {
      const savedProfile = await api.auth.updateMe(updatedData);
      setProfile(savedProfile);
      tokenStorage.setUser(savedProfile);
      dispatchProfileUpdatedEvent(savedProfile);
      showFeedback('✓ Preferências e perfil salvos com sucesso!');
    } catch {
      // Salva em localStorage se backend offline
      if (profile) {
        const merged = { ...profile, ...updatedData } as UserProfile;
        setProfile(merged);
        tokenStorage.setUser(merged);
        dispatchProfileUpdatedEvent(merged);
      }
      showFeedback('✓ Preferências atualizadas localmente!');
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (gate.status !== 'authenticated') return;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gate.status]);

  const handleLogout = async () => {
    await api.auth.logout();
    setProfile(null);
    router.replace('/login');
  };

  if (gate.status === 'checking' || gate.status === 'unauthenticated') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF9F2] text-[#0C0A09]">
        <div className="w-8 h-8 border-3 border-[#0C0A09] border-t-[#F57820] rounded-full animate-spin" />
      </div>
    );
  }

  if (gate.status === 'guest') {
    return (
      <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12">
        <AppHeader />
        <main className="max-w-md mx-auto my-auto p-6">
          <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-8 text-center space-y-4">
            <User className="w-12 h-12 text-[#F57820] mx-auto" />
            <h1 className="text-xl font-black text-[#0C0A09] font-display">
              Perfil disponível apenas para contas
            </h1>
            <p className="text-xs text-[#787878]">
              Você está navegando como visitante. Faça login ou crie uma conta para personalizar restrições, avatar e preferências.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 bg-[#FED74C] text-[#0C0A09] px-4 py-2 rounded-xl neo-border-sm font-display text-xs font-black"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Fazer Login</span>
              </Link>
              <Link
                href="/feed"
                className="bg-white text-[#0C0A09] px-4 py-2 rounded-xl neo-border-sm font-display text-xs font-black"
              >
                Voltar ao Feed
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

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
            <ProfilePersonalDataSection
              profile={profile}
              displayName={form.displayName}
              culinaryLevel={form.culinaryLevel}
              canUpdateAvatar={canUpdateAvatar}
              fileInputRef={fileInputRef}
              onDisplayNameChange={(val) => updateField('displayName', val)}
              onCulinaryLevelChange={(val) => updateField('culinaryLevel', val)}
              onPhotoUrlUpdated={(photoURL) =>
                setProfile((prev) => (prev ? { ...prev, photoURL } : null))
              }
              onFeedback={showFeedback}
              onOpenViewModal={() => setShowViewModal(true)}
              onSetModalConfig={setModalConfig}
            />

            <ProfileDietaryAndSensorySection
              selectedRestrictions={form.selectedRestrictions}
              selectedTextures={form.selectedTextures}
              onToggleRestriction={(item) => toggleArrayField('selectedRestrictions', item)}
              onToggleTexture={(item) => toggleArrayField('selectedTextures', item)}
            />

            <ProfileAccessibilitySection
              voiceControl={form.voiceControl}
              gestureControl={form.gestureControl}
              highContrast={form.highContrast}
              largeFont={form.largeFont}
              onToggleSetting={updateField}
            />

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

      <ProfileAvatarModal
        isOpen={showViewModal}
        photoURL={profile?.photoURL}
        displayName={form.displayName}
        onClose={() => setShowViewModal(false)}
        onChangePhoto={() => fileInputRef.current?.click()}
      />
    </div>
  );
}
