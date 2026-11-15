'use client';

import React from 'react';
import { Hand, Mic, Sparkles, Eye, ArrowRight } from 'lucide-react';

interface GoalFeature {
  title: string;
  description: string;
  tag: string;
  iconBoxClassName: string;
  icon: React.ReactNode;
}

const GOAL_FEATURES: GoalFeature[] = [
  {
    title: 'Navegação por Gestos',
    description:
      'Utilizando visões computacionais avançadas do MediaPipe Hands, avance passos de receitas apenas acenando a mão diante da câmera sem encostar na tela.',
    tag: 'Sem sujeira na tela',
    iconBoxClassName: 'w-14 h-14 bg-[#FED74C] neo-border rounded-2xl flex items-center justify-center text-2xl mb-4',
    icon: <Hand className="w-7 h-7 text-[#0C0A09]" />,
  },
  {
    title: 'Comandos por Voz Nativos',
    description:
      'Interaja com o assistente por Web Speech API. Peça para repetir instruções, listar ingredientes ou ajustar o tempo do cronômetro oralmente.',
    tag: 'Hands-Free Culinário',
    iconBoxClassName: 'w-14 h-14 bg-[#F57820] neo-border rounded-2xl flex items-center justify-center text-2xl mb-4 text-white',
    icon: <Mic className="w-7 h-7 text-white" />,
  },
  {
    title: 'Inteligência Culinária IA',
    description:
      'Algoritmos inteligentes do Tempera adaptam substituições de ingredientes para intolerâncias, alergias ou dietas especiais.',
    tag: 'Receitas Personalizadas',
    iconBoxClassName: 'w-14 h-14 bg-[#FED74C] neo-border rounded-2xl flex items-center justify-center text-2xl mb-4',
    icon: <Sparkles className="w-7 h-7 text-[#F57820]" />,
  },
  {
    title: 'Acessibilidade Neo-Brutalist',
    description:
      'Design com alto contraste WCAG AAA, contornos pretos sólidos e tamanhos de texto dinâmicos facilitando a leitura de pessoas com baixa visão.',
    tag: 'Acessibilidade Total',
    iconBoxClassName: 'w-14 h-14 bg-[#0C0A09] neo-border rounded-2xl flex items-center justify-center text-2xl mb-4 text-white',
    icon: <Eye className="w-7 h-7 text-white" />,
  },
];

/**
 * Grade de recursos e diferenciais de acessibilidade e IA da página /goal.
 */
export default function GoalFeaturesGrid() {
  return (
    <section id="recursos" className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="text-center mb-12">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#0C0A09] font-display tracking-tight mb-3">
          Por que o Tempera é revolucionário?
        </h2>
        <p className="text-sm sm:text-base text-[#4A4A4A] font-medium max-w-xl mx-auto">
          Desenvolvido para eliminar barreiras na cozinha com usabilidade e acessibilidade total.
        </p>
      </div>

      {/* Grid 4 Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {GOAL_FEATURES.map((feature) => (
          <div
            key={feature.title}
            className="bg-white p-8 rounded-3xl neo-border neo-shadow-lg flex flex-col justify-between transform hover:-translate-y-1 transition-all"
          >
            <div>
              <div className={feature.iconBoxClassName}>
                {feature.icon}
              </div>
              <h3 className="text-2xl font-black text-[#0C0A09] font-display mb-2">{feature.title}</h3>
              <p className="text-sm font-medium text-[#4A4A4A] leading-relaxed">
                {feature.description}
              </p>
            </div>
            <span className="mt-6 text-xs font-black text-[#F57820] uppercase font-display flex items-center gap-1">
              <span>{feature.tag}</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
