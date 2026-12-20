'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Hand,
  Mic,
  UtensilsCrossed,
  Eye,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Check,
} from 'lucide-react';
import { api } from '../../services/api';
import styles from './goal.module.css';

const VOICE_COMMANDS = ['"Próximo passo"', '"Repetir"', '"Ingredientes"', '"Cronômetro"'];
const DIETARY_TAGS = ['Sem Glúten', 'Zero Lactose', 'Textura Macia', 'Baixo Sódio', 'Iniciante'];
const WAVE_BARS = [45, 85, 60, 100, 72, 92, 52, 78, 42];

/**
 * Grade Bento assimétrica de recursos e diferenciais de acessibilidade da landing page (/goal).
 */
export default function GoalFeaturesGrid() {
  const [demoRecipeId, setDemoRecipeId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api.recipes
      .list({ limit: 1 })
      .then((res) => {
        if (active && res.items?.[0]?.id) {
          setDemoRecipeId(res.items[0].id);
        }
      })
      .catch(() => {
        // Fallback silencioso para /feed caso o catálogo não esteja disponível
      });

    return () => {
      active = false;
    };
  }, []);

  const gesturesHref = demoRecipeId ? `/recipes/${demoRecipeId}/cook` : '/feed';

  return (
    <section id="recursos" className="w-full bg-[#FFF9F2] border-b-[3px] border-[#0C0A09] py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className={`${styles.scrollReveal} text-center max-w-2xl mx-auto mb-12`}>
          <div className="inline-flex items-center gap-2 bg-[#FED74C] text-[#0C0A09] neo-border-sm px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider font-display mb-4">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Recursos Principais</span>
          </div>
          <h2 className={`${styles.sectionTitle} font-black text-[#0C0A09] font-display mb-3`}>
            Por que o Tempera faz a diferença?
          </h2>
          <p className="text-sm sm:text-base text-[#4A4A4A] font-medium leading-relaxed">
            Projetado para eliminar barreiras motoras, visuais e sensoriais na bancada — clique em qualquer pilar para abrir direto no app.
          </p>
        </div>

        {/* Bento Grid Assimétrico (7+5 e 5+7) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Card 1: Gestos sem Toque (lg:col-span-7) */}
          <Link
            href={gesturesHref}
            className={`${styles.brutalCard} ${styles.brutalCardHover} lg:col-span-7 group bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 focus-visible:outline-3 focus-visible:outline-[#0C0A09] focus-visible:outline-offset-4`}
          >
            <div>
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="w-14 h-14 bg-[#FED74C] neo-border rounded-2xl flex items-center justify-center shrink-0">
                  <Hand className="w-7 h-7 text-[#0C0A09]" aria-hidden="true" />
                </div>
                <span className="bg-[#FFF9F2] text-[#0C0A09] neo-border-sm px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider font-display">
                  Modo Cozinha
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display mb-2">
                Navegação por Gestos
              </h3>
              <p className="text-sm sm:text-base font-medium text-[#4A4A4A] leading-relaxed max-w-xl">
                Avance ou volte os passos de cada receita apenas movimentando a mão diante da câmera, sem encostar a mão suja na tela.
              </p>
            </div>

            {/* Mini preview visual do navegador de passos */}
            <div className="bg-[#FFF9F2] neo-border-sm rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <span className="bg-[#FFFFFF] text-[#0C0A09] border-2 border-[#0C0A09] px-3 py-1.5 rounded-xl text-xs font-black font-display inline-flex items-center gap-1.5">
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Voltar</span>
              </span>
              <span className="text-xs font-black uppercase tracking-wider text-[#0C0A09] font-display">
                Passo 2 de 4 • Em foco
              </span>
              <span className="bg-[#FED74C] text-[#0C0A09] border-2 border-[#0C0A09] px-3 py-1.5 rounded-xl text-xs font-black font-display inline-flex items-center gap-1.5 shadow-[2px_2px_0px_#0C0A09]">
                <span>Próximo</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </div>

            <span className={`text-xs font-black uppercase tracking-wider font-display inline-flex items-center gap-1.5 ${styles.accentText}`}>
              <span>Sem sujeira na tela</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </Link>

          {/* Card 2: Comandos por Voz (lg:col-span-5) */}
          <Link
            href="/feed"
            className={`${styles.brutalCard} ${styles.brutalCardHover} lg:col-span-5 group bg-[#F57820] rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 focus-visible:outline-3 focus-visible:outline-[#0C0A09] focus-visible:outline-offset-4`}
          >
            <div>
              <div className="w-14 h-14 bg-[#FFFFFF] neo-border rounded-2xl flex items-center justify-center mb-5">
                <Mic className="w-7 h-7 text-[#0C0A09]" aria-hidden="true" />
              </div>

              <h3 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display mb-2">
                Comandos por Voz
              </h3>
              <p className="text-sm sm:text-base font-bold text-[#0C0A09] leading-relaxed">
                Fale naturalmente para repetir instruções, listar ingredientes ou consultar o tempo de cada etapa.
              </p>
            </div>

            {/* Preview visual de onda de voz + comandos */}
            <div className="space-y-3">
              <div className="flex items-end gap-2 h-14 px-4 py-2.5 bg-[#0C0A09] rounded-xl border-2 border-[#0C0A09]" aria-hidden="true">
                {WAVE_BARS.map((height, idx) => (
                  <span
                    key={idx}
                    className={`${styles.voiceBar} ${styles.voiceBarAnimated} flex-1 rounded-full bg-[#FED74C]`}
                    style={{
                      height: `${height}%`,
                      animationDelay: `${idx * 110}ms`,
                    }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {VOICE_COMMANDS.map((cmd) => (
                  <span
                    key={cmd}
                    className="bg-[#FFFFFF] text-[#0C0A09] border-2 border-[#0C0A09] px-2.5 py-1 rounded-lg text-[11px] font-black font-display"
                  >
                    {cmd}
                  </span>
                ))}
              </div>
            </div>

            <span className="text-xs font-black uppercase tracking-wider text-[#0C0A09] font-display inline-flex items-center gap-1.5">
              <span>Hands-Free Culinário</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </Link>

          {/* Card 3: Acessibilidade Visual (lg:col-span-5) */}
          <Link
            href="/profile#acessibilidade"
            className={`${styles.brutalCard} ${styles.brutalCardHover} lg:col-span-5 group bg-[#0C0A09] text-[#FFFFFF] rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 focus-visible:outline-3 focus-visible:outline-[#FED74C] focus-visible:outline-offset-4`}
          >
            <div>
              <div className="w-14 h-14 bg-[#FED74C] border-2 border-[#FFFFFF] rounded-2xl flex items-center justify-center mb-5">
                <Eye className="w-7 h-7 text-[#0C0A09]" aria-hidden="true" />
              </div>

              <h3 className="text-2xl sm:text-3xl font-black text-[#FFFFFF] font-display mb-2">
                Acessibilidade Visual
              </h3>
              <p className="text-sm sm:text-base font-medium text-zinc-200 leading-relaxed">
                Modo de alto contraste, contornos nítidos e fonte ampliada para leitura confortável à distância na cozinha.
              </p>
            </div>

            {/* Preview visual de escala tipográfica e contraste */}
            <div className="grid grid-cols-2 gap-3" aria-hidden="true">
              <div className="bg-[#1F1F26] border-2 border-[#FED74C] rounded-2xl p-3 text-center">
                <span className="text-2xl font-black text-[#FED74C] font-display block leading-none">
                  Aa+
                </span>
                <span className="text-[11px] font-bold text-zinc-200 block mt-1.5">
                  Fonte ampliada
                </span>
              </div>
              <div className="bg-[#FED74C] border-2 border-[#FFFFFF] rounded-2xl p-3 text-center">
                <span className="text-2xl font-black text-[#0C0A09] font-display block leading-none">
                  AAA
                </span>
                <span className="text-[11px] font-black text-[#0C0A09] block mt-1.5">
                  Alto contraste
                </span>
              </div>
            </div>

            <span className="text-xs font-black uppercase tracking-wider text-[#FED74C] font-display inline-flex items-center gap-1.5">
              <span>Abrir ajustes de acessibilidade</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </Link>

          {/* Card 4: Adaptação Inteligente (lg:col-span-7) */}
          <Link
            href="/ai-fridge"
            className={`${styles.brutalCard} ${styles.brutalCardHover} lg:col-span-7 group bg-[#FED74C] rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 focus-visible:outline-3 focus-visible:outline-[#0C0A09] focus-visible:outline-offset-4`}
          >
            <div>
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="w-14 h-14 bg-[#FFFFFF] neo-border rounded-2xl flex items-center justify-center shrink-0">
                  <UtensilsCrossed className="w-7 h-7 text-[#0C0A09]" aria-hidden="true" />
                </div>
                <span className="bg-[#0C0A09] text-[#FED74C] px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider font-display">
                  Geladeira IA
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display mb-2">
                Adaptação Inteligente
              </h3>
              <p className="text-sm sm:text-base font-bold text-[#0C0A09] leading-relaxed max-w-xl">
                Sugestões e substituições seguras para intolerâncias, alergias alimentares, aversões a texturas e aproveitamento da sua despensa.
              </p>
            </div>

            {/* Preview visual de filtros inclusivos */}
            <div className="flex flex-wrap gap-2">
              {DIETARY_TAGS.map((tag) => (
                <span
                  key={tag}
                  className="bg-[#FFFFFF] text-[#0C0A09] border-2 border-[#0C0A09] px-3 py-1.5 rounded-xl text-xs font-black font-display inline-flex items-center gap-1.5 shadow-[2px_2px_0px_#0C0A09]"
                >
                  <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                  <span>{tag}</span>
                </span>
              ))}
            </div>

            <span className="text-xs font-black uppercase tracking-wider text-[#0C0A09] font-display inline-flex items-center gap-1.5">
              <span>Ir para a Geladeira IA</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
