'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Clock,
  Star,
  Flame,
  ArrowRight,
  ChefHat,
  Play,
} from 'lucide-react';
import type { Recipe } from '../../types/api';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import { formatCalories, hasRecipeVideo } from './feedConstants';

interface FeedPageHeroProps {
  featuredRecipe: Recipe;
  forYouLabel: string;
}

/**
 * Card hero da receita em destaque do momento na página principal do Feed.
 */
export default function FeedPageHero({
  featuredRecipe,
  forYouLabel,
}: FeedPageHeroProps) {
  return (
    <section className="mb-8">
      <div className="bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-5 sm:p-7 relative overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-6">
        <div className="flex-1 z-10">
          <div className="flex items-center gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 bg-white/95 neo-border-sm neo-shadow-sm px-3.5 py-1.5 rounded-full text-xs font-black text-[#0C0A09] font-display tracking-wide transition-all duration-300 ease-out hover:bg-[#FFF3D6] hover:shadow-md cursor-pointer hover:scale-101">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#F57820] text-[11px] text-white shadow-sm">
                ★
              </span>
              <span>{forYouLabel}</span>
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-[#0C0A09] font-display leading-tight mb-3">
            {featuredRecipe.title}
          </h1>

          <p className="text-[#0C0A09]/80 text-sm font-medium line-clamp-2 max-w-2xl mb-4 leading-relaxed">
            {featuredRecipe.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 mb-5 text-xs font-black text-[#0C0A09]">
            <span className="flex items-center gap-1 bg-white/80 neo-border-sm px-2.5 py-1 rounded-lg">
              <Clock className="w-3.5 h-3.5 text-[#F57820]" />
              <span>{featuredRecipe.estimatedTimeMinutes} min</span>
            </span>
            <span className="flex items-center gap-1 bg-white/80 neo-border-sm px-2.5 py-1 rounded-lg">
              <Flame className="w-3.5 h-3.5 text-[#DC2626]" />
              <span>{formatCalories(featuredRecipe.nutrition?.calories, 350)}</span>
            </span>
            <span className="flex items-center gap-1 bg-white/80 neo-border-sm px-2.5 py-1 rounded-lg">
              <Star className="w-3.5 h-3.5 text-[#EAB308] fill-[#EAB308]" />
              <span>
                {featuredRecipe.averageRating && featuredRecipe.averageRating > 0
                  ? `${featuredRecipe.averageRating.toFixed(1)} (${featuredRecipe.totalReviews ?? 0} ${
                      (featuredRecipe.totalReviews ?? 0) === 1 ? 'avaliação' : 'avaliações'
                    })`
                  : 'Sem avaliações'}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/recipes/${featuredRecipe.id}`}
              className="bg-[#0C0A09] hover:bg-[#2A2725] text-white px-5 py-3 rounded-2xl neo-border neo-shadow-sm font-display text-xs sm:text-sm font-black flex items-center gap-2 active:scale-95 transition-transform"
            >
              <span>Ver Receita Completa</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href={`/recipes/${featuredRecipe.id}/cook`}
              className="bg-[#F57820] hover:bg-[#D8620D] text-white px-5 py-3 rounded-2xl neo-border neo-shadow-sm font-display text-xs sm:text-sm font-black flex items-center gap-2 active:scale-95 transition-transform"
            >
              <ChefHat className="w-4 h-4" />
              <span>Cozinhar</span>
            </Link>
          </div>
        </div>

        {/* IMAGEM HERO */}
        <div className="w-full lg:w-96 h-60 sm:h-72 rounded-2xl overflow-hidden neo-border neo-shadow shrink-0 relative bg-white">
          <Image
            src={resolveMediaUrl(featuredRecipe.imageUrl) || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'}
            alt={featuredRecipe.title}
            fill
            sizes="(max-width: 1024px) 100vw, 384px"
            className="object-cover hover:scale-105 transition-transform duration-300"
            priority
            referrerPolicy="no-referrer"
            unoptimized
          />
          {hasRecipeVideo(featuredRecipe) && (
            <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] px-2.5 py-1 text-[11px] font-black text-[#0C0A09] shadow-sm">
              <Play className="h-3 w-3 fill-[#0C0A09]" />
              <span>Com Vídeo</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
