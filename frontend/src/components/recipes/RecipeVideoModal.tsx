'use client';

import React, { useEffect, useId, useRef } from 'react';
import { ExternalLink, Play, X } from 'lucide-react';
import { extractYouTubeVideoId, resolveMediaUrl } from '../../utils/mediaUrl';

interface RecipeVideoModalProps {
  isOpen: boolean;
  videoUrl: string | null | undefined;
  title?: string;
  posterUrl?: string | null;
  onClose: () => void;
}

/**
 * Modal nativo `<dialog>` para reprodução de vídeos de receitas e passos na Web
 * com suporte a MP4/MOV/WebM (HTTP 206) e YouTube/Shorts.
 */
export default function RecipeVideoModal({
  isOpen,
  videoUrl,
  title = 'Vídeo do Preparo',
  posterUrl,
  onClose,
}: RecipeVideoModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const resolvedUrl = resolveMediaUrl(videoUrl);
  const resolvedPoster = resolveMediaUrl(posterUrl);
  const youtubeId = extractYouTubeVideoId(resolvedUrl);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && resolvedUrl) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, resolvedUrl]);

  // Fallback para navegadores sem suporte nativo a <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const handleNativeClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleNativeClose}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto w-[min(94vw,860px)] max-w-none bg-transparent p-0 backdrop:bg-black/75 backdrop:backdrop-blur-xs"
    >
      <div className="overflow-hidden rounded-3xl border-[3px] border-[#0C0A09] bg-[#FFF9F2] shadow-[8px_8px_0_#0C0A09]">
        <header className="flex items-center justify-between gap-3 border-b-[3px] border-[#0C0A09] bg-[#FED74C] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#0C0A09] bg-[#F57820] text-white">
              <Play className="h-4 w-4 fill-white" />
            </span>
            <h2
              id={titleId}
              className="truncate font-display text-sm font-black text-[#0C0A09] sm:text-base"
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Fechar reprodutor de vídeo"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#0C0A09] bg-white text-[#0C0A09] transition hover:bg-[#FEE2E2] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="bg-[#0C0A09]">
          {isOpen && resolvedUrl ? (
            youtubeId ? (
              <div className="aspect-video w-full">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&playsinline=1`}
                  title={title}
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <video
                key={resolvedUrl}
                src={resolvedUrl}
                poster={resolvedPoster || undefined}
                controls
                autoPlay
                playsInline
                preload="metadata"
                width={1280}
                height={720}
                className="aspect-video max-h-[70vh] w-full bg-black object-contain"
              />
            )
          ) : (
            <div className="flex aspect-video items-center justify-center text-xs font-bold text-white/70">
              Nenhum vídeo disponível.
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-[#0C0A09] bg-white px-4 py-3 sm:px-5">
          <span className="text-xs font-bold text-[#55514C]">
            Player integrado Tempera (pressione Esc para fechar)
          </span>
          {resolvedUrl && (
            <a
              href={resolvedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#0C0A09] bg-[#FFF9F2] px-3 py-1.5 text-xs font-black text-[#0C0A09] transition hover:bg-[#FED74C]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Abrir fonte original
            </a>
          )}
        </footer>
      </div>
    </dialog>
  );
}

