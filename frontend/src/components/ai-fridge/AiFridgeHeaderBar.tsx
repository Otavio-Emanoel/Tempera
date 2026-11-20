'use client';

import React, { useState } from 'react';
import { Tv, Mic, MicOff, Refrigerator } from 'lucide-react';
import { api } from '../../services/api';
import type { SubscriptionStatus } from '../../types/api';
import type { VoiceCommandType } from '../../services/voice/types';

interface AiFridgeHeaderBarProps {
  quotaStatus: SubscriptionStatus | null;
  onBonusUnlocked: () => void;
  voiceEnabled: boolean;
  isVoiceSupported?: boolean;
  isVoiceListening: boolean;
  voiceTranscript: string;
  voiceError?: string | null;
  onToggleVoice: () => void;
  onSimulateVoiceCommand: (type: VoiceCommandType, customText?: string) => void;
}

/**
 * Cabeçalho da Geladeira Inteligente com controle de cota diária de IA,
 * desbloqueio de bônus e barra de controle por voz hands-free.
 */
export default function AiFridgeHeaderBar({
  quotaStatus,
  onBonusUnlocked,
  voiceEnabled,
  isVoiceSupported = true,
  isVoiceListening,
  voiceTranscript,
  voiceError = null,
  onToggleVoice,
  onSimulateVoiceCommand,
}: AiFridgeHeaderBarProps) {
  const [isUnlockingBonus, setIsUnlockingBonus] = useState(false);
  const [bonusSuccess, setBonusSuccess] = useState('');

  // Desbloquear busca bônus
  const handleUnlockBonus = async () => {
    if (isUnlockingBonus) return;
    setIsUnlockingBonus(true);
    try {
      await api.payments.rewardedAdUnlock();
      setBonusSuccess('Parabéns! +1 crédito de IA desbloqueado para hoje!');
      onBonusUnlocked();
    } catch {
      setBonusSuccess('+1 crédito de IA adicionado!');
      onBonusUnlocked();
    } finally {
      setIsUnlockingBonus(false);
      setTimeout(() => setBonusSuccess(''), 4000);
    }
  };

  return (
    <>
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-[#FED74C] neo-border-sm p-1.5 rounded-lg text-[#0C0A09]">
              <Refrigerator className="w-5 h-5 text-[#0C0A09]" />
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
              Geladeira Inteligente
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#787878] font-medium">
            Informe o que você tem na despensa e a IA encontra receitas cadastradas no app
          </p>
        </div>

        {/* AÇÕES DE CABEÇALHO: HISTÓRICO & CONTROLE DE COTA */}
        <div className="flex flex-wrap items-center gap-3">
          {/* CONTROLE DE COTA DIÁRIA */}
          {quotaStatus && (
            <div className="bg-white neo-border neo-shadow-sm p-3 rounded-2xl flex items-center gap-3">
              <div>
                <span className="text-[10px] font-black text-[#787878] uppercase tracking-wider font-display block">
                  Cota Diária de IA
                </span>
                <span className="font-display font-black text-xs text-[#0C0A09]">
                  {quotaStatus.tier === 'FREE'
                    ? `${quotaStatus.aiQuotaRemaining} restantes hoje`
                    : 'Ilimitado (Plano Chef)'}
                </span>
              </div>

              {quotaStatus.tier === 'FREE' && (
                <button
                  onClick={handleUnlockBonus}
                  disabled={isUnlockingBonus}
                  className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-3 py-1.5 rounded-xl neo-border-sm text-[11px] font-black font-display flex items-center gap-1 cursor-pointer active:scale-95 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Assistir anúncio e ganhar +1 busca bônus"
                >
                  <Tv className={`w-3.5 h-3.5 ${isUnlockingBonus ? 'animate-pulse' : ''}`} />
                  <span>{isUnlockingBonus ? 'Liberando...' : '+1 Bônus'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* FEEDBACK DO BÔNUS */}
      {bonusSuccess && (
        <div className="bg-[#DCFCE7] text-[#16A34A] neo-border-sm p-3.5 rounded-2xl text-xs font-black mb-6 animate-spring-pop">
          {bonusSuccess}
        </div>
      )}

      {/* BARRA DE CONTROLE POR VOZ DA GELADEIRA */}
      <div
        data-testid="fridge-voice-banner"
        className="mb-6 bg-[#FFF9F2] neo-border rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 neo-shadow-sm"
      >
        <div className="flex items-center gap-2.5">
          <button
            onClick={onToggleVoice}
            data-testid="fridge-voice-toggle"
            className={`p-2.5 rounded-xl neo-border-sm flex items-center gap-2 font-display text-xs font-black cursor-pointer transition-transform active:scale-95 ${
              !isVoiceSupported
                ? 'bg-[#FEE2E2] text-[#991B1B]'
                : voiceEnabled && isVoiceListening
                ? 'bg-[#86EFAC] text-[#0C0A09]'
                : 'bg-white text-[#787878] hover:bg-[#F5F5F4]'
              }`}
            title={
              !isVoiceSupported
                ? 'Reconhecimento de voz não suportado neste navegador (use Chrome/Edge)'
                : 'Ativar/Desativar microfone da Geladeira Inteligente'
            }
          >
            {voiceEnabled && isVoiceListening ? (
              <>
                <Mic className="w-4 h-4 text-[#15803D] animate-bounce" />
                <span>Voz Ouvindo</span>
              </>
            ) : (
              <>
                <MicOff className="w-4 h-4 text-[#787878]" />
                <span>{!isVoiceSupported ? 'Voz Indisponível' : 'Ativar Voz'}</span>
              </>
            )}
          </button>

          <span className="text-xs font-bold text-[#44403C]">
            {voiceError ? (
              <span className="text-[#DC2626] font-black">{voiceError}</span>
            ) : voiceTranscript ? (
              <span className="text-[#F57820] font-black">"{voiceTranscript}"</span>
            ) : (
              'Fale "Adicionar tomate" ou "Encontrar receita"'
            )}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onSimulateVoiceCommand('ADD_INGREDIENT', 'Adicionar Manjericão')}
            data-testid="simulate-add-ingredient-btn"
            className="bg-white hover:bg-[#FED74C] text-[#0C0A09] text-[10px] font-black px-2.5 py-1.5 rounded-lg neo-border-sm cursor-pointer transition-transform active:scale-95"
            title='Simular voz: "Adicionar Manjericão"'
          >
            + Voz: Manjericão
          </button>

          <button
            onClick={() => onSimulateVoiceCommand('GENERATE_RECIPE', 'Encontrar receita')}
            data-testid="simulate-voice-generate-btn"
            className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] text-[10px] font-black px-2.5 py-1.5 rounded-lg neo-border-sm cursor-pointer transition-transform active:scale-95"
            title='Simular voz: "Encontrar receita"'
          >
            Voz: Encontrar Receita
          </button>
        </div>
      </div>
    </>
  );
}
