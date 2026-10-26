import React, { useRef, useImperativeHandle, forwardRef, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { getMediaPipeHtml } from './mediaPipeHtml';
import type { MediaPipeBridgeMessage } from './types';

export interface MediaPipeGestureBridgeRef {
  simulateGesture: (gesture: string) => void;
}

export interface MediaPipeGestureBridgeProps {
  onMessage: (msg: MediaPipeBridgeMessage) => void;
  active?: boolean;
}

export const MediaPipeGestureBridge = forwardRef<MediaPipeGestureBridgeRef, MediaPipeGestureBridgeProps>(
  ({ onMessage, active = true }, ref) => {
    const webViewRef = useRef<any>(null);
    const html = useMemo(() => getMediaPipeHtml(), []);

    useImperativeHandle(ref, () => ({
      simulateGesture: (gesture: string) => {
        if (webViewRef.current) {
          webViewRef.current.injectJavaScript(`
            if (window.simulateGesture) {
              window.simulateGesture('${gesture}');
            }
            true;
          `);
        }
      },
    }));

    const handleMessage = (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data) as MediaPipeBridgeMessage;
        onMessage(data);
      } catch (err) {
        // Formato não esperado ou string bruta
      }
    };

    if (!active) {
      return null;
    }

    return (
      <View style={styles.container}>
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
          scrollEnabled={false}
          androidLayerType="hardware"
          mediaCapturePermissionGrantType="grant"
        />
      </View>
    );
  }
);

MediaPipeGestureBridge.displayName = 'MediaPipeGestureBridge';

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  webView: {
    width: '100%',
    height: '100%',
    backgroundColor: 'transparent',
  },
});

export default MediaPipeGestureBridge;
