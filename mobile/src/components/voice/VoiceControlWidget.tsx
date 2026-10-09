import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PanResponder,
  useWindowDimensions,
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

const PANEL_WIDTH = 158;
const PILL_WIDTH = 138;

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
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [minimized, setMinimized] = useState(false);
  const [showCheatSheet, setShowCheatSheet] = useState(false);

  // Animação de pulso das ondas sonoras
  const waveScale = useRef(new Animated.Value(1)).current;

  // Posição inicial: canto inferior esquerdo seguro
  const defaultX = 14;
  const defaultY = Math.max(80, screenHeight - 270);

  const pan = useRef(new Animated.ValueXY({ x: defaultX, y: defaultY })).current;
  const lastPos = useRef({ x: defaultX, y: defaultY });
  const isDragging = useRef(false);

  useEffect(() => {
    const curX = lastPos.current.x;
    const curY = lastPos.current.y;
    const w = minimized ? PILL_WIDTH : PANEL_WIDTH;
    const clampedX = Math.max(8, Math.min(screenWidth - w - 8, curX));
    const clampedY = Math.max(50, Math.min(screenHeight - 140, curY));
    lastPos.current = { x: clampedX, y: clampedY };
    pan.setValue({ x: clampedX, y: clampedY });
  }, [screenWidth, screenHeight, minimized]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 6 || Math.abs(gestureState.dy) > 6;
      },
      onPanResponderGrant: () => {
        isDragging.current = true;
        pan.setOffset({
          x: lastPos.current.x,
          y: lastPos.current.y,
        });
        pan.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event(
        [null, { dx: pan.x, dy: pan.y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: () => {
        isDragging.current = false;
        pan.flattenOffset();
        const curW = minimized ? PILL_WIDTH : PANEL_WIDTH;
        const curH = minimized ? 40 : 185;

        const curX = (pan.x as any)._value;
        const curY = (pan.y as any)._value;

        const clampedX = Math.max(8, Math.min(screenWidth - curW - 8, curX));
        const clampedY = Math.max(50, Math.min(screenHeight - curH - 70, curY));

        lastPos.current = { x: clampedX, y: clampedY };

        Animated.spring(pan, {
          toValue: { x: clampedX, y: clampedY },
          useNativeDriver: false,
          bounciness: 4,
          speed: 14,
        }).start();
      },
      onPanResponderTerminate: () => {
        isDragging.current = false;
        pan.flattenOffset();
      },
    })
  ).current;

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
      <Animated.View
        style={[
          styles.floatingContainer,
          {
            transform: pan.getTranslateTransform(),
          },
        ]}
        {...panResponder.panHandlers}
        pointerEvents="box-none"
      >
        {minimized ? (
          // Estado Minimizado: Pílula Compacta e Arrastável
          <TouchableOpacity
            style={[
              styles.minimizedPill,
              isListening ? styles.minimizedPillActive : styles.minimizedPillInactive,
            ]}
            onPress={() => {
              if (!isDragging.current) {
                setMinimized(false);
              }
            }}
            activeOpacity={0.85}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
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
            <Text style={styles.minimizedText} numberOfLines={1}>
              {isListening ? 'Voz Ativa' : 'Voz Mutada'}
            </Text>
            <View style={styles.expandTag}>
              <Text style={styles.expandHint}>▲</Text>
            </View>
          </TouchableOpacity>
        ) : (
          // Estado Expandido: Painel Compacto, Móvel e Neobrutalista
          <View style={styles.panelCard}>
            {/* Alça visual de Arraste (Drag Handle) */}
            <View style={styles.dragBarContainer}>
              <View style={styles.dragBarPill} />
            </View>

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
                    ? '🔊 FALANDO'
                    : isListening
                    ? '🎤 OUVINDO'
                    : 'MIC MUTADO'}
                </Text>
              </View>

              <View style={styles.headerActions}>
                <TouchableOpacity
                  style={styles.headerActionBtn}
                  onPress={() => setShowCheatSheet(true)}
                  activeOpacity={0.7}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                >
                  <HelpCircleIcon size={12} color="#0C0A09" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.headerActionBtn}
                  onPress={() => setMinimized(true)}
                  activeOpacity={0.7}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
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
                    <MicrophoneIcon size={20} color="#0C0A09" />
                  ) : (
                    <MicrophoneOffIcon size={20} color="#FFFFFF" />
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
                <Text style={styles.micHintText} numberOfLines={1}>
                  {isListening ? 'Fale "Próximo" ou "Voltar"' : 'Toque no microfone'}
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
                <Text style={styles.quickActionBtnText}>⏮ Volta</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.quickActionBtn, { backgroundColor: '#BFDBFE' }]}
                onPress={onRepeatInstruction}
                activeOpacity={0.7}
              >
                <RotateCcwIcon size={10} color="#0C0A09" />
                <Text style={styles.quickActionBtnText}>Ouvir</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionBtn}
                onPress={() => onSimulateCommand?.('NEXT_STEP', 'Próximo')}
                activeOpacity={0.7}
              >
                <Text style={styles.quickActionBtnText}>⏭ Avança</Text>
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
                  <VolumeUpIcon size={11} color="#15803D" />
                ) : (
                  <VolumeMuteIcon size={11} color="#78716C" />
                )}
                <Text
                  style={[
                    styles.autoSpeechBtnText,
                    { color: autoSpeechEnabled ? '#15803D' : '#78716C' },
                  ]}
                >
                  Voz Auto: {autoSpeechEnabled ? 'ON' : 'OFF'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </Animated.View>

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
    top: 0,
    left: 0,
    zIndex: 9998,
    elevation: 9,
  },
  minimizedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
    gap: 5,
    maxWidth: PILL_WIDTH,
  },
  minimizedPillActive: {
    backgroundColor: '#86EFAC',
  },
  minimizedPillInactive: {
    backgroundColor: '#FFFFFF',
  },
  minimizedText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
    flexShrink: 1,
  },
  expandTag: {
    backgroundColor: '#FED74C',
    borderRadius: 10,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: '#0C0A09',
    marginLeft: 2,
  },
  expandHint: {
    fontSize: 9,
    fontWeight: '900',
    color: '#0C0A09',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  panelCard: {
    width: PANEL_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
    overflow: 'hidden',
  },
  dragBarContainer: {
    backgroundColor: '#FFF9F2',
    alignItems: 'center',
    paddingTop: 4,
    paddingBottom: 2,
  },
  dragBarPill: {
    width: 28,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: '#D6D3D1',
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF9F2',
    paddingHorizontal: 7,
    paddingBottom: 5,
    borderBottomWidth: 1.5,
    borderColor: '#0C0A09',
  },
  headerStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  headerStatusText: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#0C0A09',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  headerActionBtn: {
    width: 19,
    height: 19,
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
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1.8,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 0.4,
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
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 5,
    marginTop: 5,
    maxWidth: '95%',
  },
  transcriptText: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#FED74C',
    fontStyle: 'italic',
  },
  micHintText: {
    fontSize: 7.5,
    fontWeight: '700',
    color: '#A8A29E',
    marginTop: 4,
    textAlign: 'center',
  },
  quickActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 4,
    backgroundColor: '#F5F5F4',
    borderTopWidth: 1,
    borderColor: '#0C0A09',
    gap: 2,
  },
  quickActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FED74C',
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#0C0A09',
    gap: 2,
  },
  quickActionBtnText: {
    fontSize: 7.5,
    fontWeight: '900',
    color: '#0C0A09',
  },
  autoSpeechBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 3,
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
    fontSize: 7.5,
    fontWeight: '900',
  },
});

export default VoiceControlWidget;
