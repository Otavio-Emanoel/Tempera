export type VoiceCommandType =
  | 'NEXT_STEP'
  | 'PREV_STEP'
  | 'REPEAT_STEP'
  | 'TOGGLE_TIMER'
  | 'START_TIMER'
  | 'PAUSE_TIMER'
  | 'READ_INGREDIENTS'
  | 'FINISH_RECIPE'
  | 'HELP'
  | 'ASK_AI'
  | 'ADD_INGREDIENT'
  | 'GENERATE_RECIPE'
  | 'UNKNOWN';

export interface VoiceCommandMatch {
  type: VoiceCommandType;
  transcript: string;
  confidence: number;
  rawText: string;
  query?: string;
  ingredientPayload?: string;
}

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
  onHelp?: () => void;
  onAskAi?: (query: string, command: VoiceCommandMatch) => void;
  onAddIngredient?: (ingredient: string, command: VoiceCommandMatch) => void;
  onGenerateRecipe?: (command: VoiceCommandMatch) => void;
  onTranscriptChange?: (text: string) => void;
  onError?: (error: string) => void;
}

export interface SpeechSynthesisOptions {
  lang?: string;
  pitch?: number;
  rate?: number;
  volume?: number;
}
