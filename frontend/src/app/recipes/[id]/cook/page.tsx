'use client';

import React, { useState, useEffect, useCallback, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  ChefHat,
  Trophy,
  CheckCircle2,
  Sparkles,
  Hand,
  Mic,
  Camera,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { api } from '../../../../services/api';
import { MOCK_RECIPES } from '../../../../data/mockRecipes';
import type { CookingStep, Recipe } from '../../../../types/api';
import RecipeVideoModal from '../../../../components/recipes/RecipeVideoModal';
import { useMediaPipeGestures } from '../../../../services/mediapipe/useMediaPipeGestures';
import { FloatingGesturePreview } from '../../../../components/gestures/FloatingGesturePreview';
import { GestureFeedbackToast } from '../../../../components/gestures/GestureFeedbackToast';
import { useVoiceControl } from '../../../../services/voice/useVoiceControl';
import { VoiceControlWidget } from '../../../../components/voice/VoiceControlWidget';
import { VoiceFeedbackToast } from '../../../../components/voice/VoiceFeedbackToast';
import { askAiChef, type AiChefAnswer } from '../../../../services/ai/localAiChef';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function CookingModePage({ params }: PageProps) {
  const resolvedParams = use(params);
  const router = useRouter();

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Estados do Cronômetro
  const [timerSeconds, setTimerSeconds] = useState<number>(300); // 5 minutos default
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [initialTimerSeconds, setInitialTimerSeconds] = useState<number>(300);

  // Resposta da IA / Chef Nano por Voz
  const [aiChefAnswer, setAiChefAnswer] = useState<AiChefAnswer | null>(null);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);

  // Síntese de Voz (Web Speech API)
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [autoSpeechEnabled, setAutoSpeechEnabled] = useState<boolean>(true);

  // Estado de Conclusão / Gamificação
  const [showStepVideoModal, setShowStepVideoModal] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [gamificationReward, setGamificationReward] = useState<{
    message: string;
    recipesCount: number;
  } | null>(null);

  // Carregar dados da receita
  useEffect(() => {
    const loadRecipe = async () => {
      setIsLoading(true);
      try {
        const data = await api.recipes.getById(resolvedParams.id);
        setRecipe(data);
      } catch {
        const mockItem = MOCK_RECIPES.find((r) => r.id === resolvedParams.id) || MOCK_RECIPES[0];
        const adapted: Recipe = {
          id: mockItem.id,
          title: mockItem.title,
          description: mockItem.description,
          difficultyLevel: mockItem.difficulty === 'Fácil' ? 'BEGINNER' : 'INTERMEDIATE',
          estimatedTimeMinutes: parseInt(mockItem.time) || 20,
          servings: mockItem.servings || 2,
          tags: mockItem.tags,
          ingredients: mockItem.ingredients.map((i) => ({ name: i.item, quantity: i.amount })),
          steps: mockItem.steps.map((s) => ({
            order: s.stepNumber,
            instruction: s.description,
            estimatedTimeMinutes: 5,
          })),
        };
        setRecipe(adapted);
      } finally {
        setIsLoading(false);
      }
    };

    loadRecipe();
  }, [resolvedParams.id]);

  // Sintetizador de voz Web Speech API em português
  const speakCurrentInstruction = useCallback((text: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'pt-BR';
    utterance.rate = 1.0;
    utterance.pitch = 1.05;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }, []);

  // Limpeza de fala ao sair da tela
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Som de alarme com Web Audio API nativo
  const playTimerBeep = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // Nota Lá (A5)
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch {
      // AudioContext não disponível
    }
  };

  // Atualizar timer quando o passo mudar
  useEffect(() => {
    if (recipe && recipe.steps[currentStepIndex]) {
      const stepMin = recipe.steps[currentStepIndex].estimatedTimeMinutes || 5;
      const secs = stepMin * 60;
      setTimerSeconds(secs);
      setInitialTimerSeconds(secs);
      setIsTimerRunning(false);

      if (autoSpeechEnabled) {
        speakCurrentInstruction(recipe.steps[currentStepIndex].instruction);
      }
    }
  }, [currentStepIndex, recipe, autoSpeechEnabled, speakCurrentInstruction]);

  // Contagem regressiva do timer
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev - 1);
      }, 1000);
    } else if (timerSeconds === 0 && isTimerRunning) {
      setIsTimerRunning(false);
      playTimerBeep();
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, timerSeconds]);

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const lastStepTransitionRef = React.useRef<number>(0);

  const handleNextStep = useCallback(() => {
    const now = Date.now();
    if (now - lastStepTransitionRef.current < 400) return;
    lastStepTransitionRef.current = now;
    setCurrentStepIndex((prev) => {
      if (!recipe || !recipe.steps?.length) return prev;
      if (prev < recipe.steps.length - 1) {
        return prev + 1;
      }
      return prev;
    });
  }, [recipe]);

  const handlePrevStep = useCallback(() => {
    const now = Date.now();
    if (now - lastStepTransitionRef.current < 400) return;
    lastStepTransitionRef.current = now;
    setCurrentStepIndex((prev) => {
      if (prev > 0) {
        return prev - 1;
      }
      return prev;
    });
  }, []);

  // Controle por Voz Hands-Free (Web Speech API)
  const [voiceControlEnabled, setVoiceControlEnabled] = useState<boolean>(true);

  const handleReadIngredients = useCallback(() => {
    if (!recipe || !recipe.ingredients || recipe.ingredients.length === 0) {
      speakCurrentInstruction('Não há lista de ingredientes especificada para esta receita.');
      return;
    }
    const ingList = recipe.ingredients
      .map((i) => `${i.quantity} de ${i.name}`)
      .join(', ');
    speakCurrentInstruction(`Ingredientes necessários: ${ingList}`);
  }, [recipe, speakCurrentInstruction]);

  const {
    isListening: isVoiceListening,
    isSpeaking: isVoiceSpeaking,
    isSupported: isVoiceSupported,
    transcript: voiceTranscript,
    lastCommand: lastVoiceCommand,
    lastCommandTimestamp: lastVoiceCommandTimestamp,
    toggleListening: toggleVoiceListening,
    simulateVoiceCommand,
  } = useVoiceControl({
    enabled: voiceControlEnabled,
    continuous: true,
    onNextStep: () => {
      handleNextStep();
    },
    onPrevStep: () => {
      handlePrevStep();
    },
    onRepeatStep: () => {
      if (recipe && recipe.steps[currentStepIndex]) {
        speakCurrentInstruction(recipe.steps[currentStepIndex].instruction);
      }
    },
    onToggleTimer: () => {
      setIsTimerRunning((prev) => !prev);
    },
    onStartTimer: () => {
      setIsTimerRunning(true);
    },
    onPauseTimer: () => {
      setIsTimerRunning(false);
    },
    onReadIngredients: () => {
      handleReadIngredients();
    },
    onFinishRecipe: () => {
      handleFinishCooking();
    },
    onAskAi: async (query) => {
      setIsAiLoading(true);
      try {
        const answer = await askAiChef(query, recipe?.title);
        setAiChefAnswer(answer);
        speakCurrentInstruction(answer.answer);
      } catch (err) {
        console.error('Erro ao consultar Chef Nano por voz:', err);
      } finally {
        setIsAiLoading(false);
      }
    },
    onHelp: () => {
      speakCurrentInstruction('Você pode dizer: Próximo passo, Voltar passo, Iniciar timer, Pausar timer, Ingredientes, Repetir instrução, ou perguntar ao Chef Nano.');
    },
  });

  // Controle por Gestos Hands-Free (Google MediaPipe Hands)
  const [gesturesEnabled, setGesturesEnabled] = useState<boolean>(true);

  const {
    isReady: isGestureReady,
    handStatus,
    lastGesture,
    lastGestureTimestamp,
    bridgeRef,
    handleBridgeMessage,
    triggerSimulatedGesture,
  } = useMediaPipeGestures({
    enabled: gesturesEnabled,
    onThumbsUp: () => {
      handleNextStep();
    },
    onThumbsDown: () => {
      handlePrevStep();
    },
    onOpenPalm: () => {
      setIsTimerRunning((prev) => !prev);
    },
    cooldownMs: 1200,
  });

  // Navegação por teclado (Setas Esquerda e Direita)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        handleNextStep();
      } else if (e.key === 'ArrowLeft') {
        handlePrevStep();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsTimerRunning((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNextStep, handlePrevStep]);

  // Concluir Receita
  const handleFinishCooking = async () => {
    if (!recipe) return;
    setIsLoading(true);

    try {
      // 1. Gamificação: registrar conclusão e avaliar conquistas
      const reward = await api.gamification.completeRecipe(recipe.id, {
        usedHandsFree: true,
      });

      // 2. Histórico: salvar preparo
      await api.history.recordCooking({
        recipeId: recipe.id,
        cookedImageUrl: recipe.imageUrl || undefined,
        notes: 'Preparado no Modo Hands-Free do Tempera',
      });

      setGamificationReward({
        message: reward.nanoFeedbackMessage || 'Parabéns! Você arrasou na cozinha!',
        recipesCount: reward.completedRecipesCount || 1,
      });
    } catch {
      setGamificationReward({
        message: 'Sensacional! Você completou a receita no Modo Hands-Free!',
        recipesCount: 1,
      });
    } finally {
      setIsLoading(false);
      setIsCompleted(true);
    }
  };

  // Formatação do timer
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (isLoading || !recipe) {
    return (
      <div className="min-h-screen bg-[#FFF9F2] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-14 h-14 border-4 border-[#0C0A09] border-t-[#F57820] rounded-full animate-spin mx-auto" />
          <p className="font-display font-black text-base text-[#0C0A09]">
            Iniciando o Modo Cozinha Hands-Free...
          </p>
        </div>
      </div>
    );
  }

  const stepsCount = recipe.steps?.length || 0;
  const currentStep: CookingStep = stepsCount > 0 && recipe.steps[currentStepIndex]
    ? recipe.steps[currentStepIndex]
    : { order: 1, instruction: 'Esta receita ainda não possui passos cadastrados.', videoUrl: null };
  const progressPercent = stepsCount > 0 ? Math.round(((currentStepIndex + 1) / stepsCount) * 100) : 0;

  // TELA DE CONCLUSAO
  if (isCompleted) {
    return (
      <div className="min-h-screen bg-[#FED74C] flex flex-col items-center justify-center p-6 text-center animate-page-enter">
        <div className="max-w-md w-full bg-white neo-border neo-shadow-lg rounded-3xl p-8 space-y-6">
          <div className="w-20 h-20 bg-[#F57820] text-white neo-border rounded-3xl flex items-center justify-center mx-auto animate-spring-pop">
            <Trophy className="w-10 h-10" />
          </div>

          <div>
            <span className="bg-[#DCFCE7] text-[#16A34A] neo-border-sm px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider font-display inline-block mb-2">
              ✓ Receita Concluída
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
              Você é um Chef!
            </h1>
            <p className="text-sm font-medium text-[#4A4A4A] mt-2 leading-relaxed">
              {gamificationReward?.message}
            </p>
          </div>

          <div className="bg-[#FFF9F2] neo-border-sm p-4 rounded-2xl text-left space-y-1">
            <span className="text-xs font-black text-[#0C0A09] font-display block">
              Estatísticas do Preparo:
            </span>
            <p className="text-xs text-[#787878]">
              • Modo Hands-Free Utilizado (Gestos & Voz)
            </p>
            <p className="text-xs text-[#787878]">
              • Salvo automaticamente em <strong>Meus Pratos</strong>
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Link
              href={`/recipes/${recipe.id}`}
              className="w-full bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] py-3.5 rounded-2xl neo-border neo-shadow-sm font-display text-sm font-black text-center cursor-pointer transition-transform active:scale-95"
            >
              Avaliar Receita
            </Link>
            <Link
              href="/feed"
              className="w-full bg-white hover:bg-[#FFF9F2] text-[#0C0A09] py-3 rounded-2xl neo-border-sm font-display text-xs font-black text-center cursor-pointer"
            >
              Voltar ao Início
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF9F2] text-[#0C0A09] flex flex-col justify-between select-none">
      
      {/* 1. TOPO: HEADER IMERSIVO */}
      <header className="w-full bg-white neo-border-b px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            href={`/recipes/${recipe.id}`}
            className="p-2 rounded-xl bg-[#FFF9F2] hover:bg-[#FED74C] neo-border-sm text-[#0C0A09] cursor-pointer active:scale-90 transition-transform"
            title="Sair do Modo Cozinha"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#F57820] font-display block">
              Modo Cozinha Hands-Free
            </span>
            <h1 className="text-sm sm:text-base font-black text-[#0C0A09] font-display truncate max-w-xs sm:max-w-md">
              {recipe.title}
            </h1>
          </div>
        </div>

        {/* CONTROLES DE VOZ E GESTOS */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => setVoiceControlEnabled(!voiceControlEnabled)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-all ${
              voiceControlEnabled && isVoiceListening
                ? 'bg-[#22C55E] text-[#0C0A09] shadow-xs'
                : voiceControlEnabled
                ? 'bg-[#FED74C] text-[#0C0A09]'
                : 'bg-white hover:bg-[#FFF9F2] text-[#787878]'
            }`}
            title="Ativar/Desativar controle de voz"
            aria-label={`Controle de voz: ${voiceControlEnabled ? 'Ativado' : 'Desativado'}`}
            data-testid="voice-toggle-btn"
          >
            <Mic className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Voz: {voiceControlEnabled ? (isVoiceListening ? 'OUVINDO' : 'ON') : 'OFF'}</span>
          </button>

          <button
            onClick={() => setGesturesEnabled(!gesturesEnabled)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-all ${
              gesturesEnabled
                ? 'bg-[#22C55E] text-white shadow-xs'
                : 'bg-white hover:bg-[#FFF9F2] text-[#787878]'
            }`}
            title="Ativar/Desativar detecção de gestos pela câmera"
            aria-label={`Controle de gestos: ${gesturesEnabled ? 'Ativado' : 'Desativado'}`}
            data-testid="gestures-toggle-btn"
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Gestos: {gesturesEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={() => {
              if (isSpeaking) {
                stopSpeaking();
              } else {
                speakCurrentInstruction(currentStep.instruction);
              }
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-all ${
              isSpeaking
                ? 'bg-[#16A34A] text-white animate-pulse'
                : 'bg-white hover:bg-[#FFF9F2] text-[#0C0A09]'
            }`}
            title="Ouvir instrução com síntese de voz"
          >
            {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#F57820]" />}
            <span className="hidden sm:inline">{isSpeaking ? 'Pausar' : 'Ouvir'}</span>
          </button>
        </div>
      </header>

      {/* 2. BARRA DE PROGRESSO SUPERIOR */}
      <div className="w-full bg-white/60 h-3 neo-border-b relative overflow-hidden">
        <div
          className="h-full bg-[#F57820] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* 3. CENTRO: CARTÃO PRINCIPAL COM LETRAS GIGANTES PARA VISUALIZAÇÃO À DISTÂNCIA */}
      <main className="max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-10 flex-1 flex flex-col justify-center w-full">
        <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-12 space-y-6 sm:space-y-8 animate-spring-pop">
          
          {/* IDENTIFICADOR DO PASSO & TOTAL */}
          <div className="flex items-center justify-between border-b pb-4">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-2xl bg-[#FED74C] text-[#0C0A09] font-black text-xl flex items-center justify-center neo-border font-display neo-shadow-sm">
                {currentStep.order}
              </span>
              <div>
                <span className="text-xs font-black text-[#787878] uppercase tracking-wider font-display">
                  Etapa de Preparo
                </span>
                <h2 className="text-base sm:text-lg font-black text-[#0C0A09] font-display">
                  Passo {stepsCount > 0 ? currentStepIndex + 1 : 0} de {stepsCount}
                </h2>
              </div>
            </div>

            {/* CRONÔMETRO INTEGRADO COM ALARME */}
            <div className="bg-[#FFF9F2] neo-border p-2 sm:px-4 sm:py-2 rounded-2xl flex items-center gap-2 sm:gap-3 neo-shadow-sm">
              <span className="font-mono font-black text-lg sm:text-2xl text-[#0C0A09] tracking-wider">
                {formatTime(timerSeconds)}
              </span>

              <button
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                className={`p-2 rounded-xl neo-border-sm cursor-pointer active:scale-90 transition-transform ${
                  isTimerRunning
                    ? 'bg-[#DC2626] text-white'
                    : 'bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09]'
                }`}
                title={isTimerRunning ? 'Pausar Cronômetro' : 'Iniciar Cronômetro'}
              >
                {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              <button
                onClick={() => {
                  setIsTimerRunning(false);
                  setTimerSeconds(initialTimerSeconds);
                }}
                className="p-2 rounded-xl bg-white hover:bg-gray-100 neo-border-sm text-[#0C0A09] cursor-pointer"
                title="Reiniciar Cronômetro"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* RESPOSTA DO CHEF NANO (IA) POR VOZ */}
          {aiChefAnswer && (
            <div
              data-testid="chef-nano-ai-card"
              className="my-3 bg-[#F3E8FF] neo-border p-4 rounded-2xl neo-shadow-sm flex flex-col gap-1.5 animate-spring-pop relative"
            >
              <button
                type="button"
                onClick={() => setAiChefAnswer(null)}
                data-testid="close-ai-chef-card-btn"
                aria-label="Fechar dica do Chef"
                className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-white neo-border-sm flex items-center justify-center text-xs font-black hover:bg-gray-100 cursor-pointer"
                title="Fechar dica do Chef"
              >
                ✕
              </button>
              <div className="flex items-center gap-2">
                <span className="font-display font-black text-xs text-[#7E22CE] uppercase tracking-wider">
                  Chef Nano (IA) Respondeu:
                </span>
                <span className="text-[10px] bg-white px-2 py-0.5 rounded-full neo-border-sm font-black text-[#581C87]">
                  {aiChefAnswer.source === 'on-device-engine' ? 'IA Local' : 'IA Tempera'}
                </span>
              </div>
              <p className="text-xs font-bold text-[#44403C] italic">
                "{aiChefAnswer.question}"
              </p>
              <p className="text-sm font-black text-[#0C0A09]">
                {aiChefAnswer.answer}
              </p>
            </div>
          )}

          {isAiLoading && (
            <div
              data-testid="chef-nano-loading-card"
              className="my-2 bg-[#F3E8FF] neo-border p-3 rounded-2xl flex items-center gap-2.5 animate-pulse"
            >
              <ChefHat className="w-5 h-5 text-[#7E22CE] animate-spin" />
              <span className="font-display font-black text-xs text-[#7E22CE]">
                Chef Nano está processando com inteligência artificial...
              </span>
            </div>
          )}

          {/* TEXTO GIGANTE DA INSTRUÇÃO (LEGÍVEL DA BANCADA DA COZINHA) */}
          <div className="py-2">
            <p className="text-xl sm:text-3xl lg:text-4xl font-black text-[#0C0A09] leading-snug tracking-tight font-display">
              {currentStep.instruction}
            </p>
          </div>

          {/* DICA AMIGÁVEL OU CONTROLE DE TECLADO */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t text-xs font-bold text-[#787878]">
            <div className="flex items-center gap-2">
              <Hand className="w-4 h-4 text-[#F57820]" />
              <span>
                Hands-Free: Use <strong>👍 Joinha</strong> (Avançar), <strong>👎 Deslike</strong> (Voltar), <strong>✋ Palma</strong> (Timer) ou <strong>[Setas / Espaço]</strong>.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {currentStep.videoUrl && (
                <button
                  type="button"
                  onClick={() => setShowStepVideoModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#0C0A09] bg-[#FED74C] hover:bg-[#FDE047] px-3 py-1.5 text-xs font-black text-[#0C0A09] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-[#0C0A09]" />
                  <span>Ver Vídeo do Passo</span>
                </button>
              )}
              <button
                onClick={() => speakCurrentInstruction(currentStep.instruction)}
                className="text-[#F57820] hover:underline font-black cursor-pointer"
              >
                Repetir Leitura em Áudio
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* 4. BASE: BOTÕES GIGANTES DE NAVEGAÇÃO DE PASSOS */}
      <footer className="w-full bg-white neo-border-t px-4 sm:px-8 py-4 sticky bottom-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          
          <button
            disabled={currentStepIndex === 0}
            onClick={handlePrevStep}
            className="flex-1 sm:flex-initial bg-white hover:bg-[#FFF9F2] disabled:opacity-40 disabled:hover:bg-white text-[#0C0A09] px-6 py-4 rounded-2xl neo-border font-display text-sm font-black flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Passo Anterior</span>
          </button>

          {stepsCount === 0 || currentStepIndex >= stepsCount - 1 ? (
            <button
              onClick={handleFinishCooking}
              className="flex-1 bg-[#16A34A] hover:bg-[#15803D] text-white px-8 py-4 rounded-2xl neo-border neo-shadow font-display text-base font-black flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform"
            >
              <CheckCircle2 className="w-6 h-6" />
              <span>Concluir Receita!</span>
            </button>
          ) : (
            <button
              onClick={handleNextStep}
              className="flex-1 sm:flex-initial bg-[#F57820] hover:bg-[#D8620D] text-white px-8 py-4 rounded-2xl neo-border neo-shadow font-display text-base font-black flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform"
            >
              <span>Próximo Passo</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </footer>

      {/* 5. GESTOS: TOAST DE FEEDBACK E WIDGET FLUTUANTE DA CÂMERA */}
      <GestureFeedbackToast
        gesture={lastGesture}
        timestamp={lastGestureTimestamp}
      />

      <FloatingGesturePreview
        active={gesturesEnabled}
        handStatus={handStatus}
        isReady={isGestureReady}
        onBridgeMessage={handleBridgeMessage}
        onSimulateGesture={triggerSimulatedGesture}
        bridgeRef={bridgeRef}
        onToggleActive={() => setGesturesEnabled(false)}
      />

      {/* 6. VOZ: TOAST DE FEEDBACK E WIDGET FLUTUANTE DO MICROFONE */}
      <VoiceFeedbackToast
        command={lastVoiceCommand}
        timestamp={lastVoiceCommandTimestamp}
      />

      {voiceControlEnabled && (
        <VoiceControlWidget
          isListening={isVoiceListening}
          isSpeaking={isVoiceSpeaking || isSpeaking}
          isSupported={isVoiceSupported}
          transcript={voiceTranscript}
          autoSpeechEnabled={autoSpeechEnabled}
          onToggleListening={toggleVoiceListening}
          onToggleAutoSpeech={() => setAutoSpeechEnabled(!autoSpeechEnabled)}
          onSimulateCommand={simulateVoiceCommand}
          onRepeatInstruction={() => {
            if (recipe && recipe.steps[currentStepIndex]) {
              speakCurrentInstruction(recipe.steps[currentStepIndex].instruction);
            }
          }}
        />
      )}

      <RecipeVideoModal
        isOpen={showStepVideoModal && Boolean(currentStep.videoUrl)}
        videoUrl={currentStep.videoUrl}
        title={`${recipe.title} — Passo ${currentStepIndex + 1}`}
        posterUrl={recipe.imageUrl}
        onClose={() => setShowStepVideoModal(false)}
      />
    </div>
  );
}
