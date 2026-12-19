'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import styles from './goal.module.css';

/**
 * Cabeçalho fixo Neo-Brutalista da landing page (/goal) com navegação de âncoras e atalhos principais.
 */
export default function GoalHeader() {
  return (
    <header className="w-full bg-[#FFFFFF] border-b-[3px] border-[#0C0A09] px-4 sm:px-6 lg:px-8 py-3 sticky top-0 z-40">
      <a href="#conteudo-principal" className={styles.skipLink}>
        Pular para o conteúdo principal
      </a>

      <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
        <Link
          href="/"
          className="flex items-center gap-3 group shrink-0 focus-visible:outline-3 focus-visible:outline-[#0C0A09] focus-visible:outline-offset-4 rounded-xl"
        >
          <Image
            src="/tempera.webp"
            alt="Logo Tempera"
            width={42}
            height={42}
            className="w-10 h-10 sm:w-[42px] sm:h-[42px] neo-border-sm rounded-xl object-cover neo-shadow-sm flex-shrink-0 transition-transform duration-200 group-hover:-rotate-3 group-hover:scale-105"
            priority
          />
          <div>
            <span className="font-black text-xl sm:text-2xl text-[#0C0A09] font-display tracking-tight block leading-none">
              Tempera
            </span>
            <span className={`text-[10px] font-black uppercase tracking-widest block mt-0.5 ${styles.accentText}`}>
              Culinária Acessível
            </span>
          </div>
        </Link>

        <nav
          aria-label="Seções da página"
          className="hidden md:flex items-center gap-1 bg-[#FFF9F2] neo-border-sm rounded-2xl p-1"
        >
          <a
            href="#simulador"
            className="px-3.5 py-2 rounded-xl text-xs font-black font-display text-[#0C0A09] hover:bg-[#FED74C] transition-colors focus-visible:outline-2 focus-visible:outline-[#0C0A09]"
          >
            Geladeira
          </a>
          <a
            href="#recursos"
            className="px-3.5 py-2 rounded-xl text-xs font-black font-display text-[#0C0A09] hover:bg-[#FED74C] transition-colors focus-visible:outline-2 focus-visible:outline-[#0C0A09]"
          >
            Recursos
          </a>
          <a
            href="#como-funciona"
            className="px-3.5 py-2 rounded-xl text-xs font-black font-display text-[#0C0A09] hover:bg-[#FED74C] transition-colors focus-visible:outline-2 focus-visible:outline-[#0C0A09]"
          >
            Como funciona
          </a>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/login"
            className="hidden sm:inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-black font-display text-[#0C0A09] hover:bg-[#FFF9F2] border-2 border-transparent hover:border-[#0C0A09] transition-colors focus-visible:outline-3 focus-visible:outline-[#0C0A09] focus-visible:outline-offset-2"
          >
            Entrar
          </Link>

          <Link
            href="/feed"
            className={`${styles.brutalBtnSm} min-h-[44px] bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] font-black text-xs sm:text-sm px-4 sm:px-5 py-2 rounded-xl cursor-pointer font-display inline-flex items-center gap-2 focus-visible:outline-3 focus-visible:outline-[#0C0A09] focus-visible:outline-offset-2`}
          >
            <span>Abrir Feed</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
