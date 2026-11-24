import { useState, useRef, useCallback } from 'react';
import { sanitizeErrorMessage } from '../../utils/friendlyError';
import type {
  GestureType,
  HandStatus,
  MediaPipeBridgeMessage,
  MediaPipeGestureHookOptions,
} from './types';

export interface MediaPipeGestureBridgeRef {
  simulateGesture: (gesture: string) => void;
}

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

  const bridgeRef = useRef<MediaPipeGestureBridgeRef | null>(null);
  const lastActionTimeRef = useRef<number>(0);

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
            pose: msg.pose as HandStatus['pose'],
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
