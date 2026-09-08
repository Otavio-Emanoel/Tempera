export type GestureType =
  | 'THUMBS_UP'
  | 'THUMBS_DOWN'
  | 'OPEN_PALM'
  | 'SWIPE_RIGHT'
  | 'SWIPE_LEFT';

export interface HandStatus {
  detected: boolean;
  pose?: 'THUMBS_UP' | 'THUMBS_DOWN' | 'OPEN_PALM' | 'FIST' | 'NEUTRAL';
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
  | { type: 'HAND_STATUS'; detected: boolean; pose?: string; x?: number; y?: number }
  | { type: 'ERROR'; error: string };

export interface MediaPipeGestureHookOptions {
  enabled?: boolean;
  onThumbsUp?: () => void;
  onThumbsDown?: () => void;
  onOpenPalm?: () => void;
  // Compatibilidade com callbacks de navegação
  onSwipeRight?: () => void;
  onSwipeLeft?: () => void;
  cooldownMs?: number;
}
