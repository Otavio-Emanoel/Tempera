import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import {
  MicrophoneIcon,
  MicrophoneOffIcon,
  HelpCircleIcon,
  RotateCcwIcon,
  VolumeUpIcon,
  VolumeMuteIcon,
} from '../common/VectorIcons';
import { VoiceRecognitionBridge, VoiceRecognitionBridgeRef } from '../../services/voice/VoiceRecognitionBridge';
import type { VoiceBridgeMessage, VoiceCommandType } from '../../services/voice/types';
import VoiceCommandCheatSheetModal from './VoiceCommandCheatSheetModal';

interface VoiceControlWidgetProps {
  active: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  isReady: boolean;
  transcript: string;
  autoSpeechEnabled?: boolean;
  onBridgeMessage: (msg: VoiceBridgeMessage) => void;
  onToggleListening: () => void;
  onToggleAutoSpeech?: () => void;
  onSimulateCommand?: (type: VoiceCommandType, text?: string) => void;
  onRepeatInstruction?: () => void;
  bridgeRef?: React.RefObject<VoiceRecognitionBridgeRef | null>;
  onToggleActive?: () => void;
}

export const VoiceControlWidget: React.FC<VoiceControlWidgetProps> = ({
  active,
  isListening,
  isSpeaking,
  isReady,
  transcript,
  autoSpeechEnabled = true,
  onBridgeMessage,
  onToggleListening,
  onToggleAutoSpeech,
  onSimulateCommand,
  onRepeatInstruction,
  bridgeRef,
  onToggleActive,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [showCheatSheet, setShowCheatSheet] = useState(false);

  // Animação de pulso das ondas sonoras
  const waveScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isListening) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(waveScale, {
            toValue: 1.25,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(waveScale, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      waveScale.setValue(1);
    }
  }, [isListening, waveScale]);

  if (!active) {
    return null;
  }

  return (
    <>
      <View style={styles.floatingContainer} pointerEvents="box-none">
        {minimized ? (
          // Estado Minimizado: Pílula Compacta
          <TouchableOpacity
            style={[
              styles.minimizedPill,
              isListening ? styles.minimizedPillActive : styles.minimizedPillInactive,
            ]}
            onPress={() => setMinimized(false)}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isListening ? '#15803D' : '#FED74C' },
              ]}
            />
            {isListening ? (
              <MicrophoneIcon size={14} color="#0C0A09" />
            ) : (
              <MicrophoneOffIcon size={14} color="#78716C" />
            )}
            <Text style={styles.minimizedText}>
              {isListening ? 'Voz Ativa' : 'Voz Mutada'}
            </Text>
          </TouchableOpacity>
        ) : (
          // Estado Expandido: Painel Neobrutalista
          <View style={styles.panelCard}>
            {/* Cabeçalho */}
            <View style={styles.panelHeader}>
              <View style={styles.headerStatusRow}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: isListening ? '#22C55E' : '#FED74C' },
                  ]}
                />
                <Text style={styles.headerStatusText} numberOfLines={1}>
                  {isSpeaking
                    ? '🔊 FALANDO...'
                    : isListening
                    ? '🎤 OUVINDO...'
                    : 'MIC MUTADO'}
                </Text>
              </View>

              <View style={styles.headerActions}>
                <TouchableOpacity
                  style={styles.headerActionBtn}
                  onPress={() => setShowCheatSheet(true)}
                  activeOpacity={0.7}
                >
                  <HelpCircleIcon size={14} color="#0C0A09" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.headerActionBtn}
                  onPress={() => setMinimized(true)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.minimizeArrow}>▼</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Corpo do Microfone & Áudio */}
            <View style={styles.micBody}>
              <Animated.View style={{ transform: [{ scale: waveScale }] }}>
                <TouchableOpacity
                  style={[
                    styles.micCircleBtn,
                    isListening ? styles.micCircleBtnActive : styles.micCircleBtnInactive,
                  ]}
                  onPress={onToggleListening}
                  activeOpacity={0.8}
                >
                  {isListening ? (
                    <MicrophoneIcon size={24} color="#0C0A09" />
                  ) : (
                    <MicrophoneOffIcon size={24} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              </Animated.View>

              {transcript ? (
                <View style={styles.transcriptBox}>
                  <Text style={styles.transcriptText} numberOfLines={1}>
                    "{transcript}"
                  </Text>
                </View>
              ) : (
                <Text style={styles.micHintText}>
                  {isListening ? 'Fale: "Próximo", "Voltar", "Timer"' : 'Toque no microfone'}
                </Text>
              )}
            </View>

            {/* Ações Rápidas de Simulação e Acessibilidade */}
            <View style={styles.quickActionsRow}>
              <TouchableOpacity
                style={styles.quickActionBtn}
                onPress={() => onSimulateCommand?.('PREV_STEP', 'Voltar')}
                activeOpacity={0.7}
              >
                <Text style={styles.quickActionBtnText}>⏮ Voltar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.quickActionBtn, { backgroundColor: '#BFDBFE' }]}
                onPress={onRepeatInstruction}
                activeOpacity={0.7}
              >
                <RotateCcwIcon size={11} color="#0C0A09" />
                <Text style={styles.quickActionBtnText}>Ouvir</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionBtn}
                onPress={() => onSimulateCommand?.('NEXT_STEP', 'Próximo')}
                activeOpacity={0.7}
              >
                <Text style={styles.quickActionBtnText}>⏭ Avançar</Text>
              </TouchableOpacity>
            </View>

            {onToggleAutoSpeech && (
              <TouchableOpacity
                style={[
                  styles.autoSpeechBtn,
                  autoSpeechEnabled ? styles.autoSpeechBtnActive : styles.autoSpeechBtnInactive,
                ]}
                onPress={onToggleAutoSpeech}
                activeOpacity={0.8}
              >
                {autoSpeechEnabled ? (
                  <VolumeUpIcon size={13} color="#15803D" />
                ) : (
                  <VolumeMuteIcon size={13} color="#78716C" />
                )}
                <Text
                  style={[
                    styles.autoSpeechBtnText,
                    { color: autoSpeechEnabled ? '#15803D' : '#78716C' },
                  ]}
                >
                  Voz Auto: {autoSpeechEnabled ? 'LIGADA' : 'DESLIGADA'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* Ponte Nativa e Web do Microfone */}
      <VoiceRecognitionBridge
        ref={bridgeRef}
        onMessage={onBridgeMessage}
        active={active}
      />

      {/* Modal de Lista de Comandos */}
      <VoiceCommandCheatSheetModal
        visible={showCheatSheet}
        onClose={() => setShowCheatSheet(false)}
        onSimulateCommand={onSimulateCommand}
      />
    </>
  );
};

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    bottom: 90,
    left: 14,
    zIndex: 999,
  },
  minimizedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    gap: 6,
  },
  minimizedPillActive: {
    backgroundColor: '#86EFAC',
  },
  minimizedPillInactive: {
    backgroundColor: '#FFFFFF',
  },
  minimizedText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#0C0A09',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  panelCard: {
    width: 175,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
    overflow: 'hidden',
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF9F2',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderBottomWidth: 1.5,
    borderColor: '#0C0A09',
  },
  headerStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  headerStatusText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#0C0A09',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerActionBtn: {
    width: 20,
    height: 20,
    borderRadius: 5,
    backgroundColor: '#F5F5F4',
    borderWidth: 1,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  minimizeArrow: {
    fontSize: 8,
    fontWeight: '900',
    color: '#0C0A09',
  },
  micBody: {
    backgroundColor: '#0C0A09',
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 2,
    elevation: 4,
  },
  micCircleBtnActive: {
    backgroundColor: '#22C55E',
  },
  micCircleBtnInactive: {
    backgroundColor: '#262626',
  },
  transcriptBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 6,
    maxWidth: '95%',
  },
  transcriptText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FED74C',
    fontStyle: 'italic',
  },
  micHintText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#A8A29E',
    marginTop: 6,
    textAlign: 'center',
  },
  quickActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 6,
    backgroundColor: '#F5F5F4',
    borderTopWidth: 1,
    borderColor: '#0C0A09',
    gap: 3,
  },
  quickActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FED74C',
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#0C0A09',
    gap: 2,
  },
  quickActionBtnText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#0C0A09',
  },
  autoSpeechBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
    borderTopWidth: 1,
    borderColor: '#E7E5E4',
  },
  autoSpeechBtnActive: {
    backgroundColor: '#DCFCE7',
  },
  autoSpeechBtnInactive: {
    backgroundColor: '#FFFFFF',
  },
  autoSpeechBtnText: {
    fontSize: 8,
    fontWeight: '900',
  },
});

export default VoiceControlWidget;
