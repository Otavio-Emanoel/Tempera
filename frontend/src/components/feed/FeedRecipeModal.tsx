'use client';

import React, { useState } from 'react';
import {
  Hand,
  Clock,
  Play,
  Check,
  X,
  ArrowRight,
} from 'lucide-react';
import TemperaVideoPlayer from '../recipes/TemperaVideoPlayer';
import type { RecipeItem } from '../../data/mockRecipes';

interface FeedRecipeModalProps {
  recipe: RecipeItem;
  onClose: () => void;
}

/**
 * Modal de detalhes da receita no FeedScreen com player de vídeo e modo cozinha passo a passo.
 */
export default function FeedRecipeModal({ recipe, onClose }: FeedRecipeModalProps) {
  const [activeCookingStepIndex, setActiveCookingStepIndex] = useState(0);
  const [isCookingMode, setIsCookingMode] = useState(false);
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);

  return (
    <div
      className="fixed z-50 bg-[#0C0A09]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 select-none animate-fade-in"
      style={{ top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white neo-border neo-shadow-lg rounded-3xl overflow-hidden flex flex-col max-h-[92vh] animate-spring-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 neo-border-b bg-[#FFF9F2] flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black bg-[#FED74C] px-2.5 py-0.5 rounded-md neo-border-sm uppercase font-display">
              {recipe.category}
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display mt-1">
              {recipe.title}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 bg-white neo-border-sm rounded-full font-black text-sm text-[#0C0A09] flex items-center justify-center hover:bg-[#FED74C] active:scale-90 transition-all duration-200 cursor-pointer flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-6">
          <div className="w-full h-56 sm:h-72 bg-black rounded-2xl neo-border relative overflow-hidden group">
            {isPlayingVideo ? (
              <TemperaVideoPlayer
                src={recipe.videoUrl}
                poster={recipe.imageUrl}
                title={recipe.title}
                autoPlay
              />
            ) : (
              <div className="relative w-full h-full">
                <img
                  src={recipe.imageUrl}
                  alt={recipe.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <button
                    onClick={() => setIsPlayingVideo(true)}
                    className="bg-[#FED74C] hover:bg-[#F57820] hover:text-[#FFFFFF] active:scale-95 text-[#0C0A09] font-black px-6 py-3 rounded-2xl neo-border neo-shadow transition-all duration-200 cursor-pointer font-display flex items-center gap-2.5 transform hover:scale-105"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    <span>Assistir Vídeo do Preparo</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-[#E0F2FE] neo-border-sm p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-[#16A34A] animate-ping" />
              <span className="text-xs font-black text-[#0C0A09] font-display">
                Modo Viva-Voz e Gestos Habilitado
              </span>
            </div>
            <span className="text-xs font-bold text-[#0284C7] bg-white px-3 py-1 rounded-xl neo-border-sm flex items-center gap-1.5">
              <Hand className="w-3.5 h-3.5" />
              <span>Acene diante da câmera</span>
            </span>
          </div>

          {isCookingMode ? (
            <div className="bg-[#FFF9F2] neo-border neo-shadow p-6 rounded-3xl flex flex-col gap-4 animate-spring-pop">
              <div className="flex items-center justify-between border-b-2 border-zinc-200 pb-3">
                <span className="text-xs font-black bg-[#F57820] text-white px-3 py-1 rounded-xl font-display">
                  Passo {activeCookingStepIndex + 1} de {recipe.steps.length}
                </span>
                <button
                  onClick={() => setIsCookingMode(false)}
                  className="text-xs font-bold text-[#787878] hover:text-[#0C0A09] underline"
                >
                  Sair do Modo Cozinha
                </button>
              </div>

              <h3 className="text-xl font-black text-[#0C0A09] font-display">
                {recipe.steps[activeCookingStepIndex]?.title}
              </h3>

              <p className="text-sm font-semibold text-[#0C0A09] leading-relaxed bg-white p-4 rounded-2xl neo-border-sm">
                {recipe.steps[activeCookingStepIndex]?.description}
              </p>

              <div className="flex items-center justify-between pt-2">
                <button
                  disabled={activeCookingStepIndex === 0}
                  onClick={() => setActiveCookingStepIndex(activeCookingStepIndex - 1)}
                  className="bg-white disabled:opacity-40 active:scale-95 font-black text-xs px-4 py-2.5 rounded-xl neo-border-sm font-display cursor-pointer transition-all duration-200"
                >
                  ← Passo Anterior
                </button>

                <button
                  disabled={activeCookingStepIndex === recipe.steps.length - 1}
                  onClick={() => setActiveCookingStepIndex(activeCookingStepIndex + 1)}
                  className="bg-[#FED74C] hover:bg-[#F57820] hover:text-white active:scale-95 disabled:opacity-40 font-black text-xs px-5 py-2.5 rounded-xl neo-border neo-shadow-sm font-display cursor-pointer transition-all duration-200 flex items-center gap-1.5"
                >
                  <span>Próximo Passo</span>
                  <Hand className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <h3 className="text-base font-black text-[#0C0A09] font-display mb-3">
                  Ingredientes Requeridos ({recipe.ingredients.length} itens):
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {recipe.ingredients.map((ing, idx) => (
                    <li
                      key={idx}
                      className="bg-[#FFF9F2] neo-border-sm px-3.5 py-2.5 rounded-xl text-xs font-bold text-[#0C0A09] flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                        <span>{ing.item}</span>
                      </span>
                      <span className="text-[#F57820] font-black">{ing.amount}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-base font-black text-[#0C0A09] font-display mb-3">
                  Etapas de Preparo ({recipe.steps.length} etapas):
                </h3>
                <div className="flex flex-col gap-3">
                  {recipe.steps.map((step) => (
                    <div
                      key={step.stepNumber}
                      className="bg-white neo-border-sm p-4 rounded-2xl flex items-start gap-3"
                    >
                      <span className="w-7 h-7 bg-[#F57820] text-white font-black text-xs rounded-xl flex items-center justify-center flex-shrink-0 font-display mt-0.5">
                        {step.stepNumber}
                      </span>
                      <div className="flex-1">
                        <h4 className="text-xs font-black text-[#0C0A09] font-display mb-0.5">
                          {step.title}
                        </h4>
                        <p className="text-xs font-medium text-[#4A4A4A] leading-relaxed">
                          {step.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="p-4 bg-[#FFF9F2] neo-border-t flex items-center justify-between">
          <span className="text-xs font-bold text-[#787878] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#0C0A09]" />
            <span>Tempo total: {recipe.time} • {recipe.calories}</span>
          </span>
          <button
            onClick={() => {
              setIsCookingMode(true);
              setActiveCookingStepIndex(0);
            }}
            className="bg-[#F57820] hover:bg-[#D8620D] active:scale-95 text-white font-black text-xs sm:text-sm px-6 py-3 rounded-xl neo-border neo-shadow-sm font-display transition-all duration-200 cursor-pointer flex items-center gap-2"
          >
            <span>Cozinhar</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
