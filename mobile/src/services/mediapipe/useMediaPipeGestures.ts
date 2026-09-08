import { useState, useRef, useCallback } from 'react';
import type {
  GestureType,
  HandStatus,
  MediaPipeBridgeMessage,
  MediaPipeGestureHookOptions,
} from './types';
import type { MediaPipeGestureBridgeRef } from './MediaPipeGestureBridge';

export function useMediaPipeGestures(options: MediaPipeGestureHookOptions = {}) {
  const {
    enabled = true,
    onSwipeRight,
    onSwipeLeft,
    onOpenPalm,
    cooldownMs = 800,
  } = options;

  const [isReady, setIsReady] = useState(false);
  const [handStatus, setHandStatus] = useState<HandStatus>({ detected: false });
  const [lastGesture, setLastGesture] = useState<GestureType | null>(null);
  const [lastGestureTimestamp, setLastGestureTimestamp] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const bridgeRef = useRef<MediaPipeGestureBridgeRef>(null);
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

      if (gesture === 'SWIPE_RIGHT') {
        onSwipeRight?.();
      } else if (gesture === 'SWIPE_LEFT') {
        onSwipeLeft?.();
      } else if (gesture === 'OPEN_PALM') {
        onOpenPalm?.();
      }
    },
    [enabled, cooldownMs, onSwipeRight, onSwipeLeft, onOpenPalm]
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
            x: msg.x,
            y: msg.y,
          });
          break;
        case 'GESTURE':
          handleGestureDetected(msg.gesture);
          break;
        case 'ERROR':
          setError(msg.error);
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
