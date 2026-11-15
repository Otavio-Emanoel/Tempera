'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { extractYouTubeVideoId, resolveMediaUrl } from '../../utils/mediaUrl';

export interface TemperaVideoPlayerProps {
  src: string;
  poster?: string | null;
  title?: string;
  autoPlay?: boolean;
  isActive?: boolean;
  compact?: boolean;
  className?: string;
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
 * Player de vídeo proprietário do Tempera com estética Neo-Brutalista:
 * barra de progresso interativa, controles de -10s/+10s, velocidade (0.5x-2x),
 * volume, PiP, tela cheia preservando o visual e suporte a YouTube/MP4.
 */
export default function TemperaVideoPlayer({
  src,
  poster,
  title = 'Vídeo do Preparo',
  autoPlay = false,
  isActive = true,
  compact = false,
  className = '',
}: TemperaVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const seekBarRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resolvedSrc = useMemo(() => resolveMediaUrl(src), [src]);
  const resolvedPoster = useMemo(() => resolveMediaUrl(poster), [poster]);
  const youtubeId = useMemo(() => extractYouTubeVideoId(resolvedSrc), [resolvedSrc]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [hoverSeek, setHoverSeek] = useState<{ percent: number; time: number } | null>(null);
  const [skipBadge, setSkipBadge] = useState<'back' | 'forward' | null>(null);
  const [pipSupported, setPipSupported] = useState(false);

  useEffect(() => {
    setPipSupported(
      typeof document !== 'undefined' &&
        'pictureInPictureEnabled' in document &&
        Boolean(document.pictureInPictureEnabled)
    );
  }, []);

  useEffect(() => {
    setIsPlaying(false);
    setHasEnded(false);
    setHasError(false);
    setCurrentTime(0);
    setDuration(0);
    setBufferedPercent(0);
    setControlsVisible(true);
  }, [resolvedSrc]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!isActive && !video.paused) {
      video.pause();
    }
  }, [isActive]);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
    }
    setControlsVisible(true);
    if (isPlaying && !isScrubbing) {
      hideTimerRef.current = setTimeout(() => {
        setControlsVisible(false);
      }, 2600);
    }
  }, [isPlaying, isScrubbing]);

  useEffect(() => {
    if (!isPlaying || isScrubbing) {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      setControlsVisible(true);
      return;
    }
    scheduleHideControls();
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [isPlaying, isScrubbing, scheduleHideControls]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const flashSkipBadge = (direction: 'back' | 'forward') => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    setSkipBadge(direction);
    feedbackTimerRef.current = setTimeout(() => setSkipBadge(null), 650);
  };

  const togglePlay = useCallback(async () => {
    const video = videoRef.current;
    if (!video || hasError) return;
    try {
      if (video.paused || video.ended) {
        if (video.ended) {
          video.currentTime = 0;
        }
        await video.play();
      } else {
        video.pause();
      }
      scheduleHideControls();
    } catch {
      setHasError(true);
    }
  }, [hasError, scheduleHideControls]);

  const seekBy = useCallback(
    (deltaSeconds: number) => {
      const video = videoRef.current;
      if (!video) return;
      const maxTime = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : duration;
      const next = Math.max(0, Math.min(maxTime || 0, video.currentTime + deltaSeconds));
      video.currentTime = next;
      setCurrentTime(next);
      flashSkipBadge(deltaSeconds < 0 ? 'back' : 'forward');
      scheduleHideControls();
    },
    [duration, scheduleHideControls]
  );

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && volume === 0) {
      video.volume = 0.7;
      setVolume(0.7);
    }
    scheduleHideControls();
  }, [isMuted, scheduleHideControls, volume]);

  const handleVolumeChange = (nextVal: number) => {
    const video = videoRef.current;
    if (!video) return;
    const clamped = Math.max(0, Math.min(1, nextVal));
    video.volume = clamped;
    video.muted = clamped === 0;
    setVolume(clamped);
    setIsMuted(clamped === 0);
    scheduleHideControls();
  };

  const cyclePlaybackRate = () => {
    const video = videoRef.current;
    if (!video) return;
    const currentIdx = SPEED_OPTIONS.indexOf(playbackRate as (typeof SPEED_OPTIONS)[number]);
    const nextRate = SPEED_OPTIONS[(currentIdx + 1) % SPEED_OPTIONS.length];
    video.playbackRate = nextRate;
    setPlaybackRate(nextRate);
    scheduleHideControls();
  };

  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current;
    if (!container) return;
    try {
      if (document.fullscreenElement === container) {
        await document.exitFullscreen();
      } else if (container.requestFullscreen) {
        await container.requestFullscreen();
      }
    } catch {
      // Fallback silencioso caso fullscreen seja bloqueado pelo ambiente
    }
    scheduleHideControls();
  }, [scheduleHideControls]);

  const togglePiP = async () => {
    const video = videoRef.current;
    if (!video || !pipSupported) return;
    try {
      if (document.pictureInPictureElement === video) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // Ignore browser PiP rejection
    }
  };

  const seekFromClientX = (clientX: number) => {
    const bar = seekBarRef.current;
    const video = videoRef.current;
    if (!bar || !video) return;
    const rect = bar.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const total = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : duration;
    if (total > 0) {
      const nextTime = ratio * total;
      video.currentTime = nextTime;
      setCurrentTime(nextTime);
    }
  };

  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / Math.max(1, rect.width);
    if (ratio < 0.35) {
      seekBy(-10);
    } else if (ratio > 0.65) {
      seekBy(10);
    } else {
      void toggleFullscreen();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (youtubeId) return;
    if (e.key === ' ' || e.key.toLowerCase() === 'k') {
      e.preventDefault();
      void togglePlay();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      seekBy(-5);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      seekBy(5);
    } else if (e.key.toLowerCase() === 'm') {
      e.preventDefault();
      toggleMute();
    } else if (e.key.toLowerCase() === 'f') {
      e.preventDefault();
      void toggleFullscreen();
    }
  };

  const handleRetry = () => {
    const video = videoRef.current;
    setHasError(false);
    setIsBuffering(true);
    if (video) {
      video.load();
      void video.play().catch(() => {
        setIsBuffering(false);
      });
    }
  };

  if (!resolvedSrc) {
    return (
      <div className={`flex items-center justify-center bg-[#0C0A09] text-xs font-bold text-white/70 ${className}`}>
        Nenhum vídeo disponível.
      </div>
    );
  }

  if (youtubeId) {
    return (
      <div className={`relative w-full h-full bg-[#0C0A09] overflow-hidden ${className}`}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&playsinline=1${autoPlay ? '&autoplay=1' : ''}`}
          title={title}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseMove={scheduleHideControls}
      onMouseLeave={() => {
        if (isPlaying && !isScrubbing) setControlsVisible(false);
      }}
      className={`group/player relative w-full h-full bg-[#0C0A09] overflow-hidden select-none focus:outline-none ${className}`}
      aria-label={`Player Tempera: ${title}`}
    >
      {/* Elemento de vídeo sem controles nativos padrão */}
      <video
        ref={videoRef}
        src={resolvedSrc}
        poster={resolvedPoster || undefined}
        autoPlay={autoPlay}
        playsInline
        preload="metadata"
        controlsList="nodownload noplaybackrate"
        disablePictureInPicture={false}
        onContextMenu={(e) => e.preventDefault()}
        onLoadedMetadata={(e) => {
          const vid = e.currentTarget;
          if (Number.isFinite(vid.duration)) setDuration(vid.duration);
          setIsBuffering(false);
          setHasError(false);
        }}
        onTimeUpdate={(e) => {
          const vid = e.currentTarget;
          setCurrentTime(vid.currentTime);
          if (Number.isFinite(vid.duration) && vid.duration > 0) {
            setDuration(vid.duration);
            if (vid.buffered.length > 0) {
              const end = vid.buffered.end(vid.buffered.length - 1);
              setBufferedPercent(Math.min(100, (end / vid.duration) * 100));
            }
          }
        }}
        onPlay={() => {
          setIsPlaying(true);
          setHasEnded(false);
          setIsBuffering(false);
        }}
        onPause={() => {
          setIsPlaying(false);
        }}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => setIsBuffering(false)}
        onCanPlay={() => setIsBuffering(false)}
        onEnded={() => {
          setIsPlaying(false);
          setHasEnded(true);
          setControlsVisible(true);
        }}
        onError={() => {
          setIsBuffering(false);
          setIsPlaying(false);
          setHasError(true);
        }}
        className="w-full h-full object-contain bg-black"
      />

      {/* Área central clicável (toggle play/pause + double click -10s/+10s) */}
      <div
        onClick={() => void togglePlay()}
        onDoubleClick={handleCanvasDoubleClick}
        className="absolute inset-0 z-0 cursor-pointer"
      />

      {/* Feedback rápido ao avançar/voltar 10s */}
      {skipBadge && (
        <div
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 z-20 flex items-center gap-1.5 rounded-2xl border-2 border-[#0C0A09] bg-[#FED74C] px-3.5 py-2 text-xs font-black text-[#0C0A09] shadow-[3px_3px_0_#0C0A09] ${
            skipBadge === 'back' ? 'left-8' : 'right-8'
          }`}
        >
          {skipBadge === 'back' ? (
            <>
              <RotateCcw className="h-4 w-4" />
              <span>-10s</span>
            </>
          ) : (
            <>
              <span>+10s</span>
              <RotateCw className="h-4 w-4" />
            </>
          )}
        </div>
      )}

      {/* Botão central Neo-Brutalista quando pausado ou finalizado */}
      {!isPlaying && !isBuffering && !hasError && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/35">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void togglePlay();
            }}
            aria-label={hasEnded ? 'Assistir novamente' : 'Reproduzir vídeo'}
            className={`pointer-events-auto inline-flex items-center gap-2.5 rounded-2xl border-[3px] border-[#0C0A09] bg-[#FED74C] text-[#0C0A09] font-black shadow-[5px_5px_0_#0C0A09] transition-all hover:bg-[#F57820] hover:text-white active:scale-95 cursor-pointer ${
              compact ? 'px-3.5 py-2 text-xs' : 'px-5 py-3 text-sm font-display'
            }`}
          >
            {hasEnded ? (
              <>
                <RotateCcw className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
                <span>Assistir novamente</span>
              </>
            ) : (
              <>
                <Play className={`${compact ? 'h-4 w-4' : 'h-5 w-5'} fill-current`} />
                {!compact && <span>Assistir no Tempera Play</span>}
              </>
            )}
          </button>
        </div>
      )}

      {/* Indicador de carregamento */}
      {isBuffering && !hasError && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/45">
          <div className="inline-flex items-center gap-2 rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] px-3.5 py-2 text-xs font-black text-[#0C0A09] shadow-[3px_3px_0_#0C0A09]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Carregando vídeo...</span>
          </div>
        </div>
      )}

      {/* Estado de erro amigável */}
      {hasError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#0C0A09]/92 p-4 text-center">
          <div className="flex items-center gap-2 rounded-xl border-2 border-[#EF4444] bg-[#FEE2E2] px-3 py-2 text-xs font-black text-[#B91C1C]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Não foi possível carregar este vídeo aqui.</span>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] px-4 py-1.5 text-xs font-black text-[#0C0A09] shadow-[3px_3px_0_#0C0A09] hover:bg-[#F57820] hover:text-white cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* Barra de controles proprietária Tempera */}
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className={`absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-[#0C0A09] via-[#0C0A09]/92 to-transparent pt-6 pb-2.5 px-3 sm:px-4 transition-all duration-200 ${
          controlsVisible || !isPlaying
            ? 'opacity-100 translate-y-0'
            : 'pointer-events-none opacity-0 translate-y-2'
        }`}
      >
        {/* Seek bar interativa */}
        <div
          ref={seekBarRef}
          role="slider"
          aria-label="Progresso do vídeo"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration || 0)}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={0}
          onPointerDown={(e) => {
            e.stopPropagation();
            setIsScrubbing(true);
            e.currentTarget.setPointerCapture(e.pointerId);
            seekFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            if (rect.width > 0 && duration > 0) {
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              setHoverSeek({ percent: ratio * 100, time: ratio * duration });
            }
            if (isScrubbing) {
              seekFromClientX(e.clientX);
            }
          }}
          onPointerUp={() => setIsScrubbing(false)}
          onPointerCancel={() => setIsScrubbing(false)}
          onPointerLeave={() => setHoverSeek(null)}
          className="relative mb-2.5 flex h-5 w-full cursor-pointer items-center touch-none"
        >
          {hoverSeek && (
            <div
              style={{ left: `${hoverSeek.percent}%` }}
              className="pointer-events-none absolute -top-6 -translate-x-1/2 rounded-md border border-[#0C0A09] bg-[#FED74C] px-1.5 py-0.5 font-mono text-[10px] font-black text-[#0C0A09] shadow-sm"
            >
              {formatTime(hoverSeek.time)}
            </div>
          )}

          <div className="relative h-2.5 w-full overflow-hidden rounded-full border border-white/25 bg-white/15">
            <div
              style={{ width: `${bufferedPercent}%` }}
              className="absolute inset-y-0 left-0 bg-white/30 transition-[width]"
            />
            <div
              style={{ width: `${progressPercent}%` }}
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#FED74C] to-[#F57820]"
            />
          </div>

          <div
            style={{ left: `${progressPercent}%` }}
            className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0C0A09] bg-[#FED74C] shadow-[1px_1px_0_#0C0A09] transition-transform group-hover/player:scale-110"
          />
        </div>

        {/* Botões de Controle Neo-Brutalistas */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => void togglePlay()}
              aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#0C0A09] bg-[#FED74C] text-[#0C0A09] shadow-[2px_2px_0_#0C0A09] hover:bg-[#F57820] hover:text-white active:scale-95 cursor-pointer transition-colors"
            >
              {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
            </button>

            {!compact && (
              <>
                <button
                  type="button"
                  onClick={() => seekBy(-10)}
                  aria-label="Voltar 10 segundos"
                  title="Voltar 10s"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2 text-[11px] font-black text-white hover:bg-white/20 cursor-pointer transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">10s</span>
                </button>
                <button
                  type="button"
                  onClick={() => seekBy(10)}
                  aria-label="Avançar 10 segundos"
                  title="Avançar 10s"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2 text-[11px] font-black text-white hover:bg-white/20 cursor-pointer transition-colors"
                >
                  <span className="hidden sm:inline">10s</span>
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            <span className="ml-1 font-mono text-[11px] font-black text-[#FED74C] tabular-nums">
              {formatTime(currentTime)} <span className="text-white/50">/</span> {formatTime(duration)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {!compact && (
              <span className="hidden md:inline-flex items-center rounded-md border border-[#F57820]/60 bg-[#F57820]/20 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#FED74C]">
                Tempera Play
              </span>
            )}

            <button
              type="button"
              onClick={cyclePlaybackRate}
              aria-label={`Velocidade de reprodução: ${playbackRate}x`}
              title="Alterar velocidade"
              className="h-8 rounded-lg border-2 border-[#0C0A09] bg-[#FFF9F2] px-2 text-[11px] font-black text-[#0C0A09] hover:bg-[#FED74C] cursor-pointer transition-colors tabular-nums"
            >
              {playbackRate}x
            </button>

            <div className="flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-1.5 h-8">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Ativar som' : 'Silenciar'}
                className="flex h-6 w-6 items-center justify-center text-white hover:text-[#FED74C] cursor-pointer"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4 text-[#FCA5A5]" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              {!compact && (
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  aria-label="Volume"
                  className="hidden sm:block w-14 accent-[#FED74C] cursor-pointer"
                />
              )}
            </div>

            {pipSupported && !compact && (
              <button
                type="button"
                onClick={() => void togglePiP()}
                aria-label="Modo Picture-in-Picture"
                title="Miniplayer flutuante"
                className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-[#FED74C] hover:text-[#0C0A09] cursor-pointer transition-colors"
              >
                <PictureInPicture2 className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
              title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-[#FED74C] hover:text-[#0C0A09] cursor-pointer transition-colors"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
