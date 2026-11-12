import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { theme } from '../../constants/theme';
import { CloseIcon, PlayIcon } from './VectorIcons';
import { resolveMediaUrl } from '../../utils/mediaUrl';

export interface RecipeVideoModalProps {
  visible: boolean;
  videoUrl: string | null;
  title?: string;
  onClose: () => void;
}

/**
 * Extrai ID de vídeo do YouTube (watch, youtu.be, shorts, embed) se aplicável.
 */
export function extractYouTubeVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('youtu.be')) {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
    }
    if (host.includes('youtube.com')) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[A-Za-z0-9_-]{6,20}$/.test(vParam)) return vParam;

      const segments = parsed.pathname.split('/').filter(Boolean);
      const embedIdx = segments.findIndex((s) => s === 'shorts' || s === 'embed');
      if (embedIdx !== -1 && segments[embedIdx + 1]) {
        const id = segments[embedIdx + 1];
        return /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Player de vídeo in-app com estética Neo-Brutalista para reprodução de vídeos
 * de receitas e demonstrações por passo sem sair do aplicativo.
 */
export const RecipeVideoModal: React.FC<RecipeVideoModalProps> = ({
  visible,
  videoUrl,
  title = 'Vídeo do Preparo',
  onClose,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasPlaybackError, setHasPlaybackError] = useState(false);

  const resolvedUrl = useMemo(() => resolveMediaUrl(videoUrl), [videoUrl]);
  const youtubeId = useMemo(
    () => (resolvedUrl ? extractYouTubeVideoId(resolvedUrl) : null),
    [resolvedUrl]
  );

  const playerHtml = useMemo(() => {
    if (!resolvedUrl) return '';
    if (youtubeId) {
      const embedUrl = `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&playsinline=1&rel=0`;
      return `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
    <style>
      html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #0C0A09; overflow: hidden; }
      iframe { width: 100%; height: 100%; border: 0; }
    </style>
  </head>
  <body>
    <iframe src=${JSON.stringify(embedUrl)} allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>
  </body>
</html>`;
    }

    return `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
    <style>
      html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #0C0A09; display: flex; align-items: center; justify-content: center; overflow: hidden; font-family: sans-serif; }
      video { width: 100%; height: 100%; object-fit: contain; background: #000; }
      #err { display: none; color: #FED74C; text-align: center; padding: 16px; font-weight: bold; font-size: 14px; }
    </style>
  </head>
  <body>
    <video id="vid" controls autoplay playsinline preload="metadata" src=${JSON.stringify(resolvedUrl)}></video>
    <div id="err">Não foi possível reproduzir este formato diretamente. Tente abrir externamente abaixo.</div>
    <script>
      var vid = document.getElementById('vid');
      vid.addEventListener('error', function() {
        vid.style.display = 'none';
        document.getElementById('err').style.display = 'block';
        window.ReactNativeWebView && window.ReactNativeWebView.postMessage('VIDEO_ERROR');
      });
      vid.addEventListener('canplay', function() {
        window.ReactNativeWebView && window.ReactNativeWebView.postMessage('VIDEO_READY');
      });
    </script>
  </body>
</html>`;
  }, [resolvedUrl, youtubeId]);

  if (!visible || !resolvedUrl) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          {/* Cabeçalho */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={styles.badgeIcon}>
                <PlayIcon size={12} color="#0C0A09" />
              </View>
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Fechar player de vídeo"
            >
              <CloseIcon size={16} color="#0C0A09" />
            </TouchableOpacity>
          </View>

          {/* Área de reprodução */}
          <View style={styles.videoFrame}>
            <WebView
              key={resolvedUrl}
              source={{ html: playerHtml }}
              style={styles.webView}
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              javaScriptEnabled
              domStorageEnabled
              originWhitelist={['*']}
              onLoadStart={() => {
                setIsLoading(true);
                setHasPlaybackError(false);
              }}
              onLoadEnd={() => setIsLoading(false)}
              onMessage={(evt) => {
                if (evt.nativeEvent.data === 'VIDEO_READY') {
                  setIsLoading(false);
                } else if (evt.nativeEvent.data === 'VIDEO_ERROR') {
                  setIsLoading(false);
                  setHasPlaybackError(true);
                }
              }}
            />

            {isLoading && (
              <View style={styles.loadingOverlay} pointerEvents="none">
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text style={styles.loadingText}>Carregando vídeo...</Text>
              </View>
            )}
          </View>

          {/* Rodapé com fallback externo */}
          <View style={styles.footer}>
            <Text style={styles.footerHint} numberOfLines={1}>
              {hasPlaybackError
                ? 'Falha na reprodução embutida.'
                : 'Reprodução integrada Tempera'}
            </Text>
            <TouchableOpacity
              style={styles.externalBtn}
              onPress={() => Linking.openURL(resolvedUrl).catch(() => {})}
              activeOpacity={0.8}
            >
              <Text style={styles.externalBtnText}>Abrir no Navegador</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 9, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: theme.colors.blackContour,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FFF9F2',
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.blackContour,
    gap: 10,
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badgeIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontSize: 14,
    fontWeight: '900',
    color: theme.colors.blackContour,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoFrame: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#0C0A09',
    position: 'relative',
  },
  webView: {
    flex: 1,
    backgroundColor: '#0C0A09',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(12, 10, 9, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 2,
    borderTopColor: theme.colors.blackContour,
    gap: 8,
  },
  footerHint: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: '#57534E',
  },
  externalBtn: {
    backgroundColor: theme.colors.background,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  externalBtnText: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.blackContour,
  },
});

export default RecipeVideoModal;
