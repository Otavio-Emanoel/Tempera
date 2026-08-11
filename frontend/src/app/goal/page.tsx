'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Hand,
  Mic,
  Sparkles,
  Eye,
  ChefHat,
  Check,
  ArrowRight,
  Lock,
  BookOpen,
  Flame,
  Star,
  Clock,
  RefreshCw,
  Trophy,
  User,
  CheckCircle,
} from 'lucide-react';
import { NanoMascot } from '../../components/mascot/NanoMascot';

export default function GoalPage() {
  // Estado do Mascote Nano no Hero
  const [mascotState, setMascotState] = useState<'idle' | 'happy' | 'laughing' | 'recovering'>('idle');
  const [mascotToast, setMascotToast] = useState('Oi! Eu sou o Nano! 🐥');

  // Estados do Simulador de Receita com IA
  const [availableIngredients, setAvailableIngredients] = useState<string[]>([
    'Ovos',
    'Tomate',
    'Frango',
    'Batata',
    'Cebola',
    'Azeite',
    'Abobrinha',
    'Queijo',
  ]);
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>(['Ovos', 'Tomate']);
  const [customIngredient, setCustomIngredient] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedRecipe, setGeneratedRecipe] = useState<{
    title: string;
    ingredients: string[];
    steps: string[];
    time: string;
    difficulty: string;
  } | null>(null);

  const handlePlaygroundMascot = (state: 'happy' | 'laughing') => {
    if (mascotState !== 'idle') return;
    setMascotState(state);

    if (state === 'happy') {
      setMascotToast('Vamos cozinhar juntas receitas deliciosas!');
    } else {
      setMascotToast('HAHAHAHA!! Adoro cozinhar sem sujar as mãos!');
    }

    setTimeout(() => setMascotState('recovering'), 1200);
    setTimeout(() => {
      setMascotState('idle');
      setMascotToast('Oi! Eu sou o Nano! 🐥');
    }, 1800);
  };

  const toggleIngredient = (item: string) => {
    if (selectedIngredients.includes(item)) {
      setSelectedIngredients(selectedIngredients.filter((i) => i !== item));
    } else {
      setSelectedIngredients([...selectedIngredients, item]);
    }
  };

  const handleAddCustomIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customIngredient.trim()) return;
    const item = customIngredient.trim();
    if (!availableIngredients.includes(item)) {
      setAvailableIngredients([...availableIngredients, item]);
    }
    if (!selectedIngredients.includes(item)) {
      setSelectedIngredients([...selectedIngredients, item]);
    }
    setCustomIngredient('');
  };

  const handleGenerateRecipe = () => {
    if (selectedIngredients.length === 0) return;
    setIsGenerating(true);

    setTimeout(() => {
      setIsGenerating(false);
      const itemsStr = selectedIngredients.slice(0, 3).join(', ');
      setGeneratedRecipe({
        title: `Omelete Gourmet Adaptada com ${itemsStr}`,
        ingredients: [
          ...selectedIngredients,
          'Orégano e ervas finas',
          'Pitada de sal rosa',
        ],
        steps: [
          'Higienize bem os ingredientes e corte o tomate em cubos finos.',
          `Bata 2 ovos com as ervas finas em uma tigela por 1 minuto.`,
          'Aqueça a frigideira com uma colher de azeite em fogo médio.',
          `Incorpore os ingredientes (${selectedIngredients.join(', ')}) e dobre ao meio quando as bordas dourarem.`,
          'Sirva com o suporte do modo viva-voz ativado!',
        ],
        time: '12 min',
        difficulty: 'Fácil',
      });
    }, 1200);
  };

  return (
    <div className="min-h-screen w-full bg-[#FFF9F2] text-[#0C0A09] flex flex-col select-none animate-page-enter">
      
      {/* 1. NAVBAR SUPERIOR */}
      <header className="w-full bg-[#FFFFFF] neo-border-b px-4 sm:px-8 py-3.5 sticky top-0 z-30 flex items-center justify-between shadow-xs">
        <Link href="/" className="flex items-center gap-3 group">
          <Image
            src="/tempera.webp"
            alt="Logo Tempera"
            width={40}
            height={40}
            className="w-10 h-10 neo-border-sm rounded-xl object-cover neo-shadow-sm flex-shrink-0 group-hover:scale-105 transition-transform"
            priority
          />
          <div>
            <span className="font-black text-xl sm:text-2xl text-[#0C0A09] font-display tracking-wide block leading-none">
              Tempera
            </span>
            <span className="text-[10px] font-bold text-[#F57820] uppercase tracking-wider">
              Projeto /goal & TCC
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="bg-[#FED74C] hover:bg-[#E5C038] active:scale-95 text-[#0C0A09] font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl neo-border neo-shadow-sm transition-all duration-200 cursor-pointer font-display flex items-center gap-2"
          >
            <span>Ir para o Feed</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* 2. HERO PRINCIPAL DO OBJETIVO DO PROJETO */}
      <section className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 flex flex-col lg:flex-row items-center justify-between gap-12">
        
        {/* Lado Esquerdo: Textos do /goal */}
        <div className="flex-1 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 bg-[#F57820] text-white neo-border-sm px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider font-display mb-4">
            <Trophy className="w-4 h-4 text-white" />
            <span>Objetivo do Projeto (/goal)</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#0C0A09] font-display tracking-tight leading-tight mb-4">
            Culinária Inclusiva com Visão & Voz
          </h1>

          <p className="text-sm sm:text-base md:text-lg font-medium text-[#4A4A4A] max-w-2xl leading-relaxed mb-8">
            O <strong className="text-[#0C0A09] font-black">Tempera</strong> é um ecossistema de gastronomia adaptativa criado por estudantes da Etec Peruíbe para ajudar pessoas com intolerâncias alimentares e deficiências motoras/visuais a cozinhar com autonomia total sem tocar na tela do dispositivo.
          </p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
            <a
              href="#simulador"
              className="bg-[#F57820] hover:bg-[#D8620D] active:scale-95 text-white font-black text-sm sm:text-base px-6 py-3.5 rounded-2xl neo-border neo-shadow font-display transition-all duration-200 cursor-pointer flex items-center gap-2"
            >
              <span>Testar Simulador de IA</span>
              <Sparkles className="w-4 h-4" />
            </a>

            <Link
              href="/"
              className="bg-white hover:bg-zinc-100 active:scale-95 text-[#0C0A09] font-black text-sm sm:text-base px-6 py-3.5 rounded-2xl neo-border neo-shadow-sm font-display transition-all duration-200 cursor-pointer"
            >
              Abrir Aplicativo
            </Link>
          </div>

          {/* Badges de Destaque com Ícones Vetoriais */}
          <div className="mt-10 flex flex-wrap items-center justify-center lg:justify-start gap-3">
            <span className="bg-[#FFFFFF] neo-border-sm px-3.5 py-1.5 rounded-full text-xs font-bold text-[#0C0A09] flex items-center gap-1.5">
              <Hand className="w-3.5 h-3.5 text-[#0284C7]" />
              <span>MediaPipe Hands</span>
            </span>
            <span className="bg-[#FFFFFF] neo-border-sm px-3.5 py-1.5 rounded-full text-xs font-bold text-[#0C0A09] flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5 text-[#0C0A09]" />
              <span>Web Speech API</span>
            </span>
            <span className="bg-[#FFFFFF] neo-border-sm px-3.5 py-1.5 rounded-full text-xs font-bold text-[#0C0A09] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#F57820]" />
              <span>IA Culinária Tempera</span>
            </span>
          </div>

        </div>

        {/* Lado Direito: Mascote Nano Interativo na Hero */}
        <div className="w-full lg:w-auto flex flex-col items-center justify-center relative">
          <div className="bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-8 sm:p-12 flex flex-col items-center relative transform hover:rotate-1 transition-transform">
            
            {/* Toast do Nano */}
            <div className="bg-[#0C0A09] text-[#FED74C] font-black text-xs sm:text-sm px-5 py-2 rounded-full neo-border neo-shadow-sm mb-6 animate-spring-pop">
              <span>{mascotToast}</span>
            </div>

            {/* Avatar Mascot */}
            <button
              onClick={() => handlePlaygroundMascot('laughing')}
              className="cursor-pointer focus:outline-none transition-transform hover:scale-105 active:scale-95"
              title="Clique no Nano!"
            >
              <NanoMascot
                eyesOpen={mascotState === 'idle' || mascotState === 'happy'}
                showSweat={false}
                hatTilted={false}
                isLaughing={mascotState === 'laughing'}
                isRecovering={mascotState === 'recovering'}
                isFloating={mascotState === 'idle'}
                scale={1.1}
              />
            </button>

            <span className="mt-4 text-xs font-black text-[#0C0A09] bg-white px-3 py-1 rounded-full neo-border-sm font-display">
              Toque no Nano para interagir!
            </span>
          </div>
        </div>

      </section>

      {/* 3. WIDGET SIMULADOR INTERATIVO "O QUE TEM NA MINHA GELADEIRA?" */}
      <section id="simulador" className="w-full bg-[#FFFFFF] neo-border-y py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto flex flex-col items-center text-center">
          
          <div className="bg-[#F57820] text-white neo-border neo-shadow px-6 py-2 rounded-2xl mb-4 font-display font-black text-sm uppercase flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            <span>Teste a IA em Tempo Real</span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#0C0A09] font-display tracking-tight mb-4">
            O que tem na sua geladeira hoje?
          </h2>

          <p className="text-sm sm:text-base text-[#4A4A4A] font-medium max-w-2xl mb-8">
            Selecione ou digite os ingredientes disponíveis e deixe a nossa Inteligência Artificial sugerir a receita ideal sem desperdício!
          </p>

          {/* Seleção de Ingredientes */}
          <div className="w-full bg-[#FFF9F2] neo-border neo-shadow rounded-3xl p-6 sm:p-8 mb-8 text-left">
            <label className="text-xs sm:text-sm font-black text-[#0C0A09] font-display block mb-3">
              1. Selecione os ingredientes disponíveis:
            </label>

            <div className="flex flex-wrap gap-2.5 mb-6">
              {availableIngredients.map((item) => {
                const active = selectedIngredients.includes(item);
                return (
                  <button
                    key={item}
                    onClick={() => toggleIngredient(item)}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black neo-border-sm transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm scale-105'
                        : 'bg-white text-[#787878] hover:text-[#0C0A09]'
                    }`}
                  >
                    {active ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <span>+</span>}
                    <span>{item}</span>
                  </button>
                );
              })}
            </div>

            {/* Adicionar Ingrediente Customizado */}
            <form onSubmit={handleAddCustomIngredient} className="flex gap-2 mb-6">
              <input
                type="text"
                value={customIngredient}
                onChange={(e) => setCustomIngredient(e.target.value)}
                placeholder="Outro ingrediente (ex: Espinafre, Molho de Tomate)..."
                className="flex-1 bg-white neo-border-sm px-4 py-2.5 rounded-xl font-medium text-xs sm:text-sm text-[#0C0A09] placeholder-[#787878] focus:outline-none focus:border-[#F57820]"
              />
              <button
                type="submit"
                className="bg-[#0C0A09] text-white font-black px-5 py-2.5 rounded-xl neo-border-sm text-xs sm:text-sm font-display cursor-pointer hover:bg-[#F57820] transition-colors"
              >
                + Adicionar
              </button>
            </form>

            {/* Botão de Gerar Receita */}
            <button
              onClick={handleGenerateRecipe}
              disabled={isGenerating}
              className="w-full bg-[#F57820] hover:bg-[#D8620D] active:scale-98 text-white font-black text-base sm:text-lg py-4 px-6 rounded-2xl neo-border neo-shadow transition-all duration-200 cursor-pointer font-display flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Nano gerando receita por IA...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>Sugerir Receita por IA agora</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>

          {/* CARD DA RECEITA GERADA PELA IA */}
          {generatedRecipe && (
            <div className="w-full bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 text-left animate-spring-pop">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4 pb-4 border-b-2 border-[#0C0A09]/20">
                <div>
                  <span className="text-xs font-black bg-white px-3 py-1 rounded-full neo-border-sm uppercase text-[#0C0A09] flex items-center gap-1.5 inline-flex">
                    <Sparkles className="w-3.5 h-3.5 text-[#F57820]" />
                    <span>Receita Sugerida por IA</span>
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display mt-2">
                    {generatedRecipe.title}
                  </h3>
                </div>

                <div className="flex gap-2">
                  <span className="bg-white px-3 py-1.5 rounded-xl neo-border-sm font-bold text-xs flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{generatedRecipe.time}</span>
                  </span>
                  <span className="bg-white px-3 py-1.5 rounded-xl neo-border-sm font-bold text-xs flex items-center gap-1">
                    <ChefHat className="w-3.5 h-3.5" />
                    <span>{generatedRecipe.difficulty}</span>
                  </span>
                </div>
              </div>

              {/* Ingredientes Utilizados */}
              <div className="mb-4">
                <h4 className="text-sm font-black text-[#0C0A09] font-display mb-2">Ingredientes Necessários:</h4>
                <div className="flex flex-wrap gap-2">
                  {generatedRecipe.ingredients.map((ing, idx) => (
                    <span key={idx} className="bg-white text-xs font-bold px-3 py-1 rounded-lg neo-border-sm flex items-center gap-1">
                      <Check className="w-3 h-3 text-[#16A34A]" />
                      <span>{ing}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Passo a Passo */}
              <div>
                <h4 className="text-sm font-black text-[#0C0A09] font-display mb-2">Modo de Preparo:</h4>
                <ol className="space-y-2">
                  {generatedRecipe.steps.map((step, idx) => (
                    <li key={idx} className="bg-white p-3 rounded-xl neo-border-sm text-xs sm:text-sm font-bold text-[#0C0A09] flex gap-3 items-center">
                      <span className="w-6 h-6 bg-[#F57820] text-white rounded-lg flex items-center justify-center text-xs font-black flex-shrink-0 font-display">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}

        </div>
      </section>

      {/* 4. SEÇÃO DE RECURSOS E DIFERENCIAIS */}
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
          
          {/* Card 1: Gestos */}
          <div className="bg-white p-8 rounded-3xl neo-border neo-shadow-lg flex flex-col justify-between transform hover:-translate-y-1 transition-all">
            <div>
              <div className="w-14 h-14 bg-[#FED74C] neo-border rounded-2xl flex items-center justify-center text-2xl mb-4">
                <Hand className="w-7 h-7 text-[#0C0A09]" />
              </div>
              <h3 className="text-2xl font-black text-[#0C0A09] font-display mb-2">Navegação por Gestos</h3>
              <p className="text-sm font-medium text-[#4A4A4A] leading-relaxed">
                Utilizando visões computacionais avançadas do MediaPipe Hands, avance passos de receitas apenas acenando a mão diante da câmera sem encostar na tela.
              </p>
            </div>
            <span className="mt-6 text-xs font-black text-[#F57820] uppercase font-display flex items-center gap-1">
              <span>Sem sujeira na tela</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>

          {/* Card 2: Voz */}
          <div className="bg-white p-8 rounded-3xl neo-border neo-shadow-lg flex flex-col justify-between transform hover:-translate-y-1 transition-all">
            <div>
              <div className="w-14 h-14 bg-[#F57820] neo-border rounded-2xl flex items-center justify-center text-2xl mb-4 text-white">
                <Mic className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-2xl font-black text-[#0C0A09] font-display mb-2">Comandos por Voz Nativos</h3>
              <p className="text-sm font-medium text-[#4A4A4A] leading-relaxed">
                Interaja com o assistente por Web Speech API. Peça para repetir instruções, listar ingredientes ou ajustar o tempo do cronômetro oralmente.
              </p>
            </div>
            <span className="mt-6 text-xs font-black text-[#F57820] uppercase font-display flex items-center gap-1">
              <span>Hands-Free Culinário</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>

          {/* Card 3: IA Pessoal */}
          <div className="bg-white p-8 rounded-3xl neo-border neo-shadow-lg flex flex-col justify-between transform hover:-translate-y-1 transition-all">
            <div>
              <div className="w-14 h-14 bg-[#FED74C] neo-border rounded-2xl flex items-center justify-center text-2xl mb-4">
                <Sparkles className="w-7 h-7 text-[#F57820]" />
              </div>
              <h3 className="text-2xl font-black text-[#0C0A09] font-display mb-2">Inteligência Culinária IA</h3>
              <p className="text-sm font-medium text-[#4A4A4A] leading-relaxed">
                Algoritmos inteligentes do Tempera adaptam substituições de ingredientes para intolerâncias, alergias ou dietas especiais.
              </p>
            </div>
            <span className="mt-6 text-xs font-black text-[#F57820] uppercase font-display flex items-center gap-1">
              <span>Receitas Personalizadas</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>

          {/* Card 4: Acessibilidade */}
          <div className="bg-white p-8 rounded-3xl neo-border neo-shadow-lg flex flex-col justify-between transform hover:-translate-y-1 transition-all">
            <div>
              <div className="w-14 h-14 bg-[#0C0A09] neo-border rounded-2xl flex items-center justify-center text-2xl mb-4 text-white">
                <Eye className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-2xl font-black text-[#0C0A09] font-display mb-2">Acessibilidade Neo-Brutalist</h3>
              <p className="text-sm font-medium text-[#4A4A4A] leading-relaxed">
                Design com alto contraste WCAG AAA, contornos pretos sólidos e tamanhos de texto dinâmicos facilitando a leitura de pessoas com baixa visão.
              </p>
            </div>
            <span className="mt-6 text-xs font-black text-[#F57820] uppercase font-display flex items-center gap-1">
              <span>Acessibilidade Total</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>

        </div>
      </section>

      {/* RODAPÉ E CRÉDITOS DO PROJETO DE TCC */}
      <footer className="w-full bg-[#0C0A09] text-white py-12 px-4 sm:px-6 lg:px-8 mt-auto neo-border-t">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          
          <div>
            <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
              <Image
                src="/tempera.webp"
                alt="Logo Tempera"
                width={32}
                height={32}
                className="w-8 h-8 neo-border-sm rounded-lg object-cover"
              />
              <span className="font-black text-2xl text-[#FED74C] font-display">Tempera</span>
            </div>
            <p className="text-xs text-zinc-400 font-medium max-w-sm">
              Trabalho de Conclusão de Curso (TCC) • Etec Peruíbe • Centro Paula Souza
            </p>
          </div>

          <div className="text-xs text-zinc-400 font-medium">
            <p className="font-bold text-white mb-1">Tecnologias Utilizadas:</p>
            <p>Next.js 16 • React 19 • Fastify TypeScript • MediaPipe Hands • Expo React Native</p>
          </div>

        </div>
      </footer>

    </div>
  );
}
