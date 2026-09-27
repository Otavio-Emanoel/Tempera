import React, { forwardRef } from 'react';
import { Platform } from 'react-native';
import type { VoiceBridgeMessage } from './types';

export interface VoiceRecognitionBridgeRef {
  startListening: () => void;
  stopListening: () => void;
  speakText: (text: string, rate?: number, pitch?: number) => void;
  stopSpeaking: () => void;
  simulateVoiceCommand: (command: string, customText?: string) => void;
}

export interface VoiceRecognitionBridgeProps {
  onMessage: (msg: VoiceBridgeMessage) => void;
  active?: boolean;
}

let Impl: React.ForwardRefExoticComponent<
  VoiceRecognitionBridgeProps & React.RefAttributes<VoiceRecognitionBridgeRef>
>;

if (Platform.OS === 'web') {
  Impl = require('./VoiceRecognitionBridge.web').VoiceRecognitionBridge;
} else {
  Impl = require('./VoiceRecognitionBridge.native').VoiceRecognitionBridge;
}

export const VoiceRecognitionBridge = forwardRef<VoiceRecognitionBridgeRef, VoiceRecognitionBridgeProps>(
  (props, ref) => {
    return <Impl {...props} ref={ref} />;
  }
);

VoiceRecognitionBridge.displayName = 'VoiceRecognitionBridge';

export default VoiceRecognitionBridge;
