'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { Camera, ChevronLeft, ChevronRight, Maximize2, Play, Video } from 'lucide-react';
import { extractYouTubeVideoId, resolveMediaUrl } from '../../utils/mediaUrl';
import type { CookingStep } from '../../types/api';

export interface RecipeMediaSlide {
  type: 'image' | 'video';
  url: string;
  label: string;
  posterUrl?: string | null;
}

interface RecipeMediaCarouselProps {
  title: string;
  imageUrl?: string | null;
  images?: string[];
  videoUrl?: string | null;
  videos?: string[];
  steps?: CookingStep[];
  onOpenVideoModal?: (video: { url: string; title: string }) => void;
}

const DEFAULT_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80';

export function buildRecipeMediaSlides(params: {
  imageUrl?: string | null;
  images?: string[];
  videoUrl?: string | null;
  videos?: string[];
  steps?: CookingStep[];
}): RecipeMediaSlide[] {
  const seenUrls = new Set<string>();
  const slides: RecipeMediaSlide[] = [];

  const rawImages = [params.imageUrl, ...(params.images || [])];
  for (const raw of rawImages) {
    const resolved = resolveMediaUrl(raw);
    if (!resolved || seenUrls.has(resolved)) continue;
    seenUrls.add(resolved);
    const imgCount = slides.filter((s) => s.type === 'image').length;
    slides.push({
      type: 'image',
      url: resolved,
      label: imgCount === 0 ? 'Foto de Capa' : `Foto ${imgCount + 1}`,
    });
  }

  const posterUrl = slides.find((s) => s.type === 'image')?.url || null;

  const videoCandidates: Array<{ raw?: string | null; label: string }> = [
    { raw: params.videoUrl, label: 'Vídeo Principal' },
    ...(params.videos || []).map((raw, idx) => ({ raw, label: `Vídeo ${idx + 2}` })),
    ...(params.steps || []).map((step) => ({
      raw: step.videoUrl,
      label: `Passo ${step.order}`,
    })),
  ];

  for (const candidate of videoCandidates) {
    const resolved = resolveMediaUrl(candidate.raw);
    if (!resolved || seenUrls.has(resolved)) continue;
    seenUrls.add(resolved);
    slides.push({
      type: 'video',
      url: resolved,
      label: candidate.label,
      posterUrl,
    });
  }

  if (slides.length === 0) {
    slides.push({
      type: 'image',
      url: DEFAULT_FALLBACK_IMAGE,
      label: 'Foto de Capa',
    });
  }

  return slides;
}

