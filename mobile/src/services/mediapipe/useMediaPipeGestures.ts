import { useState, useRef, useCallback, useEffect } from 'react';
import { Platform } from 'react-native';
import { Camera } from 'expo-camera';
import type {
  GestureType,
  HandStatus,
  MediaPipeBridgeMessage,
  MediaPipeGestureHookOptions,
} from './types';
import type { MediaPipeGestureBridgeRef } from './MediaPipeGestureBridge';
import { sanitizeErrorMessage } from '../../utils/friendlyError';

export function useMediaPipeGestures(options: MediaPipeGestureHookOptions = {}) {
  const {
    enabled = true,
    onThumbsUp,
    onThumbsDown,
    onOpenPalm,
    onSwipeRight,
    onSwipeLeft,
    cooldownMs = 1000,
  } = options;

  const [isReady, setIsReady] = useState(false);
  const [handStatus, setHandStatus] = useState<HandStatus>({ detected: false });
  const [lastGesture, setLastGesture] = useState<GestureType | null>(null);
  const [lastGestureTimestamp, setLastGestureTimestamp] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const bridgeRef = useRef<MediaPipeGestureBridgeRef>(null);
  const lastActionTimeRef = useRef<number>(0);

  // Solicitar permissão nativa da câmera no dispositivo ao habilitar
  useEffect(() => {
    if (enabled && Platform.OS !== 'web') {
      (async () => {
        try {
          if (Camera && Camera.requestCameraPermissionsAsync) {
            const { status } = await Camera.requestCameraPermissionsAsync();
            if (status !== 'granted') {
              setError('Permissão de câmera não concedida no dispositivo.');
            }
          }
        } catch (e) {
          // Ignora se não suportado no ambiente
        }
      })();
    }
  }, [enabled]);

  // Limpeza de estado de sensores ao desmontar
  useEffect(() => {
    return () => {
      setHandStatus({ detected: false });
      setLastGesture(null);
    };
  }, []);

  const handleGestureDetected = useCallback(
    (gesture: GestureType) => {
      if (!enabled) return;

      const now = Date.now();
      if (now - lastActionTimeRef.current < cooldownMs) {
        return;
      }
      lastActionTimeRef.current = now;

      setLastGesture(gesture);
      setLastGestureTimestamp(now);

      if (gesture === 'THUMBS_UP' || gesture === 'SWIPE_RIGHT') {
        onThumbsUp?.();
        onSwipeRight?.();
      } else if (gesture === 'THUMBS_DOWN' || gesture === 'SWIPE_LEFT') {
        onThumbsDown?.();
        onSwipeLeft?.();
      } else if (gesture === 'OPEN_PALM') {
        onOpenPalm?.();
      }
    },
    [enabled, cooldownMs, onThumbsUp, onThumbsDown, onOpenPalm, onSwipeRight, onSwipeLeft]
  );

  const handleBridgeMessage = useCallback(
    (msg: MediaPipeBridgeMessage) => {
      switch (msg.type) {
        case 'READY':
          setIsReady(true);
          setError(null);
          break;
        case 'HAND_STATUS':
          setHandStatus({
            detected: msg.detected,
            pose: msg.pose as any,
            x: msg.x,
            y: msg.y,
          });
          break;
        case 'GESTURE':
          handleGestureDetected(msg.gesture);
          break;
        case 'ERROR':
          setError(sanitizeErrorMessage(msg.error, 'Não foi possível ativar a câmera agora.'));
          break;
      }
    },
    [handleGestureDetected]
  );

  const triggerSimulatedGesture = useCallback(
    (gesture: GestureType) => {
      bridgeRef.current?.simulateGesture(gesture);
      handleGestureDetected(gesture);
    },
    [handleGestureDetected]
  );

  return {
    isReady,
    handStatus,
    lastGesture,
    lastGestureTimestamp,
    error,
    bridgeRef,
    handleBridgeMessage,
    triggerSimulatedGesture,
  };
}

export default useMediaPipeGestures;
