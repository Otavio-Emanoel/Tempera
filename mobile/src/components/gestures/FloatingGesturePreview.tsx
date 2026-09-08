import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import {
  HandGestureIcon,
  CloseIcon,
  ArrowRightIcon,
  RefreshIcon,
} from '../common/VectorIcons';
import { MediaPipeGestureBridge, MediaPipeGestureBridgeRef } from '../../services/mediapipe/MediaPipeGestureBridge';
import type { HandStatus, MediaPipeBridgeMessage, GestureType } from '../../services/mediapipe/types';

interface FloatingGesturePreviewProps {
  active: boolean;
  handStatus: HandStatus;
  isReady: boolean;
  onBridgeMessage: (msg: MediaPipeBridgeMessage) => void;
  onSimulateGesture?: (gesture: GestureType) => void;
  bridgeRef?: React.RefObject<MediaPipeGestureBridgeRef | null>;
  onToggleActive?: () => void;
}

export const FloatingGesturePreview: React.FC<FloatingGesturePreviewProps> = ({
  active,
  handStatus,
  isReady,
  onBridgeMessage,
  onSimulateGesture,
  bridgeRef,
  onToggleActive,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [showSimControls, setShowSimControls] = useState(true);

  if (!active) {
    return null;
  }

  return (
    <View style={styles.floatingContainer} pointerEvents="box-none">
      {minimized ? (
        // Estado Minimizado: Pill Flutuante Compacta
        <TouchableOpacity
          style={styles.minimizedPill}
          onPress={() => setMinimized(false)}
          activeOpacity={0.8}
        >
          <View
            style={[
              styles.statusDot,
              { backgroundColor: handStatus.detected ? '#22C55E' : '#FED74C' },
            ]}
          />
          <HandGestureIcon size={16} color="#0C0A09" />
          <Text style={styles.minimizedText}>
            {handStatus.detected ? 'Mão Detectada' : 'Hands-Free Ativo'}
          </Text>
          <Text style={styles.expandHint}>▲</Text>
        </TouchableOpacity>
      ) : (
        // Estado Expandido: Janela de Câmera com Detecção em Tempo Real
        <View style={styles.expandedWindow}>
          {/* Barra Superior da Janelinha */}
          <View style={styles.windowHeader}>
            <View style={styles.headerTitleGroup}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: handStatus.detected ? '#22C55E' : '#FED74C' },
                ]}
              />
              <Text style={styles.windowTitle}>
                {handStatus.pose === 'THUMBS_UP'
                  ? '👍 JOINHA'
                  : handStatus.pose === 'THUMBS_DOWN'
                  ? '👎 DESLIKE'
                  : handStatus.pose === 'OPEN_PALM'
                  ? '✋ PALMA'
                  : handStatus.pose === 'FIST'
                  ? '✊ MÃO FECHADA'
                  : handStatus.detected
                  ? 'MÃO DETECTADA'
                  : isReady
                  ? 'PROCURANDO MÃO'
                  : 'CARREGANDO'}
              </Text>
            </View>

            <View style={styles.headerActionGroup}>
              {/* Botão para mostrar/ocultar simulador */}
              <TouchableOpacity
                style={styles.headerBtn}
                onPress={() => setShowSimControls((prev) => !prev)}
                activeOpacity={0.7}
              >
                <Text style={styles.headerBtnText}>{showSimControls ? 'Auto' : 'Testar'}</Text>
              </TouchableOpacity>

              {/* Botão Minimizar */}
              <TouchableOpacity
                style={styles.headerBtn}
                onPress={() => setMinimized(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.headerBtnText}>▼</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Área do Stream do MediaPipe */}
          <View style={styles.videoArea}>
            <MediaPipeGestureBridge
              ref={bridgeRef as any}
              onMessage={onBridgeMessage}
              active={active}
            />
          </View>

          {/* Controles de Simulação / Acessibilidade (Opcional) */}
          {showSimControls && (
            <View style={styles.simControlsRow}>
              <TouchableOpacity
                style={styles.simBtn}
                onPress={() => onSimulateGesture?.('THUMBS_DOWN')}
                activeOpacity={0.7}
              >
                <Text style={styles.simBtnText}>👎 Voltar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.simBtn, styles.simBtnPalm]}
                onPress={() => onSimulateGesture?.('OPEN_PALM')}
                activeOpacity={0.7}
              >
                <Text style={styles.simBtnText}>✋ Timer</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.simBtn}
                onPress={() => onSimulateGesture?.('THUMBS_UP')}
                activeOpacity={0.7}
              >
                <Text style={styles.simBtnText}>👍 Avançar</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Dica Compacta de Instrução */}
          <View style={styles.tipBar}>
            <Text style={styles.tipBarText}>
              👍 Joinha (Avançar) • 👎 Deslike (Voltar) • ✋ Palma (Timer)
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    bottom: 95,
    right: 16,
    zIndex: 999,
  },
  minimizedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2.5, height: 2.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
    gap: 6,
  },
  minimizedText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  expandHint: {
    fontSize: 10,
    fontWeight: '900',
    color: '#78716C',
    marginLeft: 2,
  },
  expandedWindow: {
    width: 170,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3.5, height: 3.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
    overflow: 'hidden',
  },
  windowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF9F2',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderBottomWidth: 1.5,
    borderBottomColor: '#0C0A09',
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  windowTitle: {
    fontSize: 9,
    fontWeight: '900',
    color: '#0C0A09',
    letterSpacing: 0.2,
  },
  headerActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerBtn: {
    backgroundColor: '#F5F5F4',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#0C0A09',
  },
  headerBtnText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#0C0A09',
  },
  videoArea: {
    width: 165,
    height: 124,
    backgroundColor: '#0C0A09',
  },
  simControlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 4,
    backgroundColor: '#F5F5F4',
    borderTopWidth: 1,
    borderTopColor: '#0C0A09',
    gap: 2,
  },
  simBtn: {
    flex: 1,
    backgroundColor: '#FED74C',
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#0C0A09',
    alignItems: 'center',
  },
  simBtnPalm: {
    backgroundColor: '#FDBA74',
  },
  simBtnText: {
    fontSize: 8,
    fontWeight: '800',
    color: '#0C0A09',
  },
  tipBar: {
    backgroundColor: '#FFF9F2',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderTopWidth: 1,
    borderTopColor: '#E7E5E4',
    alignItems: 'center',
  },
  tipBarText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#78716C',
    textAlign: 'center',
  },
});

export default FloatingGesturePreview;
