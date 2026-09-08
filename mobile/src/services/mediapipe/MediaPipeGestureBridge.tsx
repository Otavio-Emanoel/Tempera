import React, { forwardRef } from 'react';
import { Platform } from 'react-native';
import type { MediaPipeBridgeMessage } from './types';

export interface MediaPipeGestureBridgeRef {
  simulateGesture: (gesture: string) => void;
}

export interface MediaPipeGestureBridgeProps {
  onMessage: (msg: MediaPipeBridgeMessage) => void;
  active?: boolean;
}

let Impl: any;
if (Platform.OS === 'web') {
  Impl = require('./MediaPipeGestureBridge.web').MediaPipeGestureBridge;
} else {
  Impl = require('./MediaPipeGestureBridge.native').MediaPipeGestureBridge;
}

export const MediaPipeGestureBridge = forwardRef<MediaPipeGestureBridgeRef, MediaPipeGestureBridgeProps>(
  (props, ref) => {
    return <Impl ref={ref} {...props} />;
  }
);

MediaPipeGestureBridge.displayName = 'MediaPipeGestureBridge';

export default MediaPipeGestureBridge;
