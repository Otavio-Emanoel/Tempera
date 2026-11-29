import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Pressable,
  Image,
  Platform,
} from 'react-native';
import { theme } from '../../constants/theme';
import {
  CloseIcon,
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
  VolumeMuteIcon,
  VolumeUpIcon,
} from './VectorIcons';
import { resolveMediaUrl } from '../../utils/mediaUrl';

export interface RecipeVideoModalProps {
  visible: boolean;
  videoUrl: string | null;
  title?: string;
  posterUrl?: string | null;
  onClose: () => void;
}

const SPEED_OPTIONS = [0.5, 1, 1.25, 1.5, 2] as const;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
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
 * Player de vídeo proprietário do Tempera com estética Neo-Brutalista:
 * sem controles nativos padrão do sistema, com barra interativa de progresso,
 * atalhos de -10s / +10s, velocidade (0.5x-2x), áudio e modo expandido.
 */
export const RecipeVideoModal: React.FC<RecipeVideoModalProps> = ({
  visible,
  videoUrl,
  title = 'Vídeo do Preparo',
  posterUrl,
  onClose,
}) => {
  const webViewRef = useRef<any>(null);
  const webVideoRef = useRef<any>(null);
  const skipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const NativeWebView = useMemo(() => {
    if (Platform.OS === 'web') return null;
    try {
      // Carrega sob demanda apenas no ambiente nativo para não quebrar Expo Web
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      return require('react-native-webview').WebView as React.ComponentType<any>;
    } catch {
      return null;
    }
  }, []);

  const [isLoading, setIsLoading] = useState(true);
  const [hasPlaybackError, setHasPlaybackError] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [seekBarWidth, setSeekBarWidth] = useState(1);
  const [isExpanded, setIsExpanded] = useState(false);
  const [skipBadge, setSkipBadge] = useState<'back' | 'forward' | null>(null);

  const resolvedUrl = useMemo(() => resolveMediaUrl(videoUrl), [videoUrl]);
  const resolvedPoster = useMemo(() => resolveMediaUrl(posterUrl), [posterUrl]);
  const youtubeId = useMemo(
    () => (resolvedUrl ? extractYouTubeVideoId(resolvedUrl) : null),
    [resolvedUrl]
  );

  useEffect(() => {
    setIsLoading(true);
    setHasPlaybackError(false);
    setIsPaused(false);
    setIsBuffering(false);
    setHasEnded(false);
    setIsMuted(false);
    setPlaybackRate(1);
    setCurrentTime(0);
    setDuration(0);
    setBufferedEnd(0);
  }, [resolvedUrl, visible]);

  useEffect(() => {
    return () => {
      if (skipTimerRef.current) clearTimeout(skipTimerRef.current);
    };
  }, []);

  const injectPlayerCommand = (jsSnippet: string) => {
    webViewRef.current?.injectJavaScript(`
      (function() {
        var v = document.getElementById('vid');
        if (!v) return;
        ${jsSnippet}
      })();
      true;
    `);
  };

  const handleTogglePlay = () => {
    if (hasPlaybackError) return;
    if (Platform.OS === 'web') {
      const vid = webVideoRef.current;
      if (!vid) return;
      if (vid.ended) {
        vid.currentTime = 0;
        vid.play?.();
      } else if (vid.paused) {
        vid.play?.();
      } else {
        vid.pause?.();
      }
      return;
    }
    injectPlayerCommand(`
      if (v.ended) { v.currentTime = 0; v.play(); }
      else if (v.paused) { v.play(); }
      else { v.pause(); }
    `);
  };

  const handleSeekBy = (delta: number) => {
    if (skipTimerRef.current) clearTimeout(skipTimerRef.current);
    setSkipBadge(delta < 0 ? 'back' : 'forward');
    skipTimerRef.current = setTimeout(() => setSkipBadge(null), 650);

    if (Platform.OS === 'web') {
      const vid = webVideoRef.current;
      if (!vid) return;
      const maxT = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : duration;
      vid.currentTime = Math.max(0, Math.min(maxT || 0, (vid.currentTime || 0) + delta));
      return;
    }

    injectPlayerCommand(`
      var maxT = isFinite(v.duration) && v.duration > 0 ? v.duration : ${duration};
      var nextT = Math.max(0, Math.min(maxT || 0, (v.currentTime || 0) + (${delta})));
      v.currentTime = nextT;
    `);
  };

  const handleSeekRatio = (ratio: number) => {
    const clamped = Math.max(0, Math.min(1, ratio));
    if (duration <= 0) return;
    const targetSec = clamped * duration;
    setCurrentTime(targetSec);
    if (Platform.OS === 'web') {
      if (webVideoRef.current) webVideoRef.current.currentTime = targetSec;
      return;
    }
    injectPlayerCommand(`v.currentTime = ${targetSec.toFixed(2)};`);
  };

  const handleCycleSpeed = () => {
    const currentIdx = SPEED_OPTIONS.indexOf(playbackRate as (typeof SPEED_OPTIONS)[number]);
    const nextRate = SPEED_OPTIONS[(currentIdx + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(nextRate);
    if (Platform.OS === 'web') {
      if (webVideoRef.current) webVideoRef.current.playbackRate = nextRate;
      return;
    }
    injectPlayerCommand(`v.playbackRate = ${nextRate};`);
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (Platform.OS === 'web') {
      if (webVideoRef.current) webVideoRef.current.muted = nextMuted;
      return;
    }
    injectPlayerCommand(`v.muted = ${nextMuted ? 'true' : 'false'};`);
  };

  const handleRetry = () => {
    setHasPlaybackError(false);
    setIsLoading(true);
    if (Platform.OS === 'web') {
      const vid = webVideoRef.current;
      if (vid) {
        vid.load?.();
        vid.play?.().catch(() => {});
      } else {
        setIsLoading(false);
      }
      return;
    }
    injectPlayerCommand(`
      var errEl = document.getElementById('err');
      if (errEl) errEl.style.display = 'none';
      v.style.display = 'block';
      v.load();
      v.play().catch(function(){});
    `);
  };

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
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <style>
      * { -webkit-tap-highlight-color: transparent; user-select: none; }
      html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #0C0A09; display: flex; align-items: center; justify-content: center; overflow: hidden; }
      video { width: 100%; height: 100%; object-fit: contain; background: #000; }
      video::-webkit-media-controls { display: none !important; }
    </style>
  </head>
  <body>
    <video id="vid" autoplay playsinline webkit-playsinline preload="metadata" disablepictureinpicture controlslist="nodownload noplaybackrate" src=${JSON.stringify(resolvedUrl)}></video>
    <script>
      var vid = document.getElementById('vid');
      function send(payload) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        }
      }
      function pushState() {
        var bEnd = 0;
        try {
          if (vid.buffered && vid.buffered.length > 0) {
            bEnd = vid.buffered.end(vid.buffered.length - 1);
          }
        } catch (e) {}
        send({
          type: 'STATE',
          currentTime: vid.currentTime || 0,
          duration: isFinite(vid.duration) ? vid.duration : 0,
          bufferedEnd: bEnd || 0,
          paused: Boolean(vid.paused),
          muted: Boolean(vid.muted),
          playbackRate: vid.playbackRate || 1,
          ended: Boolean(vid.ended)
        });
      }
      ['loadedmetadata', 'timeupdate', 'progress', 'play', 'pause', 'ended', 'volumechange', 'ratechange'].forEach(function(ev) {
        vid.addEventListener(ev, pushState);
      });
      vid.addEventListener('waiting', function() { send({ type: 'BUFFERING', value: true }); });
      vid.addEventListener('playing', function() { send({ type: 'BUFFERING', value: false }); pushState(); });
      vid.addEventListener('canplay', function() {
        send({ type: 'VIDEO_READY' });
        pushState();
      });
      vid.addEventListener('error', function() {
        send({ type: 'VIDEO_ERROR' });
      });
      vid.addEventListener('contextmenu', function(e) { e.preventDefault(); });
    </script>
  </body>
</html>`;
  }, [resolvedUrl, youtubeId]);

  if (!visible || !resolvedUrl) return null;

  const progressRatio = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;
  const bufferedRatio = duration > 0 ? Math.min(1, Math.max(0, bufferedEnd / duration)) : 0;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View testID="recipe-video-modal" style={[styles.backdrop, isExpanded && styles.backdropExpanded]}>
        <View style={[styles.card, isExpanded && styles.cardExpanded]}>
          {/* Cabeçalho Tempera Play */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={styles.brandBadge}>
                <PlayIcon size={10} color="#0C0A09" />
                <Text style={styles.brandBadgeText}>TEMPERA</Text>
              </View>
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
            </View>

            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.expandBtn}
                onPress={() => setIsExpanded((prev) => !prev)}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel={isExpanded ? 'Reduzir player' : 'Expandir player'}
              >
                <Text style={styles.expandBtnText}>{isExpanded ? 'Normal' : 'Expandir'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="recipe-video-close"
                style={styles.closeBtn}
                onPress={onClose}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Fechar player de vídeo"
              >
                <CloseIcon size={16} color="#0C0A09" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Área de reprodução */}
          <View style={[styles.videoFrame, isExpanded && styles.videoFrameExpanded]}>
            {Platform.OS === 'web' ? (
              youtubeId ? (
                <iframe
                  title={title}
                  src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&playsinline=1&rel=0`}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                  style={{ width: '100%', height: '100%', border: 0 }}
                  onLoad={() => setIsLoading(false)}
                  onError={() => {
                    setIsLoading(false);
                    setHasPlaybackError(true);
                  }}
                />
              ) : (
                <video
                  ref={webVideoRef}
                  src={resolvedUrl}
                  autoPlay
                  playsInline
                  preload="metadata"
                  style={{ width: '100%', height: '100%', objectFit: 'contain', backgroundColor: '#000' }}
                  onCanPlay={() => setIsLoading(false)}
                  onWaiting={() => setIsBuffering(true)}
                  onPlaying={() => {
                    setIsBuffering(false);
                    setIsPaused(false);
                  }}
                  onPause={() => setIsPaused(true)}
                  onEnded={() => setHasEnded(true)}
                  onTimeUpdate={(e) => {
                    const el = e.currentTarget;
                    setCurrentTime(el.currentTime || 0);
                    setDuration(Number.isFinite(el.duration) ? el.duration : 0);
                  }}
                  onError={() => {
                    setIsLoading(false);
                    setHasPlaybackError(true);
                  }}
                />
              )
            ) : NativeWebView ? (
              <NativeWebView
                ref={webViewRef}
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
                onMessage={(evt: { nativeEvent: { data: string } }) => {
                  const raw = evt.nativeEvent.data;
                  if (raw === 'VIDEO_READY') {
                    setIsLoading(false);
                    return;
                  }
                  if (raw === 'VIDEO_ERROR') {
                    setIsLoading(false);
                    setHasPlaybackError(true);
                    return;
                  }
                  try {
                    const msg = JSON.parse(raw);
                    if (msg.type === 'VIDEO_READY') {
                      setIsLoading(false);
                      setIsBuffering(false);
                    } else if (msg.type === 'VIDEO_ERROR') {
                      setIsLoading(false);
                      setIsBuffering(false);
                      setHasPlaybackError(true);
                    } else if (msg.type === 'BUFFERING') {
                      setIsBuffering(Boolean(msg.value));
                    } else if (msg.type === 'STATE') {
                      setIsLoading(false);
                      setCurrentTime(Number(msg.currentTime) || 0);
                      setDuration(Number(msg.duration) || 0);
                      setBufferedEnd(Number(msg.bufferedEnd) || 0);
                      setIsPaused(Boolean(msg.paused));
                      setIsMuted(Boolean(msg.muted));
                      setPlaybackRate(Number(msg.playbackRate) || 1);
                      setHasEnded(Boolean(msg.ended));
                    }
                  } catch {
                    // Ignore unexpected non-JSON WebView messages
                  }
                }}
              />
            ) : null}

            {/* Superfície interativa nativa Tempera por cima de vídeos MP4 */}
            {!youtubeId && !hasPlaybackError && (
              <Pressable onPress={handleTogglePlay} style={styles.nativeTapOverlay}>
                {isPaused && resolvedPoster && currentTime < 0.3 && (
                  <Image
                    source={{ uri: resolvedPoster }}
                    style={styles.posterUnderlay}
                    resizeMode="cover"
                  />
                )}

                {skipBadge && (
                  <View
                    style={[
                      styles.skipFeedbackBadge,
                      skipBadge === 'back' ? styles.skipLeft : styles.skipRight,
                    ]}
                  >
                    <Text style={styles.skipFeedbackText}>
                      {skipBadge === 'back' ? '⟲ -10s' : '+10s ⟳'}
                    </Text>
                  </View>
                )}

                {(isPaused || hasEnded) && !isLoading && !isBuffering && (
                  <View style={styles.centerPlayWrap}>
                    <View style={styles.centerPlayBtn}>
                      {hasEnded ? (
                        <RotateCcwIcon size={24} color="#0C0A09" />
                      ) : (
                        <PlayIcon size={28} color="#0C0A09" />
                      )}
                    </View>
                    <View style={styles.centerPlayLabel}>
                      <Text style={styles.centerPlayLabelText}>
                        {hasEnded ? 'Assistir novamente' : 'Toque para continuar'}
                      </Text>
                    </View>
                  </View>
                )}
              </Pressable>
            )}

            {(isLoading || isBuffering) && !hasPlaybackError && (
              <View style={styles.loadingOverlay} pointerEvents="none">
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text style={styles.loadingText}>Carregando vídeo Tempera...</Text>
              </View>
            )}

            {hasPlaybackError && (
              <View style={styles.errorOverlay}>
                <Text style={styles.errorTitle}>Não foi possível reproduzir aqui</Text>
                <Text style={styles.errorSubtitle}>
                  Toque em tentar novamente ou abra o link direto no navegador.
                </Text>
                <TouchableOpacity
                  style={styles.retryBtn}
                  onPress={handleRetry}
                  activeOpacity={0.85}
                >
                  <Text style={styles.retryBtnText}>Tentar novamente</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Painel de Controles Proprietário Tempera (MP4/MOV/WebM) */}
          {!youtubeId && (
            <View style={styles.controlsDeck}>
              {/* Barra de progresso interativa */}
              <View
                style={styles.seekHitArea}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  if (w > 0) setSeekBarWidth(w);
                }}
                onStartShouldSetResponder={() => true}
                onMoveShouldSetResponder={() => true}
                onResponderGrant={(e) => {
                  handleSeekRatio(e.nativeEvent.locationX / Math.max(1, seekBarWidth));
                }}
                onResponderMove={(e) => {
                  handleSeekRatio(e.nativeEvent.locationX / Math.max(1, seekBarWidth));
                }}
              >
                <View style={styles.seekTrack}>
                  <View style={[styles.seekBuffered, { width: `${bufferedRatio * 100}%` }]} />
                  <View style={[styles.seekProgress, { width: `${progressRatio * 100}%` }]} />
                </View>
                <View style={[styles.seekThumb, { left: `${progressRatio * 100}%` }]} />
              </View>

              {/* Tempo + Status */}
              <View style={styles.timeRow}>
                <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
                <View style={styles.statusChip}>
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor: hasPlaybackError
                          ? '#EF4444'
                          : isPaused
                            ? '#F57820'
                            : '#22C55E',
                      },
                    ]}
                  />
                  <Text style={styles.statusChipText}>
                    {hasEnded ? 'Finalizado' : isPaused ? 'Pausado' : 'Tempera Play'}
                  </Text>
                </View>
                <Text style={styles.timeText}>{formatTime(duration)}</Text>
              </View>

              {/* Botões Neo-Brutalistas de Ação */}
              <View style={styles.actionsRow}>
                <View style={styles.leftActions}>
                  <TouchableOpacity
                    style={styles.skipBtn}
                    onPress={() => handleSeekBy(-10)}
                    activeOpacity={0.8}
                    accessibilityLabel="Voltar 10 segundos"
                  >
                    <RotateCcwIcon size={14} color="#FFFFFF" />
                    <Text style={styles.skipBtnText}>-10s</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.primaryPlayBtn}
                    onPress={handleTogglePlay}
                    activeOpacity={0.85}
                    accessibilityLabel={isPaused ? 'Reproduzir' : 'Pausar'}
                  >
                    {isPaused || hasEnded ? (
                      <PlayIcon size={18} color="#0C0A09" />
                    ) : (
                      <PauseIcon size={18} color="#0C0A09" />
                    )}
                    <Text style={styles.primaryPlayText}>
                      {hasEnded ? 'Repetir' : isPaused ? 'Play' : 'Pausar'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.skipBtn}
                    onPress={() => handleSeekBy(10)}
                    activeOpacity={0.8}
                    accessibilityLabel="Avançar 10 segundos"
                  >
                    <Text style={styles.skipBtnText}>+10s</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.rightActions}>
                  <TouchableOpacity
                    style={styles.speedBtn}
                    onPress={handleCycleSpeed}
                    activeOpacity={0.8}
                    accessibilityLabel="Alterar velocidade de reprodução"
                  >
                    <Text style={styles.speedBtnText}>{playbackRate}x</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.muteBtn, isMuted && styles.muteBtnActive]}
                    onPress={handleToggleMute}
                    activeOpacity={0.8}
                    accessibilityLabel={isMuted ? 'Ativar som' : 'Silenciar'}
                  >
                    {isMuted ? (
                      <VolumeMuteIcon size={18} color="#B91C1C" />
                    ) : (
                      <VolumeUpIcon size={18} color="#FFFFFF" />
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {/* Rodapé com fallback externo */}
          <View style={styles.footer}>
            <Text style={styles.footerHint} numberOfLines={1}>
              {hasPlaybackError
                ? 'Erro na reprodução integrada.'
                : 'Player personalizado Tempera'}
            </Text>
            <TouchableOpacity
              style={styles.externalBtn}
              onPress={() => Linking.openURL(resolvedUrl).catch(() => {})}
              activeOpacity={0.8}
            >
              <Text style={styles.externalBtnText}>Abrir fonte</Text>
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
    backgroundColor: 'rgba(12, 10, 9, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 14,
  },
  backdropExpanded: {
    padding: 4,
    backgroundColor: '#0C0A09',
  },
  card: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: '#18181B',
    borderRadius: 24,
    borderWidth: 3,
    borderColor: theme.colors.blackContour,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 12,
  },
  cardExpanded: {
    maxWidth: '100%',
    borderRadius: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: '#FFF9F2',
    borderBottomWidth: 2.5,
    borderBottomColor: theme.colors.blackContour,
    gap: 8,
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  brandBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: theme.colors.blackContour,
    letterSpacing: 0.5,
  },
  title: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '900',
    color: theme.colors.blackContour,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  expandBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  expandBtnText: {
    fontSize: 10.5,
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
  videoFrameExpanded: {
    aspectRatio: 4 / 3,
    maxHeight: 420,
  },
  webView: {
    flex: 1,
    backgroundColor: '#0C0A09',
  },
  nativeTapOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  posterUnderlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.45,
  },
  centerPlayWrap: {
    alignItems: 'center',
    gap: 8,
  },
  centerPlayBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.colors.primary,
    borderWidth: 3,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 0.9,
    shadowRadius: 0,
  },
  centerPlayLabel: {
    backgroundColor: 'rgba(12, 10, 9, 0.85)',
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  centerPlayLabelText: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.primary,
  },
  skipFeedbackBadge: {
    position: 'absolute',
    top: '44%',
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  skipLeft: {
    left: 20,
  },
  skipRight: {
    right: 20,
  },
  skipFeedbackText: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.blackContour,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(12, 10, 9, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  errorOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(12, 10, 9, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 8,
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: theme.colors.primary,
    textAlign: 'center',
  },
  errorSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#D6D3D1',
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 4,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  retryBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.blackContour,
  },
  controlsDeck: {
    backgroundColor: '#18181B',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 2,
    borderTopColor: '#27272A',
    gap: 8,
  },
  seekHitArea: {
    height: 24,
    justifyContent: 'center',
    position: 'relative',
  },
  seekTrack: {
    height: 9,
    borderRadius: 999,
    backgroundColor: '#3F3F46',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    overflow: 'hidden',
    position: 'relative',
  },
  seekBuffered: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  seekProgress: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#F57820',
  },
  seekThumb: {
    position: 'absolute',
    top: 3,
    width: 18,
    height: 18,
    marginLeft: -9,
    borderRadius: 9,
    backgroundColor: theme.colors.primary,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.primary,
    fontVariant: ['tabular-nums'],
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#27272A',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#F4F4F5',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 2,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  skipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#27272A',
    borderWidth: 1.5,
    borderColor: '#52525B',
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  skipBtnText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  primaryPlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  primaryPlayText: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.blackContour,
  },
  speedBtn: {
    backgroundColor: '#FFF9F2',
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  speedBtnText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: theme.colors.blackContour,
    fontVariant: ['tabular-nums'],
  },
  muteBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#27272A',
    borderWidth: 1.5,
    borderColor: '#52525B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  muteBtnActive: {
    backgroundColor: '#FEE2E2',
    borderColor: '#EF4444',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: '#FFF9F2',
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
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  externalBtnText: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.blackContour,
  },
});

export default RecipeVideoModal;
