'use client';

import React from 'react';
import {
  Sparkles,
  Hand,
  Clock,
  Star,
  Flame,
  ChefHat,
  ArrowRight,
} from 'lucide-react';
import { NanoMascot } from '../mascot/NanoMascot';
import type { RecipeItem } from '../../data/mockRecipes';
import { formatRecipeTags } from '../../utils/recipeFormatting';
import type { NavTab } from './feedConstants';

interface FeedHomeTabProps {
  isGuest: boolean;
  searchQuery: string;
  featuredRecipe: RecipeItem;
  filteredRecipes: RecipeItem[];
  onTabChange: (tab: NavTab) => void;
  onSelectRecipe: (recipe: RecipeItem) => void;
}

/**
 * Aba inicial do FeedScreen com boas-vindas, destaque da semana, banner Hands-Free e grade de receitas.
 */
export default function FeedHomeTab({
  isGuest,
  searchQuery,
  featuredRecipe,
  filteredRecipes,
  onTabChange,
  onSelectRecipe,
}: FeedHomeTabProps) {
  return (
    <>
      {/* HEADER DE BOAS-VINDAS E NANO MASCOTE ANIMADO */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 transform hover:-translate-y-1 transition-all duration-300">
        <div>
          <div className="inline-flex items-center gap-2 bg-[#FED74C] neo-border-sm px-3.5 py-1 rounded-full text-xs font-black text-[#0C0A09] mb-3 font-display">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isGuest ? 'Modo Visitante' : 'Sua Cozinha Conectada'}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#0C0A09] font-display tracking-tight flex items-center gap-3">
            <span>Olá, Chef!</span>
            <ChefHat className="w-9 h-9 text-[#F57820] inline-block animate-bounce" />
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-[#4A4A4A] mt-2 max-w-lg leading-relaxed">
            Pratos adaptados para você com suporte a visão por gestos das mãos e leitura oral passo a passo.
          </p>
        </div>

        {/* NANO MASCOTE MINI BANNER ANIMADO */}
        <div className="bg-[#FED74C] neo-border neo-shadow-sm rounded-3xl p-5 flex items-center gap-4 flex-shrink-0 max-w-xs transform hover:rotate-2 hover:scale-105 transition-all duration-300 cursor-pointer">
          <div className="w-16 h-16 flex items-center justify-center flex-shrink-0">
            <NanoMascot scale={0.34} showSweat={false} hatTilted={false} isFloating eyesOpen />
          </div>
          <div>
            <span className="text-xs font-black text-[#0C0A09] font-display block">
              Mascote Nano
            </span>
            <span className="text-xs font-bold text-[#0C0A09] opacity-90 leading-tight block mt-0.5">
              Escolha um prato e toque em &quot;Ver Prato&quot; para cozinhar sem sujar a tela!
            </span>
          </div>
        </div>
      </div>

      {/* 3. DESTAQUE DO DIA HERO CARD */}
      {!searchQuery && (
        <div className="w-full bg-[#FFFFFF] neo-border neo-shadow-lg rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-0 transform hover:-translate-y-1.5 hover:shadow-2xl transition-all duration-300">
          <div className="lg:col-span-7 relative min-h-[260px] lg:min-h-[380px] bg-zinc-900 neo-border-b lg:neo-border-b-0 lg:neo-border-r overflow-hidden group">
            <img
              src={featuredRecipe.imageUrl}
              alt={featuredRecipe.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-between p-6">
              <span className="bg-[#F57820] text-white neo-border-sm px-3.5 py-1 rounded-xl text-xs font-black self-start font-display flex items-center gap-1.5">
                <Flame className="w-4 h-4 fill-white" />
                <span>Destaque da Semana</span>
              </span>

              <div className="flex items-center gap-3 text-white text-xs font-bold">
                <span className="bg-black/60 backdrop-blur-xs px-3 py-1.5 rounded-lg border border-white/20 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{featuredRecipe.time}</span>
                </span>
                <span className="bg-black/60 backdrop-blur-xs px-3 py-1.5 rounded-lg border border-white/20 flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-[#FED74C] fill-[#FED74C]" />
                  <span>{featuredRecipe.rating} ({featuredRecipe.reviewsCount} avaliações)</span>
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-[#FFF9F2]">
            <div>
              <span className="text-xs font-black text-[#F57820] uppercase font-display block mb-1">
                {featuredRecipe.category}
              </span>

              <h2 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display tracking-tight leading-snug mb-3">
                {featuredRecipe.title}
              </h2>

              <p className="text-xs sm:text-sm font-medium text-[#4A4A4A] leading-relaxed mb-4">
                {featuredRecipe.description}
              </p>

              <div className="flex flex-wrap gap-1.5 mb-6">
                {formatRecipeTags(featuredRecipe.tags).map((tag, idx) => (
                  <span
                    key={idx}
                    className="bg-white neo-border-sm px-2.5 py-1 rounded-lg text-xs font-bold text-[#0C0A09]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t-2 border-zinc-200">
              <div className="flex items-center gap-2">
                <img
                  src={featuredRecipe.author.avatar}
                  alt={featuredRecipe.author.name}
                  className="w-8 h-8 rounded-full border border-[#0C0A09] object-cover"
                />
                <span className="text-xs font-bold text-[#0C0A09]">{featuredRecipe.author.name}</span>
              </div>

              <button
                onClick={() => onSelectRecipe(featuredRecipe)}
                className="bg-[#F57820] hover:bg-[#D8620D] active:scale-95 text-white font-black text-xs sm:text-sm px-5 py-3 rounded-xl neo-border neo-shadow-sm font-display transition-all duration-200 cursor-pointer flex items-center gap-2"
              >
                <span>Ver Receita Completa</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BANNER MODO HANDS-FREE */}
      <div className="bg-[#E0F2FE] neo-border neo-shadow rounded-3xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transform hover:-translate-y-1 transition-all duration-300">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-white neo-border rounded-2xl flex items-center justify-center text-xl flex-shrink-0">
            <Hand className="w-6 h-6 text-[#0284C7]" />
          </div>
          <div>
            <div className="inline-block bg-[#0284C7] text-white text-[10px] font-black px-2.5 py-0.5 rounded-md neo-border-sm uppercase mb-1 font-display">
              Navegação Sem Contato
            </div>
            <h3 className="text-lg font-black text-[#0C0A09] font-display">
              Tecnologia Hands-Free (Visão de Gestos & Voz)
            </h3>
            <p className="text-xs font-medium text-[#4A4A4A] max-w-xl">
              Controle os passos da receita acenando a mão diante da câmera ou por voz sem engordurar o seu celular ou computador.
            </p>
          </div>
        </div>

        <button
          onClick={() => onTabChange('handsFree')}
          className="w-full md:w-auto bg-[#0C0A09] hover:bg-[#F57820] active:scale-95 text-white font-black text-xs sm:text-sm px-5 py-3 rounded-xl neo-border-sm transition-all duration-200 font-display cursor-pointer flex items-center justify-center gap-2 flex-shrink-0"
        >
          <span>Ver Comandos</span>
          <Hand className="w-4 h-4" />
        </button>
      </div>

      {/* GRID DE RECEITAS */}
      <div className="flex items-center justify-between mt-2">
        <h2 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display">
          Recomendadas para Você
        </h2>
        <span className="text-xs font-bold text-[#787878] bg-white neo-border-sm px-3 py-1 rounded-full">
          {filteredRecipes.length} receitas disponíveis
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRecipes.map((recipe) => (
          <div
            key={recipe.id}
            onClick={() => onSelectRecipe(recipe)}
            className="group bg-white neo-border neo-shadow rounded-3xl overflow-hidden cursor-pointer transform hover:-translate-y-2 hover:shadow-2xl active:scale-98 transition-all duration-300 flex flex-col justify-between"
          >
            <div className="h-48 w-full relative neo-border-b bg-zinc-800 overflow-hidden">
              <img
                src={recipe.imageUrl}
                alt={recipe.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end justify-between p-3">
                <span className="bg-white/90 backdrop-blur-xs neo-border-sm px-2.5 py-1 rounded-xl text-[11px] font-black text-[#0C0A09] flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#0C0A09]" />
                  <span>{recipe.time}</span>
                </span>

                <span className="bg-[#FED74C] neo-border-sm px-2.5 py-1 rounded-xl text-[11px] font-black text-[#0C0A09] flex items-center gap-1">
                  <Star className="w-3 h-3 text-[#0C0A09] fill-[#0C0A09]" />
                  <span>{recipe.rating}</span>
                </span>
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-black text-[#F57820] uppercase tracking-wider font-display block mb-1">
                  {recipe.category}
                </span>

                <h3 className="text-lg font-black text-[#0C0A09] font-display leading-snug mb-2.5 group-hover:text-[#F57820] transition-colors line-clamp-2">
                  {recipe.title}
                </h3>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  {recipe.tags.slice(0, 3).map((tag, idx) => (
                    <span
                      key={idx}
                      className="bg-[#FFF9F2] neo-border-sm px-2 py-0.5 rounded-md text-[10px] font-bold text-[#0C0A09]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t-2 border-zinc-100 flex items-center justify-between">
                <span className="text-xs font-bold text-[#4A4A4A]">
                  {recipe.difficulty} • {recipe.calories}
                </span>

                <span className="bg-[#FED74C] group-hover:bg-[#F57820] group-hover:text-white text-[#0C0A09] font-black text-xs px-3.5 py-1.5 rounded-xl neo-border-sm transition-all duration-200 font-display flex items-center gap-1">
                  <span>Ver Prato</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
