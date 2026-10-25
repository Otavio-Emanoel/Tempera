import React, { useRef, useImperativeHandle, forwardRef, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { getVoiceHtml } from './voiceHtml';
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

export const VoiceRecognitionBridge = forwardRef<VoiceRecognitionBridgeRef, VoiceRecognitionBridgeProps>(
  ({ onMessage, active = true }, ref) => {
    const webViewRef = useRef<any>(null);
    const html = useMemo(() => getVoiceHtml(), []);

    useImperativeHandle(ref, () => ({
      startListening: () => {
        if (webViewRef.current) {
          webViewRef.current.injectJavaScript(`
            if (window.startListening) { window.startListening(); }
            true;
          `);
        }
      },
      stopListening: () => {
        if (webViewRef.current) {
          webViewRef.current.injectJavaScript(`
            if (window.stopListening) { window.stopListening(); }
            true;
          `);
        }
      },
      speakText: (text: string, rate = 1.0, pitch = 1.0) => {
        if (webViewRef.current) {
          const safeText = text.replace(/[`\\$"]/g, '\\$&');
          webViewRef.current.injectJavaScript(`
            if (window.speakText) { window.speakText("${safeText}", ${rate}, ${pitch}); }
            true;
          `);
        }
      },
      stopSpeaking: () => {
        if (webViewRef.current) {
          webViewRef.current.injectJavaScript(`
            if (window.stopSpeaking) { window.stopSpeaking(); }
            true;
          `);
        }
      },
      simulateVoiceCommand: (command: string, customText?: string) => {
        if (webViewRef.current) {
          const safeText = customText ? customText.replace(/[`\\$"]/g, '\\$&') : '';
          webViewRef.current.injectJavaScript(`
            if (window.simulateVoiceCommand) { window.simulateVoiceCommand("${command}", "${safeText}"); }
            true;
          `);
        }
      },
    }));

    const handleMessage = (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data) as VoiceBridgeMessage;
        onMessage(data);
      } catch (err) {
        // Formato não esperado
      }
    };

    if (!active) {
      return null;
    }

    return (
      <View style={styles.hiddenContainer} pointerEvents="none">
        <WebView
          ref={webViewRef as any}
          originWhitelist={['*']}
          source={{
            html,
            baseUrl: 'https://localhost',
          }}
          onMessage={handleMessage}
          style={styles.webView}
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          javaScriptEnabled
          domStorageEnabled
          mediaCapturePermissionGrantType="grant"
          onPermissionRequest={(event: any) => {
            try {
              if (event && typeof event.grant === 'function') {
                event.grant(event.resources || []);
              }
            } catch (_) {}
          }}
          mixedContentMode="compatibility"
          androidLayerType="hardware"
        />
      </View>
    );
  }
);

VoiceRecognitionBridge.displayName = 'VoiceRecognitionBridge';

const styles = StyleSheet.create({
  hiddenContainer: {
    width: 2,
    height: 2,
    opacity: 0.01,
    position: 'absolute',
    bottom: 0,
    right: 0,
    overflow: 'hidden',
  },
  webView: {
    width: 2,
    height: 2,
    backgroundColor: 'transparent',
  },
});

export default VoiceRecognitionBridge;
