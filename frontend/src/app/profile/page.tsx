'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  User,
  Shield,
  Eye,
  Hand,
  Mic,
  Save,
  LogOut,
  Sparkles,
  Check,
  AlertTriangle,
  HeartPulse,
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import { tokenStorage } from '../../services/tokenStorage';
import type { UserProfile, DifficultyLevel } from '../../types/api';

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

const HEALTH_CONDITIONS = [
  'Diabetes (Sem Açúcar)',
  'Hipertensão (Baixo Sódio)',
  'Refluxo / Gastrite',
  'Síndrome do Intestino Irritável (FODMAP)',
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

  useEffect(() => {
    const loadProfile = async () => {
      setIsLoading(true);
      try {
        const user = await api.auth.getMe();
        setProfile(user);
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

  const toggleArrayItem = (list: string[], setList: (items: string[]) => void, item: string) => {
    if (list.includes(item)) {
      setList(list.filter((i) => i !== item));
    } else {
      setList([...list, item]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveFeedback('');

    const updatedData: Partial<UserProfile> = {
      displayName,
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
      await api.auth.updateMe(updatedData);
      setSaveFeedback('✓ Preferências e perfil salvos com sucesso!');
    } catch {
      // Salva em localStorage se backend offline
      if (profile) {
        tokenStorage.setUser({ ...profile, ...updatedData });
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

        <form onSubmit={handleSave} className="space-y-6">
          
          {/* 1. DADOS PESSOAIS */}
          <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-6 sm:p-7 space-y-4">
            <h2 className="text-base font-black text-[#0C0A09] font-display border-b pb-2">
              1. Identificação Culinária
            </h2>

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
                    onClick={() => toggleArrayItem(selectedRestrictions, setSelectedRestrictions, item)}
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
              <Sparkles className="w-5 h-5 text-[#F57820]" />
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
                    onClick={() => toggleArrayItem(selectedTextures, setSelectedTextures, item)}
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
                  <span>Síntese de Voz (Leitura dos Passos)</span>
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
      </main>
    </div>
  );
}
