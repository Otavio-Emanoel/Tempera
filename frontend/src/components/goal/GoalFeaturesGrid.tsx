'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Hand, Mic, UtensilsCrossed, Eye, ArrowRight } from 'lucide-react';
import { api } from '../../services/api';

interface GoalFeature {
  id: 'gestures' | 'voice' | 'fridge' | 'accessibility';
  title: string;
  description: string;
  tag: string;
  iconBoxClassName: string;
  icon: React.ReactNode;
}

const GOAL_FEATURES: GoalFeature[] = [
  {
    id: 'gestures',
    title: 'Navegação por Gestos',
    description:
      'Avance ou volte os passos de cada receita apenas movimentando a mão diante da câmera, sem precisar encostar na tela.',
    tag: 'Sem sujeira na tela',
    iconBoxClassName: 'w-14 h-14 bg-[#FED74C] neo-border rounded-2xl flex items-center justify-center text-2xl mb-4',
    icon: <Hand className="w-7 h-7 text-[#0C0A09]" />,
  },
  {
    id: 'voice',
    title: 'Comandos por Voz Nativos',
    description:
      'Controle o preparo falando naturalmente: peça para repetir instruções, listar ingredientes ou consultar o tempo de cada etapa.',
    tag: 'Hands-Free Culinário',
    iconBoxClassName: 'w-14 h-14 bg-[#F57820] neo-border rounded-2xl flex items-center justify-center text-2xl mb-4 text-white',
    icon: <Mic className="w-7 h-7 text-white" />,
  },
  {
    id: 'fridge',
    title: 'Adaptação Inteligente',
    description:
      'Filtros e sugestões personalizadas para intolerâncias, alergias alimentares, aversões a texturas e aproveitamento da sua despensa.',
    tag: 'Receitas Personalizadas',
    iconBoxClassName: 'w-14 h-14 bg-[#FED74C] neo-border rounded-2xl flex items-center justify-center text-2xl mb-4',
    icon: <UtensilsCrossed className="w-7 h-7 text-[#F57820]" />,
  },
  {
    id: 'accessibility',
    title: 'Acessibilidade Visual',
    description:
      'Interface com alto contraste, contornos nítidos e opção de fonte ampliada para facilitar a leitura durante todo o preparo.',
    tag: 'Acessibilidade Total',
    iconBoxClassName: 'w-14 h-14 bg-[#0C0A09] neo-border rounded-2xl flex items-center justify-center text-2xl mb-4 text-white',
    icon: <Eye className="w-7 h-7 text-white" />,
  },
];

/**
 * Grade de recursos e diferenciais de acessibilidade da landing page.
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

  const getFeatureHref = (id: GoalFeature['id']): string => {
    switch (id) {
      case 'gestures':
        return demoRecipeId ? `/recipes/${demoRecipeId}/cook` : '/feed';
      case 'voice':
        return '/feed';
      case 'fridge':
        return '/ai-fridge';
      case 'accessibility':
        return '/profile#acessibilidade';
    }
  };

  return (
    <section id="recursos" className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="text-center mb-12">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#0C0A09] font-display tracking-tight mb-3">
          Por que o Tempera faz a diferença?
        </h2>
        <p className="text-sm sm:text-base text-[#4A4A4A] font-medium max-w-xl mx-auto">
          Desenvolvido para eliminar barreiras na cozinha com usabilidade e acessibilidade total.
        </p>
      </div>

      {/* Grid 4 Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {GOAL_FEATURES.map((feature) => (
          <Link
            key={feature.title}
            href={getFeatureHref(feature.id)}
            className="group bg-white p-8 rounded-3xl neo-border neo-shadow-lg flex flex-col justify-between transform hover:-translate-y-1 active:translate-y-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FED74C]"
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
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
