'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { NanoMascot } from '../../components/mascot/NanoMascot';
import { AlertModal } from '../../components/common/AlertModal';

export default function GoalLandingPage() {
  // Estados para o Simulador de Geladeira com IA
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>(['Ovos', 'Queijo', 'Tomate']);
  const [customIngredient, setCustomIngredient] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedRecipe, setGeneratedRecipe] = useState<{
    title: string;
    time: string;
    difficulty: string;
    ingredients: string[];
    steps: string[];
  } | null>({
    title: 'Omelete Recheado de Tomate e Queijo',
    time: '10 min',
    difficulty: 'Iniciante',
    ingredients: ['2 Ovos', '50g de Queijo', '1 Tomate picado', 'Sal e Orégano'],
    steps: [
      'Bata os ovos com uma pitada de sal em uma tigela.',
      'Aqueça a frigideira com um fio de azeite.',
      'Despeje os ovos e adicione o queijo e o tomate no centro.',
      'Dobre ao meio e sirva quentinho!',
    ],
  });

  // Estados do Mascot Playground
  const [mascotState, setMascotState] = useState<'idle' | 'happy' | 'laughing' | 'angry' | 'recovering'>('idle');
  const [mascotToast, setMascotToast] = useState('Oi! Eu sou o Nano! 🐥');
  const [showMascotToast, setShowMascotToast] = useState(true);

  // Estado do AlertModal
  const [alertConfig, setAlertConfig] = useState({
    isOpen: false,
    title: '',
    message: '',
  });

  // Lista de Ingredientes Rápidos do Simulador
  const availableIngredients = [
    'Ovos', 'Queijo', 'Tomate', 'Frango', 'Macarrão', 'Cebola', 'Batata', 'Alho', 'Cenoura', 'Arroz'
  ];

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
    if (!selectedIngredients.includes(customIngredient.trim())) {
      setSelectedIngredients([...selectedIngredients, customIngredient.trim()]);
    }
    setCustomIngredient('');
  };

  const handleGenerateRecipe = () => {
    if (selectedIngredients.length === 0) {
      setAlertConfig({
        isOpen: true,
        title: 'Geladeira Vazia! 😤',
        message: 'Por favor, selecione ao menos 1 ingrediente para a IA criar uma receita.',
      });
      return;
    }

    setIsGenerating(true);

    setTimeout(() => {
      setIsGenerating(false);
      const mainItems = selectedIngredients.slice(0, 3).join(', ');
      setGeneratedRecipe({
        title: `Especial Tempera: Delícia de ${mainItems}`,
        time: '15 min',
        difficulty: 'Fácil',
        ingredients: selectedIngredients.map((ing) => `Porção de ${ing}`),
        steps: [
          `Separe e higienize: ${selectedIngredients.join(', ')}.`,
          'Refogue os temperos em fogo médio com um fio de azeite.',
          'Adicione os ingredientes principais e cozinhe por 8 minutos.',
          'Utilize o Modo Cozinha por Voz ou Gestos para acompanhar o preparo!',
        ],
      });
    }, 1200);
  };

  // Mudar Estado do Nano no Playground
  const handlePlaygroundMascot = (state: 'idle' | 'happy' | 'laughing' | 'angry') => {
    if (state === 'angry') {
      setMascotState('angry');
      setMascotToast('Ei! Esqueceu algum ingrediente? 😤');
      setShowMascotToast(true);
    } else if (state === 'laughing') {
      setMascotState('laughing');
      setMascotToast('🤣 HAHAHAHA!! Culinária é demais! 💛');
      setShowMascotToast(true);
      setTimeout(() => setMascotState('recovering'), 1200);
      setTimeout(() => setMascotState('idle'), 1600);
    } else if (state === 'happy') {
      setMascotState('idle');
      setMascotToast('👨‍🍳 Pronto para cozinhar com IA!');
      setShowMascotToast(true);
    } else {
      setMascotState('idle');
      setMascotToast('Oi! Eu sou o Nano! 🐥');
      setShowMascotToast(true);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#FFF9F2] text-[#0C0A09] flex flex-col select-none overflow-x-hidden animate-page-enter">
      
      {/* MODAL DE ALERTA REUTILIZÁVEL */}
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        onClose={() => setAlertConfig({ ...alertConfig, isOpen: false })}
      />

      {/* 1. NAVBAR FIXA COM ESTILO NEO-BRUTALIST */}
      <nav className="w-full bg-[#FFFFFF] neo-border-b px-4 sm:px-8 py-3.5 sticky top-0 z-40 flex items-center justify-between shadow-xs">
        <Link href="/" className="flex items-center gap-3 group">
          <Image
            src="/tempera.webp"
            alt="Logo Tempera"
            width={40}
            height={40}
            className="w-10 h-10 neo-border-sm rounded-xl object-cover neo-shadow-sm transition-transform duration-200 group-hover:scale-105"
            priority
          />
          <span className="font-black text-2xl text-[#0C0A09] font-display tracking-tight">
            Tempera
          </span>
        </Link>

        {/* Links Desktop */}
        <div className="hidden md:flex items-center gap-6 font-bold text-sm text-[#0C0A09]">
          <a href="#recursos" className="hover:text-[#F57820] transition-colors">Recursos</a>
          <a href="#simulador" className="hover:text-[#F57820] transition-colors">Simulador IA</a>
          <a href="#mascote" className="hover:text-[#F57820] transition-colors">Mascote Nano</a>
          <a href="#equipe" className="hover:text-[#F57820] transition-colors">Equipe TCC</a>
        </div>

        {/* Botão de Ação CTA */}
        <Link
          href="/"
          className="bg-[#FED74C] hover:bg-[#E5C038] text-[#0C0A09] font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl neo-border neo-shadow-sm transition-all duration-200 transform hover:-translate-y-0.5 font-display flex items-center gap-1.5"
        >
          <span>Acessar App</span>
          <span>→</span>
        </Link>
      </nav>

      {/* 2. HERO SECTION DE ALTO IMPACTO */}
      <section className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 flex flex-col lg:flex-row items-center justify-between gap-12">
        
        {/* Lado Esquerdo: Textos e Chamada */}
        <div className="flex-1 flex flex-col items-center lg:items-start text-center lg:text-left">
          
          {/* Badge TCC */}
          <div className="bg-[#FED74C] neo-border neo-shadow-sm px-4 py-1.5 rounded-full mb-6 inline-flex items-center gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-[#0C0A09] font-display">
              🎓 Projeto de TCC • Etec Peruíbe
            </span>
          </div>

          {/* Título Principal */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-[#0C0A09] font-display tracking-tight leading-[1.1] mb-6">
            Sua Cozinha Assistida por <span className="text-[#F57820] underline decoration-[#FED74C] decoration-wavy">IA, Voz & Gestos</span>
          </h1>

          {/* Subtítulo */}
          <p className="text-base sm:text-lg text-[#4A4A4A] font-medium max-w-xl mb-8 leading-relaxed">
            O **Tempera** transforma a experiência de cozinhar. Prepare pratos incríveis usando navegação por gestos de mãos, comandos por voz e receitas personalizadas com o que você já tem na geladeira.
          </p>

          {/* Botões da Hero */}
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
            <a
              href="#simulador"
              className="w-full sm:w-auto bg-[#F57820] hover:bg-[#D8620D] text-white font-black text-base px-8 py-4 rounded-2xl neo-border neo-shadow transition-all duration-200 transform hover:-translate-y-1 active:translate-y-0 text-center font-display"
            >
              🚀 Testar Simulador de IA
            </a>
            
            <Link
              href="/"
              className="w-full sm:w-auto bg-[#FFFFFF] hover:bg-zinc-100 text-[#0C0A09] font-black text-base px-8 py-4 rounded-2xl neo-border neo-shadow transition-all duration-200 transform hover:-translate-y-1 active:translate-y-0 text-center font-display"
            >
              📱 Abrir Aplicativo
            </Link>
          </div>

          {/* Badges de Destaque */}
          <div className="mt-10 flex flex-wrap items-center justify-center lg:justify-start gap-3">
            <span className="bg-[#FFFFFF] neo-border-sm px-3.5 py-1.5 rounded-full text-xs font-bold text-[#0C0A09] flex items-center gap-1.5">
              <span>🖐️</span> MediaPipe Hands
            </span>
            <span className="bg-[#FFFFFF] neo-border-sm px-3.5 py-1.5 rounded-full text-xs font-bold text-[#0C0A09] flex items-center gap-1.5">
              <span>🎙️</span> Web Speech API
            </span>
            <span className="bg-[#FFFFFF] neo-border-sm px-3.5 py-1.5 rounded-full text-xs font-bold text-[#0C0A09] flex items-center gap-1.5">
              <span>🤖</span> Gemini AI & LangChain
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
              className="cursor-pointer focus:outline-none transition-transform hover:scale-105"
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
          
          <div className="bg-[#F57820] text-white neo-border neo-shadow px-6 py-2 rounded-2xl mb-4 font-display font-black text-sm uppercase">
            ⚡ Teste a IA em Tempo Real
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
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black neo-border-sm transition-all duration-200 cursor-pointer ${
                      active
                        ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm scale-105'
                        : 'bg-white text-[#787878] hover:text-[#0C0A09]'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {item}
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
              className="w-full bg-[#F57820] hover:bg-[#D8620D] text-white font-black text-base sm:text-lg py-4 px-6 rounded-2xl neo-border neo-shadow transition-all duration-200 cursor-pointer font-display flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <>
                  <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Nano gerando receita por IA...</span>
                </>
              ) : (
                <span>✨ Sugerir Receita por IA agora →</span>
              )}
            </button>
          </div>

          {/* CARD DA RECEITA GERADA PELA IA */}
          {generatedRecipe && (
            <div className="w-full bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 text-left animate-spring-pop">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4 pb-4 border-b-2 border-[#0C0A09]/20">
                <div>
                  <span className="text-xs font-black bg-white px-3 py-1 rounded-full neo-border-sm uppercase text-[#0C0A09]">
                    🤖 Receita Sugerida por IA
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display mt-2">
                    {generatedRecipe.title}
                  </h3>
                </div>

                <div className="flex gap-2">
                  <span className="bg-white px-3 py-1.5 rounded-xl neo-border-sm font-bold text-xs">
                    ⏱️ {generatedRecipe.time}
                  </span>
                  <span className="bg-white px-3 py-1.5 rounded-xl neo-border-sm font-bold text-xs">
                    📊 {generatedRecipe.difficulty}
                  </span>
                </div>
              </div>

              {/* Ingredientes Utilizados */}
              <div className="mb-4">
                <h4 className="text-sm font-black text-[#0C0A09] font-display mb-2">Ingredientes Necessários:</h4>
                <div className="flex flex-wrap gap-2">
                  {generatedRecipe.ingredients.map((ing, idx) => (
                    <span key={idx} className="bg-white text-xs font-bold px-3 py-1 rounded-lg neo-border-sm">
                      • {ing}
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
                      <span className="w-6 h-6 bg-[#F57820] text-white rounded-lg flex items-center justify-center text-xs font-black flex-shrink-0">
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
                🖐️
              </div>
              <h3 className="text-2xl font-black text-[#0C0A09] font-display mb-2">Navegação por Gestos</h3>
              <p className="text-sm font-medium text-[#4A4A4A] leading-relaxed">
                Utilizando visões computacionais avançadas do **MediaPipe Hands**, avance passos de receitas apenas acenando a mão diante da câmera sem encostar na tela.
              </p>
            </div>
            <span className="mt-6 text-xs font-black text-[#F57820] uppercase font-display">Sem sujeira na tela →</span>
          </div>

          {/* Card 2: Voz */}
          <div className="bg-white p-8 rounded-3xl neo-border neo-shadow-lg flex flex-col justify-between transform hover:-translate-y-1 transition-all">
            <div>
              <div className="w-14 h-14 bg-[#F57820] neo-border rounded-2xl flex items-center justify-center text-2xl mb-4 text-white">
                🎙️
              </div>
              <h3 className="text-2xl font-black text-[#0C0A09] font-display mb-2">Comandos por Voz Nativos</h3>
              <p className="text-sm font-medium text-[#4A4A4A] leading-relaxed">
                Interaja com o assistente por **Web Speech API**. Peça para repetir instruções, listar ingredientes ou ajustar o tempo do cronômetro oralmente.
              </p>
            </div>
            <span className="mt-6 text-xs font-black text-[#F57820] uppercase font-display">Hands-Free Culinário →</span>
          </div>

          {/* Card 3: IA Pessoal */}
          <div className="bg-white p-8 rounded-3xl neo-border neo-shadow-lg flex flex-col justify-between transform hover:-translate-y-1 transition-all">
            <div>
              <div className="w-14 h-14 bg-[#FED74C] neo-border rounded-2xl flex items-center justify-center text-2xl mb-4">
                🤖
              </div>
              <h3 className="text-2xl font-black text-[#0C0A09] font-display mb-2">Inteligência Culinária Gemini</h3>
              <p className="text-sm font-medium text-[#4A4A4A] leading-relaxed">
                Combinação de **LangChain.js** e **Gemini API** que adapta substituições de ingredientes para intolerâncias, alergias ou dietas especiais.
              </p>
            </div>
            <span className="mt-6 text-xs font-black text-[#F57820] uppercase font-display">Receitas Personalizadas →</span>
          </div>

          {/* Card 4: Acessibilidade */}
          <div className="bg-white p-8 rounded-3xl neo-border neo-shadow-lg flex flex-col justify-between transform hover:-translate-y-1 transition-all">
            <div>
              <div className="w-14 h-14 bg-[#0C0A09] neo-border rounded-2xl flex items-center justify-center text-2xl mb-4 text-white">
                👁️
              </div>
              <h3 className="text-2xl font-black text-[#0C0A09] font-display mb-2">Acessibilidade Neo-Brutalist</h3>
              <p className="text-sm font-medium text-[#4A4A4A] leading-relaxed">
                Design com **alto contraste WCAG AAA**, contornos pretos sólidos e tamanhos de texto dinâmicos facilitando a leitura de pessoas com baixa visão.
              </p>
            </div>
            <span className="mt-6 text-xs font-black text-[#F57820] uppercase font-display">Design Inclusivo →</span>
          </div>

        </div>
      </section>

      {/* 5. MASCOTE PLAYGROUND */}
      <section id="mascote" className="w-full bg-[#FED74C] neo-border-y py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto flex flex-col items-center text-center">
          
          <span className="bg-white text-[#0C0A09] neo-border neo-shadow px-6 py-1.5 rounded-full font-display font-black text-xs uppercase mb-4">
            🐥 Conheça Nosso Mascote Oficial
          </span>

          <h2 className="text-3xl sm:text-4xl font-black text-[#0C0A09] font-display mb-4">
            Mascote Nano Playground
          </h2>

          <p className="text-sm sm:text-base font-medium text-[#0C0A09] max-w-lg mb-8">
            Clique nos botões abaixo para testar as reações do Nano em tempo real!
          </p>

          {/* Botões do Playground */}
          <div className="flex flex-wrap justify-center gap-3 mb-8">
            <button
              onClick={() => handlePlaygroundMascot('happy')}
              className="bg-white hover:bg-zinc-100 font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl neo-border neo-shadow-sm font-display cursor-pointer"
            >
              👨‍🍳 Modo Chef
            </button>

            <button
              onClick={() => handlePlaygroundMascot('laughing')}
              className="bg-white hover:bg-zinc-100 font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl neo-border neo-shadow-sm font-display cursor-pointer"
            >
              🤣 Gargalhada
            </button>

            <button
              onClick={() => handlePlaygroundMascot('angry')}
              className="bg-[#F57820] text-white font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl neo-border neo-shadow-sm font-display cursor-pointer"
            >
              😤 Alerta / Bravo
            </button>

            <button
              onClick={() => handlePlaygroundMascot('idle')}
              className="bg-white hover:bg-zinc-100 font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl neo-border neo-shadow-sm font-display cursor-pointer"
            >
              🔄 Reset Padrão
            </button>
          </div>

          {/* Mascote no Playground */}
          <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-8 flex flex-col items-center">
            <div className="bg-[#0C0A09] text-[#FED74C] font-black text-xs sm:text-sm px-5 py-2 rounded-full neo-border neo-shadow-sm mb-6 animate-spring-pop">
              <span>{mascotToast}</span>
            </div>

            <NanoMascot
              eyesOpen={mascotState === 'idle' || mascotState === 'happy'}
              showSweat={false}
              hatTilted={false}
              isLaughing={mascotState === 'laughing'}
              isRecovering={mascotState === 'recovering'}
              isFloating={mascotState === 'idle'}
              scale={1}
            />
          </div>

        </div>
      </section>

      {/* 6. SEÇÃO DA EQUIPE DE TCC & STACK */}
      <section id="equipe" className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h2 className="text-3xl sm:text-4xl font-black text-[#0C0A09] font-display mb-3">
          Membros do Grupo de TCC
        </h2>
        <p className="text-sm font-medium text-[#787878] mb-8">
          Etec de Peruíbe • Curso Técnico em Desenvolvimento de Sistemas
        </p>

        {/* Nomes dos Membros */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 mb-12">
          {[
            'Otavio Emanoel',
            'Everton Mancio',
            'Giovanna Momesso',
            'João Victor Muniz',
            'Hillary Isabelle',
            'Matheus Serra',
          ].map((member, idx) => (
            <div key={idx} className="bg-white p-4 rounded-2xl neo-border neo-shadow-sm font-black text-xs sm:text-sm text-[#0C0A09]">
              👨‍💻 {member}
            </div>
          ))}
        </div>

        {/* Stack Tecnológica */}
        <h3 className="text-lg font-black text-[#0C0A09] font-display mb-4">
          Tecnologias Utilizadas no Ecossistema
        </h3>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {['Next.js 16 (React 19)', 'Fastify TypeScript', 'Firebase Auth & Firestore', 'MediaPipe Hands', 'Gemini AI API', 'LangChain.js', 'Expo React Native'].map((tech, idx) => (
            <span key={idx} className="bg-[#FED74C] neo-border-sm px-4 py-2 rounded-xl text-xs font-black text-[#0C0A09] font-display">
              ⚡ {tech}
            </span>
          ))}
        </div>
      </section>

      {/* 7. RODAPÉ COMPLETO */}
      <footer className="w-full bg-[#0C0A09] text-white py-12 px-4 sm:px-8 border-t-4 border-[#FED74C]">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          
          <div className="flex items-center gap-3">
            <Image
              src="/tempera.webp"
              alt="Logo Tempera"
              width={36}
              height={36}
              className="w-9 h-9 neo-border-sm rounded-xl object-cover"
            />
            <div>
              <h4 className="text-lg font-black font-display text-[#FED74C]">Tempera</h4>
              <p className="text-xs text-zinc-400 font-medium">Culinária Acessível TCC</p>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-6 text-xs font-bold text-zinc-300">
            <Link href="/" className="hover:text-[#FED74C]">App Principal</Link>
            <a href="#simulador" className="hover:text-[#FED74C]">Simulador IA</a>
            <a href="#recursos" className="hover:text-[#FED74C]">Recursos</a>
            <a href="#equipe" className="hover:text-[#FED74C]">Equipe</a>
          </div>

          <p className="text-xs text-zinc-500 font-medium">
            © 2026 Tempera • Todos os direitos reservados.
          </p>

        </div>
      </footer>

    </div>
  );
}
