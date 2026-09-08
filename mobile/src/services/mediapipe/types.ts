export type GestureType = 'SWIPE_RIGHT' | 'SWIPE_LEFT' | 'OPEN_PALM';

export interface HandStatus {
  detected: boolean;
  x?: number;
  y?: number;
  confidence?: number;
}

export interface GestureEvent {
  type: GestureType;
  confidence: number;
  timestamp: number;
}

export type MediaPipeBridgeMessage =
  | { type: 'READY' }
  | { type: 'GESTURE'; gesture: GestureType; confidence: number }
  | { type: 'HAND_STATUS'; detected: boolean; x?: number; y?: number }
  | { type: 'ERROR'; error: string };

export interface MediaPipeGestureHookOptions {
  enabled?: boolean;
  onSwipeRight?: () => void;
  onSwipeLeft?: () => void;
  onOpenPalm?: () => void;
  cooldownMs?: number;
}
