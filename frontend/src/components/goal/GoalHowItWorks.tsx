'use client';

import React from 'react';
import Image from 'next/image';
import { SlidersHorizontal, ChefHat, Trophy } from 'lucide-react';
import styles from './goal.module.css';

const STEPS = [
  {
    number: '01',
    title: 'Configure seu perfil e despensa',
    description:
      'Marque alergias, intolerâncias, texturas que prefere evitar e os ingredientes que já tem em casa.',
    avatar: '/avatars/nano/nano-healthy.png',
    avatarAlt: 'Nano saudável com detalhes verdes',
    icon: SlidersHorizontal,
    badgeBg: 'bg-[#FED74C]',
  },
  {
    number: '02',
    title: 'Cozinhe sem tocar na tela',
    description:
      'Abra o modo cozinha em tela cheia com leitura em voz alta, comandos falados, gestos pela câmera e cronômetro.',
    avatar: '/avatars/nano/nano-classic.png',
    avatarAlt: 'Nano clássico com chapéu de chef',
    icon: ChefHat,
    badgeBg: 'bg-[#F57820]',
  },
  {
    number: '03',
    title: 'Organize, avalie e evolua',
    description:
      'Planeje a semana, exporte a lista de compras por corredor e registre seus pratos para desbloquear conquistas.',
    avatar: '/avatars/nano/nano-star.png',
    avatarAlt: 'Nano cinco estrelas com gravata borboleta',
    icon: Trophy,
    badgeBg: 'bg-[#FFFFFF]',
  },
];

/**
 * Seção "Como funciona" em 3 passos numerados com identidade visual Neo-Brutalista e família Nano.
 */
export default function GoalHowItWorks() {
  return (
    <section
      id="como-funciona"
      className={`${styles.dotGridYellow} w-full border-b-[3px] border-[#0C0A09] py-16 sm:py-20 px-4 sm:px-6 lg:px-8`}
    >
      <div className="max-w-6xl mx-auto">
        <div className={`${styles.scrollReveal} flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12`}>
          <div>
            <span className="inline-block bg-[#0C0A09] text-[#FED74C] text-xs font-black uppercase tracking-widest px-4 py-1.5 rounded-full font-display mb-4">
              Do ingrediente ao prato
            </span>
            <h2 className={`${styles.sectionTitle} font-black text-[#0C0A09] font-display`}>
              Como funciona na prática
            </h2>
          </div>
          <p className="text-sm sm:text-base font-bold text-[#0C0A09] max-w-md leading-relaxed">
            Três passos diretos para transformar a rotina na cozinha em uma experiência mais leve, segura e acessível.
          </p>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STEPS.map(({ number, title, description, avatar, avatarAlt, icon: Icon, badgeBg }) => (
            <li
              key={number}
              className={`${styles.brutalCard} ${styles.brutalCardHover} bg-[#FFFFFF] rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5`}
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <span
                    className={`${badgeBg} text-[#0C0A09] neo-border-sm px-3.5 py-1 rounded-xl text-xl font-black font-display shadow-[2px_2px_0px_#0C0A09]`}
                  >
                    {number}
                  </span>
                  <Image
                    src={avatar}
                    alt={avatarAlt}
                    width={64}
                    height={64}
                    loading="eager"
                    className="w-16 h-16 rounded-full border-[3px] border-[#0C0A09] shadow-[3px_3px_0px_#0C0A09] shrink-0"
                  />
                </div>

                <h3 className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display mb-2">
                  {title}
                </h3>
                <p className="text-sm font-medium text-[#4A4A4A] leading-relaxed">
                  {description}
                </p>
              </div>

              <div className="pt-3 border-t-2 border-dashed border-[#0C0A09]/25 flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#0C0A09] font-display">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Etapa {number} de 03</span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
