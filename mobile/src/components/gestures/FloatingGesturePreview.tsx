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
import { HandGestureIcon } from '../common/VectorIcons';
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

const WINDOW_WIDTH = 164;
const PILL_WIDTH = 148;

export const FloatingGesturePreview: React.FC<FloatingGesturePreviewProps> = ({
  active,
  handStatus,
  isReady,
  onBridgeMessage,
  onSimulateGesture,
  bridgeRef,
  onToggleActive,
}) => {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [minimized, setMinimized] = useState(false);
  const [showSimControls, setShowSimControls] = useState(false);

  // Posição inicial: canto inferior direito seguro
  const defaultX = Math.max(10, screenWidth - WINDOW_WIDTH - 16);
  const defaultY = Math.max(80, screenHeight - 270);

  const pan = useRef(new Animated.ValueXY({ x: defaultX, y: defaultY })).current;
  const lastPos = useRef({ x: defaultX, y: defaultY });
  const isDragging = useRef(false);

  // Recalibrar se mudar a orientação da tela
  useEffect(() => {
    const curX = lastPos.current.x;
    const curY = lastPos.current.y;
    const w = minimized ? PILL_WIDTH : WINDOW_WIDTH;
    const clampedX = Math.max(8, Math.min(screenWidth - w - 8, curX));
    const clampedY = Math.max(50, Math.min(screenHeight - 140, curY));
    lastPos.current = { x: clampedX, y: clampedY };
    pan.setValue({ x: clampedX, y: clampedY });
  }, [screenWidth, screenHeight, minimized]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Ativa o arraste somente se o movimento for significativo (> 6px)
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
        const curW = minimized ? PILL_WIDTH : WINDOW_WIDTH;
        const curH = minimized ? 40 : (showSimControls ? 200 : 160);

        const curX = (pan.x as any)._value;
        const curY = (pan.y as any)._value;

        // Limites nas bordas da tela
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

  if (!active) {
    return null;
  }

  return (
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
          style={styles.minimizedPill}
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
              { backgroundColor: handStatus.detected ? '#22C55E' : '#FED74C' },
            ]}
          />
          <HandGestureIcon size={14} color="#0C0A09" />
          <Text style={styles.minimizedText} numberOfLines={1}>
            {handStatus.detected ? 'Mão Detectada' : 'Câmera Ativa'}
          </Text>
          <View style={styles.expandTag}>
            <Text style={styles.expandHint}>▲</Text>
          </View>
        </TouchableOpacity>
      ) : (
        // Estado Expandido: Janela Flutuante com Câmera e Detecção
        <View style={styles.expandedWindow}>
          {/* Alça visual de Arraste (Drag Handle) */}
          <View style={styles.dragBarContainer}>
            <View style={styles.dragBarPill} />
          </View>

          {/* Barra Superior da Janelinha */}
          <View style={styles.windowHeader}>
            <View style={styles.headerTitleGroup}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: handStatus.detected ? '#22C55E' : '#FED74C' },
                ]}
              />
              <Text style={styles.windowTitle} numberOfLines={1}>
                {handStatus.pose === 'THUMBS_UP'
                  ? '👍 JOINHA'
                  : handStatus.pose === 'THUMBS_DOWN'
                  ? '👎 DESLIKE'
                  : handStatus.pose === 'OPEN_PALM'
                  ? '✋ PALMA'
                  : handStatus.pose === 'FIST'
                  ? '✊ FECHADA'
                  : handStatus.detected
                  ? 'MÃO ATIVA'
                  : isReady
                  ? 'BUSCANDO MÃO'
                  : 'CARREGANDO'}
              </Text>
            </View>

            <View style={styles.headerActionGroup}>
              {/* Botão para mostrar/ocultar simulação rápida */}
              <TouchableOpacity
                style={[styles.headerBtn, showSimControls && styles.headerBtnActive]}
                onPress={() => setShowSimControls((prev) => !prev)}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              >
                <Text style={styles.headerBtnText}>{showSimControls ? 'Auto' : 'Testar'}</Text>
              </TouchableOpacity>

              {/* Botão Minimizar */}
              <TouchableOpacity
                style={styles.headerBtn}
                onPress={() => setMinimized(true)}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              >
                <Text style={styles.headerBtnText}>▼</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Área do Stream do MediaPipe com aspect-ratio proporcional */}
          <View style={styles.videoArea}>
            <MediaPipeGestureBridge
              ref={bridgeRef as any}
              onMessage={onBridgeMessage}
              active={active}
            />
          </View>

          {/* Controles Opcionais de Simulação (Testes / Demonstração) */}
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
              Arraste para mover • 👍 Avança • 👎 Volta
            </Text>
          </View>
        </View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 9999,
    elevation: 10,
  },
  minimizedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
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
    gap: 6,
    maxWidth: PILL_WIDTH,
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
  expandedWindow: {
    width: WINDOW_WIDTH,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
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
  windowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF9F2',
    paddingHorizontal: 7,
    paddingBottom: 5,
    borderBottomWidth: 1.5,
    borderBottomColor: '#0C0A09',
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  windowTitle: {
    fontSize: 9,
    fontWeight: '900',
    color: '#0C0A09',
    letterSpacing: 0.1,
  },
  headerActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  headerBtn: {
    backgroundColor: '#F5F5F4',
    paddingVertical: 2,
    paddingHorizontal: 5,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#0C0A09',
  },
  headerBtnActive: {
    backgroundColor: '#FED74C',
  },
  headerBtnText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#0C0A09',
  },
  videoArea: {
    width: WINDOW_WIDTH - 5,
    height: 120,
    backgroundColor: '#0C0A09',
    alignSelf: 'center',
  },
  simControlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 3,
    backgroundColor: '#F5F5F4',
    borderTopWidth: 1,
    borderTopColor: '#0C0A09',
    gap: 2,
  },
  simBtn: {
    flex: 1,
    backgroundColor: '#FED74C',
    paddingVertical: 3,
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
    paddingVertical: 3,
    paddingHorizontal: 4,
    borderTopWidth: 1,
    borderTopColor: '#E7E5E4',
    alignItems: 'center',
  },
  tipBarText: {
    fontSize: 7.5,
    fontWeight: '700',
    color: '#78716C',
    textAlign: 'center',
  },
});

export default FloatingGesturePreview;
