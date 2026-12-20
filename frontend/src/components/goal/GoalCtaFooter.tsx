'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import styles from './goal.module.css';

const NANO_CREW = [
  { src: '/avatars/nano/nano-patissier.png', alt: 'Nano Pâtissier' },
  { src: '/avatars/nano/nano-spicy.png', alt: 'Nano Picante' },
  { src: '/avatars/nano/nano-zen.png', alt: 'Nano Zen' },
];

/**
 * Chamada final para ação com a turma do Nano e rodapé institucional da landing page (/goal).
 */
export default function GoalCtaFooter() {
  return (
    <>
      <section className={`${styles.dotGridOrange} w-full py-16 sm:py-20 px-4 sm:px-6 lg:px-8`}>
        <div className="max-w-5xl mx-auto">
          <div className={`${styles.brutalCard} bg-[#FFFFFF] rounded-3xl p-8 sm:p-12 text-center flex flex-col items-center gap-6`}>
            {/* Trio de avatares oficiais do Nano */}
            <div className="flex items-center justify-center gap-4">
              {NANO_CREW.map((item, idx) => (
                <Image
                  key={item.src}
                  src={item.src}
                  alt={item.alt}
                  width={72}
                  height={72}
                  loading="eager"
                  className={`w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full border-[3px] border-[#0C0A09] shadow-[3px_3px_0px_#0C0A09] ${
                    idx === 1 ? '-translate-y-2' : idx === 0 ? '-rotate-6' : 'rotate-6'
                  }`}
                />
              ))}
            </div>

            <div className="max-w-2xl">
              <h2 className={`${styles.sectionTitle} font-black text-[#0C0A09] font-display mb-3`}>
                Pronto para cozinhar com mais autonomia?
              </h2>
              <p className="text-sm sm:text-base font-medium text-[#4A4A4A] leading-relaxed">
                Crie sua conta gratuita para salvar restrições, montar o cardápio semanal e ativar o modo hands-free completo — ou explore o feed agora mesmo.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 w-full sm:w-auto">
              <Link
                href="/register"
                className={`${styles.brutalBtn} min-h-[52px] w-full sm:w-auto bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] font-black text-sm sm:text-base px-7 py-3.5 rounded-2xl font-display inline-flex items-center justify-center gap-2 focus-visible:outline-3 focus-visible:outline-[#0C0A09] focus-visible:outline-offset-3`}
              >
                <span>Criar conta grátis</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              <Link
                href="/feed"
                className={`${styles.brutalBtn} min-h-[52px] w-full sm:w-auto bg-[#FFFFFF] hover:bg-[#FFF9F2] text-[#0C0A09] font-black text-sm sm:text-base px-7 py-3.5 rounded-2xl font-display inline-flex items-center justify-center gap-2 focus-visible:outline-3 focus-visible:outline-[#0C0A09] focus-visible:outline-offset-3`}
              >
                <span>Explorar o Feed</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="w-full bg-[#0C0A09] text-white py-12 px-4 sm:px-6 lg:px-8 border-t-[3px] border-[#0C0A09]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3 mb-3">
              <Image
                src="/tempera.webp"
                alt="Logo Tempera"
                width={38}
                height={38}
                className="w-9 h-9 border-2 border-[#FED74C] rounded-xl object-cover"
              />
              <span className="font-black text-2xl text-[#FED74C] font-display tracking-tight">
                Tempera
              </span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-300 font-medium max-w-sm leading-relaxed">
              Culinária acessível, inclusiva e assistida por voz, gestos e IA para o dia a dia.
            </p>
            <p className="text-xs text-zinc-400 font-semibold mt-4">
              Grupo Tempera • Etec Peruíbe
            </p>
          </div>

          <nav aria-label="Navegação do rodapé" className="md:col-span-4">
            <h3 className="text-xs font-black uppercase tracking-widest text-[#FED74C] font-display mb-3">
              Plataforma
            </h3>
            <ul className="grid grid-cols-2 gap-2.5 text-xs sm:text-sm font-bold text-zinc-200">
              <li>
                <Link href="/feed" className="hover:text-[#FED74C] transition-colors">
                  Explorar Receitas
                </Link>
              </li>
              <li>
                <Link href="/ai-fridge" className="hover:text-[#FED74C] transition-colors">
                  Geladeira IA
                </Link>
              </li>
              <li>
                <Link href="/meal-planner" className="hover:text-[#FED74C] transition-colors">
                  Cardápio Semanal
                </Link>
              </li>
              <li>
                <Link href="/shopping-list" className="hover:text-[#FED74C] transition-colors">
                  Lista de Compras
                </Link>
              </li>
            </ul>
          </nav>

          <div className="md:col-span-3">
            <h3 className="text-xs font-black uppercase tracking-widest text-[#FED74C] font-display mb-3">
              Acesso
            </h3>
            <ul className="flex flex-col gap-2.5 text-xs sm:text-sm font-bold text-zinc-200">
              <li>
                <Link href="/login" className="hover:text-[#FED74C] transition-colors">
                  Entrar
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[#FED74C] transition-colors">
                  Criar Conta
                </Link>
              </li>
              <li>
                <Link href="/profile#acessibilidade" className="hover:text-[#FED74C] transition-colors">
                  Acessibilidade
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </>
  );
}
