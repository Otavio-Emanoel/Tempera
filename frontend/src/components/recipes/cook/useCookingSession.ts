'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../../../services/api';
import { MOCK_RECIPES } from '../../../data/mockRecipes';
import type { CookingStep, Recipe } from '../../../types/api';
import { useMediaPipeGestures } from '../../../services/mediapipe/useMediaPipeGestures';
import { useVoiceControl } from '../../../services/voice/useVoiceControl';
import { askAiChef, type AiChefAnswer } from '../../../services/ai/localAiChef';
import type { GamificationReward } from './CookingCompletionScreen';

function adaptMockRecipe(recipeId: string): Recipe {
  const mockItem = MOCK_RECIPES.find((r) => r.id === recipeId) || MOCK_RECIPES[0];
  return {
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
}

function playTimerBeep(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
}

/**
 * Hook de orquestração do Modo Cozinha Hands-Free:
 * carregamento de receita, cronômetro com alarme, síntese de voz, comandos de voz,
 * gestos MediaPipe, atalhos de teclado e conclusão com gamificação.
 */
export function useCookingSession(recipeId: string) {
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
  const [gamificationReward, setGamificationReward] = useState<GamificationReward | null>(null);

  // Controles Hands-Free
  const [voiceControlEnabled, setVoiceControlEnabled] = useState<boolean>(true);
  const [gesturesEnabled, setGesturesEnabled] = useState<boolean>(true);
  const lastStepTransitionRef = useRef<number>(0);

  // Carregar dados da receita
  useEffect(() => {
    const loadRecipe = async () => {
      setIsLoading(true);
      try {
        const data = await api.recipes.getById(recipeId);
        setRecipe(data);
      } catch {
        setRecipe(adaptMockRecipe(recipeId));
      } finally {
        setIsLoading(false);
      }
    };

    loadRecipe();
  }, [recipeId]);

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

  // Concluir Receita (chamada única ao histórico que dispara gamificação sem duplicar)
  const handleFinishCooking = async () => {
    if (!recipe) return;
    setIsLoading(true);
    const usedHandsFree = voiceControlEnabled || gesturesEnabled;

    try {
      const recorded = await api.history.recordCooking({
        recipeId: recipe.id,
        cookedImageUrl: recipe.imageUrl || undefined,
        timeSpentMinutes: recipe.estimatedTimeMinutes || undefined,
        usedHandsFree,
        notes: usedHandsFree ? 'Preparado no Modo Hands-Free do Tempera' : undefined,
      });

      const reward = recorded.gamification;
      setGamificationReward({
        message: reward?.nanoFeedbackMessage || 'Parabéns! Você arrasou na cozinha!',
        recipesCount: reward?.completedRecipesCount || 1,
        pointsEarned: reward?.pointsEarned ?? (usedHandsFree ? 70 : 50),
        totalPoints: reward?.totalPoints,
        level: reward?.level,
        levelTitle: reward?.levelTitle,
        usedHandsFree,
        unlockedAchievements: (reward?.newAchievementsUnlocked || []).map((a) => ({
          id: a.id,
          title: a.title,
          points: a.points,
        })),
      });
    } catch {
      setGamificationReward({
        message: 'Sensacional! Você completou a receita!',
        recipesCount: 1,
        pointsEarned: usedHandsFree ? 70 : 50,
        usedHandsFree,
      });
    } finally {
      setIsLoading(false);
      setIsCompleted(true);
    }
  };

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

  const voice = useVoiceControl({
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

  const gestures = useMediaPipeGestures({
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

  const stepsCount = recipe?.steps?.length || 0;
  const currentStep: CookingStep =
    stepsCount > 0 && recipe?.steps[currentStepIndex]
      ? recipe.steps[currentStepIndex]
      : { order: 1, instruction: 'Esta receita ainda não possui passos cadastrados.', videoUrl: null };
  const progressPercent = stepsCount > 0 ? Math.round(((currentStepIndex + 1) / stepsCount) * 100) : 0;

  return {
    recipe,
    isLoading,
    isCompleted,
    gamificationReward,
    currentStepIndex,
    stepsCount,
    currentStep,
    progressPercent,
    timerSeconds,
    isTimerRunning,
    toggleTimer: () => setIsTimerRunning(!isTimerRunning),
    resetTimer: () => {
      setIsTimerRunning(false);
      setTimerSeconds(initialTimerSeconds);
    },
    aiChefAnswer,
    closeAiAnswer: () => setAiChefAnswer(null),
    isAiLoading,
    isSpeaking,
    toggleSpeech: () => {
      if (isSpeaking) {
        stopSpeaking();
      } else {
        speakCurrentInstruction(currentStep.instruction);
      }
    },
    repeatCurrentInstruction: () => speakCurrentInstruction(currentStep.instruction),
    repeatWidgetInstruction: () => {
      if (recipe && recipe.steps[currentStepIndex]) {
        speakCurrentInstruction(recipe.steps[currentStepIndex].instruction);
      }
    },
    autoSpeechEnabled,
    toggleAutoSpeech: () => setAutoSpeechEnabled(!autoSpeechEnabled),
    voiceControlEnabled,
    toggleVoiceControl: () => {
      if (!voiceControlEnabled) {
        setVoiceControlEnabled(true);
        voice.startListening();
      } else {
        setVoiceControlEnabled(false);
        voice.stopListening();
      }
    },
    gesturesEnabled,
    toggleGestures: () => setGesturesEnabled(!gesturesEnabled),
    disableGestures: () => setGesturesEnabled(false),
    showStepVideoModal,
    openStepVideoModal: () => setShowStepVideoModal(true),
    closeStepVideoModal: () => setShowStepVideoModal(false),
    handleNextStep,
    handlePrevStep,
    handleFinishCooking,
    voice,
    gestures,
  };
}
