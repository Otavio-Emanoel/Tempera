export type VoiceCommandType =
  | 'NEXT_STEP'
  | 'PREV_STEP'
  | 'REPEAT_STEP'
  | 'TOGGLE_TIMER'
  | 'START_TIMER'
  | 'PAUSE_TIMER'
  | 'READ_INGREDIENTS'
  | 'FINISH_RECIPE'
  | 'ASK_CHEF_NANO'
  | 'HELP'
  | 'UNKNOWN';

export interface VoiceCommandMatch {
  type: VoiceCommandType;
  transcript: string;
  confidence: number;
  rawText: string;
}

export type VoiceBridgeMessage =
  | { type: 'VOICE_READY'; supported?: boolean }
  | { type: 'VOICE_COMMAND'; command: VoiceCommandType; transcript: string; confidence: number }
  | { type: 'VOICE_TRANSCRIPT'; text: string; isFinal: boolean }
  | { type: 'VOICE_LISTENING_STATE'; isListening: boolean }
  | { type: 'VOICE_SPEAKING_STATE'; isSpeaking: boolean }
  | { type: 'VOICE_PROCESSING'; isProcessing: boolean }
  | { type: 'VOICE_ERROR'; error: string };

export interface VoiceControlOptions {
  enabled?: boolean;
  language?: string;
  continuous?: boolean;
  onCommand?: (command: VoiceCommandMatch) => void;
  onNextStep?: () => void;
  onPrevStep?: () => void;
  onRepeatStep?: () => void;
  onToggleTimer?: () => void;
  onStartTimer?: () => void;
  onPauseTimer?: () => void;
  onReadIngredients?: () => void;
  onFinishRecipe?: () => void;
  onAskChefNano?: (transcript?: string) => void;
  onHelp?: () => void;
  onTranscriptChange?: (text: string, isFinal?: boolean) => void;
  onError?: (error: string) => void;
}

export interface SpeechSynthesisOptions {
  lang?: string;
  pitch?: number;
  rate?: number;
  volume?: number;
}