export default function RecipeMediaCarousel({
  title,
  imageUrl,
  images,
  videoUrl,
  videos,
  steps,
  onOpenVideoModal,
}: RecipeMediaCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Record<number, HTMLVideoElement | null>>({});
  const dragStateRef = useRef<{ active: boolean; startX: number; startScrollLeft: number }>({
    active: false,
    startX: 0,
    startScrollLeft: 0,
  });

  const slides = useMemo(
    () => buildRecipeMediaSlides({ imageUrl, images, videoUrl, videos, steps }),
    [imageUrl, images, videoUrl, videos, steps]
  );

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [title, imageUrl, images?.length, videoUrl, videos?.length]);

  useEffect(() => {
    Object.entries(videoRefs.current).forEach(([idxStr, el]) => {
      if (el && Number(idxStr) !== activeIndex && !el.paused) {
        el.pause();
      }
    });
  }, [activeIndex]);

  const scrollToSlide = (targetIndex: number) => {
    const bounded = Math.max(0, Math.min(slides.length - 1, targetIndex));
    setActiveIndex(bounded);
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({
      left: bounded * track.clientWidth,
      behavior: 'smooth',
    });
  };

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth <= 0) return;
    const nextIdx = Math.round(track.scrollLeft / track.clientWidth);
    if (nextIdx !== activeIndex && nextIdx >= 0 && nextIdx < slides.length) {
      setActiveIndex(nextIdx);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || slides.length <= 1) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('video, iframe, button, a')) return;
    const track = trackRef.current;
    if (!track) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: track.scrollLeft,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    const track = trackRef.current;
    if (!state.active || !track) return;
    const delta = e.clientX - state.startX;
    track.scrollLeft = state.startScrollLeft - delta;
  };

  const finishDrag = () => {
    const state = dragStateRef.current;
    if (!state.active) return;
    state.active = false;
    const track = trackRef.current;
    if (!track || track.clientWidth <= 0) return;
    const nearest = Math.round(track.scrollLeft / track.clientWidth);
    scrollToSlide(nearest);
  };

  const activeSlide = slides[activeIndex] || slides[0];

  return (
    <div>
      {/* ÁREA PRINCIPAL DESLIZÁVEL (FOTOS + VÍDEOS) */}
      <div
        className="relative w-full h-72 sm:h-[420px] bg-[#0C0A09] select-none"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') scrollToSlide(activeIndex - 1);
          if (e.key === 'ArrowRight') scrollToSlide(activeIndex + 1);
        }}
        aria-label={`Galeria de mídia de ${title}`}
      >
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onPointerLeave={finishDrag}
          className="flex w-full h-full overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden cursor-grab active:cursor-grabbing"
        >
          {slides.map((slide, idx) => {
            const youtubeId = slide.type === 'video' ? extractYouTubeVideoId(slide.url) : null;

            return (
              <div
                key={`${slide.type}-${slide.url}-${idx}`}
                className="relative w-full h-full shrink-0 snap-center bg-[#0C0A09] flex items-center justify-center"
              >
                {slide.type === 'image' ? (
                  <Image
                    src={slide.url}
                    alt={`${title} - ${slide.label}`}
                    fill
                    className="object-cover select-none"
                    sizes="(max-width: 768px) 100vw, 1200px"
                    priority={idx === 0}
                    draggable={false}
                  />
                ) : youtubeId ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&playsinline=1`}
                    title={`${title} — ${slide.label}`}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    ref={(el) => {
                      videoRefs.current[idx] = el;
                    }}
                    src={slide.url}
                    poster={slide.posterUrl || undefined}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-contain bg-black"
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Badge superior direito com tipo e contador */}
        <div className="pointer-events-none absolute top-4 right-4 z-10 bg-black/80 text-white neo-border-sm border-[#FED74C] px-3 py-1 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md">
          {activeSlide?.type === 'video' ? (
            <Video className="w-3.5 h-3.5 text-[#FED74C]" />
          ) : (
            <Camera className="w-3.5 h-3.5 text-[#FED74C]" />
          )}
          <span>
            {activeIndex + 1} / {slides.length} · {activeSlide?.label}
          </span>
        </div>

        {/* Botão opcional de expandir vídeo em modal */}
        {activeSlide?.type === 'video' && onOpenVideoModal && (
          <button
            type="button"
            onClick={() =>
              onOpenVideoModal({
                url: activeSlide.url,
                title: `${title} — ${activeSlide.label}`,
              })
            }
            className="absolute top-4 left-4 z-10 inline-flex items-center gap-1.5 bg-[#FED74C] hover:bg-[#FDE047] text-[#0C0A09] neo-border-sm px-3 py-1 rounded-xl text-xs font-black shadow-md cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Expandir Vídeo</span>
          </button>
        )}

        {/* Setas laterais para navegação rápida no desktop */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => scrollToSlide(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Mídia anterior"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/95 hover:bg-[#FED74C] disabled:opacity-35 disabled:cursor-not-allowed neo-border-sm flex items-center justify-center shadow-md cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-[#0C0A09]" />
            </button>
            <button
              type="button"
              onClick={() => scrollToSlide(activeIndex + 1)}
              disabled={activeIndex === slides.length - 1}
              aria-label="Próxima mídia"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/95 hover:bg-[#FED74C] disabled:opacity-35 disabled:cursor-not-allowed neo-border-sm flex items-center justify-center shadow-md cursor-pointer transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-[#0C0A09]" />
            </button>
          </>
        )}

        {/* Indicadores em bolinhas na base */}
        {slides.length > 1 && (
          <div className="pointer-events-none absolute bottom-3 left-0 right-0 z-10 flex items-center justify-center gap-1.5">
            {slides.map((slide, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={`dot-${idx}`}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  aria-label={`Ir para ${slide.label}`}
                  className={`pointer-events-auto h-2.5 rounded-full border border-[#0C0A09] transition-all cursor-pointer ${
                    isCurrent
                      ? 'w-7 bg-[#FED74C]'
                      : slide.type === 'video'
                        ? 'w-2.5 bg-[#F57820]/90 hover:bg-[#F57820]'
                        : 'w-2.5 bg-white/85 hover:bg-white'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* FAIXA DE MINIATURAS (FOTOS + VÍDEOS) */}
      {slides.length > 1 && (
        <div className="px-4 py-3 bg-[#FFF9F2] border-t-2 border-[#0C0A09] flex items-center gap-3 overflow-x-auto">
          <span className="text-xs font-black text-[#0C0A09] font-display flex items-center gap-1.5 flex-shrink-0">
            <Camera className="w-3.5 h-3.5 text-[#F57820]" />
            <span>Galeria ({slides.length}):</span>
          </span>

          {slides.map((slide, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              <button
                key={`thumb-${idx}`}
                type="button"
                onClick={() => scrollToSlide(idx)}
                className={`relative w-16 h-16 rounded-xl overflow-hidden neo-border-sm flex-shrink-0 cursor-pointer transition-all bg-[#0C0A09] ${
                  isCurrent
                    ? 'ring-2 ring-[#F57820] scale-105'
                    : 'opacity-75 hover:opacity-100'
                }`}
                title={slide.label}
              >
                {slide.type === 'image' ? (
                  <Image src={slide.url} alt={slide.label} fill className="object-cover" />
                ) : (
                  <>
                    {slide.posterUrl ? (
                      <Image src={slide.posterUrl} alt={slide.label} fill className="object-cover opacity-55" />
                    ) : null}
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/35 text-white">
                      <span className="w-6 h-6 rounded-full bg-[#FED74C] text-[#0C0A09] border border-[#0C0A09] flex items-center justify-center shadow">
                        <Play className="w-3 h-3 fill-[#0C0A09] ml-0.5" />
                      </span>
                      <span className="text-[9px] font-black mt-0.5 px-1 bg-black/70 rounded">
                        Vídeo
                      </span>
                    </div>
                  </>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
