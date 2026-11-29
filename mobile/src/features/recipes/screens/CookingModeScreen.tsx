import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../../constants/theme';
import { AlertModal } from '../../../components/common/AlertModal';
import {
  CloseIcon,
  HandGestureIcon,
  MicrophoneIcon,
  PlayIcon,
  RefreshIcon,
  CheckIcon,
  ArrowRightIcon,
  VolumeUpIcon,
  VolumeMuteIcon,
} from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import type { Recipe } from '../../../types/api';
import { useMediaPipeGestures } from '../../../services/mediapipe/useMediaPipeGestures';
import { FloatingGesturePreview } from '../../../components/gestures/FloatingGesturePreview';
import { GestureFeedbackToast } from '../../../components/gestures/GestureFeedbackToast';
import { useVoiceControl } from '../../../services/voice/useVoiceControl';
import { VoiceControlWidget } from '../../../components/voice/VoiceControlWidget';
import { VoiceFeedbackToast } from '../../../components/voice/VoiceFeedbackToast';
import { useAuth } from '../../../contexts/AuthContext';
import { useAccessibility } from '../../../contexts/AccessibilityContext';
import { RecipeVideoModal } from '../../../components/common/RecipeVideoModal';
import { resolveMediaUrl } from '../../../utils/mediaUrl';
import { getFriendlyErrorMessage } from '../../../utils/friendlyError';

interface CookingModeScreenProps {
  route: { params: { recipeId: string; recipe?: Recipe } };
  navigation: any;
}

export const CookingModeScreen: React.FC<CookingModeScreenProps> = ({ route, navigation }) => {
  const { isGuest } = useAuth();
  const { colors: a11yColors, highContrastMode, scaleFont } = useAccessibility();
  const recipeId = route?.params?.recipeId || '1';
  const cachedRecipe = route?.params?.recipe || null;
  const [recipe, setRecipe] = useState<Recipe | null>(cachedRecipe);
  const [loading, setLoading] = useState<boolean>(!cachedRecipe);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);

  // Timer do Passo Atual
  const initialEstMin = cachedRecipe?.steps?.[0]?.estimatedTimeMinutes || 5;
  const [timerSeconds, setTimerSeconds] = useState(initialEstMin * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [showStepVideoModal, setShowStepVideoModal] = useState(false);

  const [handsFreeEnabled, setHandsFreeEnabled] = useState(false);
  const [voiceControlEnabled, setVoiceControlEnabled] = useState(false);
  const [audioDescriptionEnabled, setAudioDescriptionEnabled] = useState(false);
  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    buttonText: string;
    variant: 'info' | 'success' | 'angry' | 'confused';
    onConfirm?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    buttonText: 'Entendi',
    variant: 'info',
  });

  const closeAlert = () => setAlertState((prev) => ({ ...prev, visible: false }));

  // Rastreia duração real da sessão culinária e uso assistivo Hands-Free (voz/gestos)
  const cookingStartTimeRef = useRef<number>(Date.now());
  const usedHandsFreeSessionRef = useRef<boolean>(false);

  useEffect(() => {
    cookingStartTimeRef.current = Date.now();
    usedHandsFreeSessionRef.current = false;
  }, [recipeId]);

  useEffect(() => {
    if (handsFreeEnabled || voiceControlEnabled) {
      usedHandsFreeSessionRef.current = true;
    }
  }, [handsFreeEnabled, voiceControlEnabled]);

  // Desativa o gesto nativo de voltar no iOS para evitar conflito com janelas flutuantes
  useEffect(() => {
    navigation.setOptions?.({
      gestureEnabled: false,
    });
  }, [navigation]);

  useEffect(() => {
    if (cachedRecipe) {
      setRecipe(cachedRecipe);
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        setLoading(true);
        let data: Recipe | null = null;
        try {
          data = await api.recipes.getById(recipeId);
        } catch (fetchErr) {
          try {
            const aiRecipe = await api.ai.getRecipe(recipeId);
            if (aiRecipe) {
              data = {
                id: aiRecipe.id,
                title: aiRecipe.title,
                description: aiRecipe.description,
                difficultyLevel: aiRecipe.difficultyLevel || 'BEGINNER',
                estimatedTimeMinutes: aiRecipe.estimatedTimeMinutes || 20,
                servings: 2,
                imageUrl: null,
                images: [],
                tags: aiRecipe.tags || ['IA Tempera', 'Geladeira Inteligente'],
                isOfficial: false,
                authorName: 'Chef Nano (IA)',
                nutrition: aiRecipe.nutrition,
                ingredients: (aiRecipe.ingredients || []).map((i) => ({
                  name: i.name,
                  quantity: i.quantity || 'A gosto',
                })),
                steps: (aiRecipe.steps || []).map((s, idx) => ({
                  order: idx + 1,
                  instruction: s.instruction,
                  estimatedTimeMinutes: s.estimatedTimeMinutes || 5,
                })),
                createdBy: aiRecipe.createdBy,
                createdAt: aiRecipe.createdAt,
                updatedAt: aiRecipe.updatedAt,
              };
            }
          } catch {
            throw fetchErr;
          }
        }
        if (!data) throw new Error('Receita não encontrada.');
        setRecipe(data);
        if (data.steps && data.steps.length > 0) {
          const estMin = data.steps[0].estimatedTimeMinutes || 5;
          setTimerSeconds(estMin * 60);
        }
      } catch (err: unknown) {
        const friendly = getFriendlyErrorMessage(err, 'carregar-receita');
        setAlertState({
          visible: true,
          title: friendly.title,
          message: friendly.message,
          buttonText: friendly.buttonText,
          variant: 'angry',
          onConfirm: () => {
            closeAlert();
            navigation.goBack?.();
          },
        });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [recipeId, cachedRecipe]);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setAlertState({
            visible: true,
            title: 'Tempo Concluído!',
            message: 'O tempo deste passo do preparo finalizou.',
            buttonText: 'Ok',
            variant: 'success',
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  const steps = recipe?.steps || [];
  const currentStep = steps[currentStepIdx] || null;
  const currentStepVideoUrl = resolveMediaUrl(currentStep?.videoUrl);

  const finishCookingSession = async (message: string) => {
    let rewardDetails = '';
    if (!isGuest) {
      try {
        const elapsedMinutes = Math.max(
          1,
          Math.round((Date.now() - cookingStartTimeRef.current) / 60000)
        );
        const usedHandsFree =
          usedHandsFreeSessionRef.current || handsFreeEnabled || voiceControlEnabled;
        const recorded = await api.history.recordCooking({
          recipeId,
          timeSpentMinutes: elapsedMinutes,
          usedHandsFree,
        });
        const reward = recorded?.gamification;
        if (reward?.pointsEarned) {
          rewardDetails += `\n\n+${reward.pointsEarned} pontos ganhos`;
          if (typeof reward.totalPoints === 'number') {
            rewardDetails += ` (Total: ${reward.totalPoints} pts${reward.level ? ` · Nível ${reward.level}` : ''})`;
          }
        }
        if (reward?.newAchievementsUnlocked?.length) {
          rewardDetails += `\n🏆 Troféus desbloqueados: ${reward.newAchievementsUnlocked
            .map((a) => a.title)
            .join(', ')}`;
        }
      } catch {
        // segue exibição mesmo em modo offline
      }
    }

    setAlertState({
      visible: true,
      title: 'Prato Finalizado!',
      message: `${message}${rewardDetails}`,
      buttonText: 'Concluir',
      variant: 'success',
      onConfirm: () => {
        closeAlert();
        const routes = navigation.getState?.()?.routes;
        const prevRoute =
          Array.isArray(routes) && routes.length >= 2 ? routes[routes.length - 2] : null;
        if (typeof (navigation as any).popToTop === 'function' && navigation.canGoBack() && prevRoute?.name !== 'CookingMode') {
          (navigation as any).popToTop();
        } else if (navigation.canGoBack() && prevRoute?.name !== 'CookingMode') {
          navigation.goBack();
        } else {
          navigation.navigate('Main', { screen: 'FeedTab' });
        }
      },
    });
  };

  const handleNextStep = () => {
    voiceCtrl.stopSpeaking();
    setShowStepVideoModal(false);
    if (currentStepIdx < steps.length - 1) {
      const nextIdx = currentStepIdx + 1;
      setCurrentStepIdx(nextIdx);
      const estMin = steps[nextIdx]?.estimatedTimeMinutes || 5;
      setTimerSeconds(estMin * 60);
      setTimerRunning(false);
    } else {
      // Concluiu todos os passos!
      finishCookingSession(
        'Parabéns! Você concluiu o preparo da receita com o auxílio assistivo do Tempera.'
      );
    }
  };

  const handlePrevStep = () => {
    voiceCtrl.stopSpeaking();
    setShowStepVideoModal(false);
    if (currentStepIdx > 0) {
      const prevIdx = currentStepIdx - 1;
      setCurrentStepIdx(prevIdx);
      const estMin = steps[prevIdx]?.estimatedTimeMinutes || 5;
      setTimerSeconds(estMin * 60);
      setTimerRunning(false);
    }
  };

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Leitura em áudio dos passos e ingredientes
  const handleReadIngredients = () => {
    if (!recipe || !recipe.ingredients || recipe.ingredients.length === 0) {
      voiceCtrl.speak('Não há lista de ingredientes especificada para esta receita.');
      return;
    }
    const ingList = recipe.ingredients
      .map((i) => (i.quantity?.trim() ? `${i.quantity} de ${i.name}` : i.name))
      .join(', ');
    voiceCtrl.speak(`Ingredientes necessários: ${ingList}`);
  };

  const handleSpeakCurrentStep = () => {
    if (currentStep?.instruction) {
      voiceCtrl.speak(currentStep.instruction);
    } else {
      voiceCtrl.speak('Esta receita não possui instruções cadastradas.');
    }
  };

  const handleToggleAudioDescription = () => {
    const nextVal = !audioDescriptionEnabled;
    setAudioDescriptionEnabled(nextVal);
    if (nextVal) {
      if (currentStep?.instruction) {
        voiceCtrl.speak(currentStep.instruction);
      }
    } else {
      voiceCtrl.stopSpeaking();
    }
  };

  // Narração automática de audiodescrição ao avançar/voltar passos
  useEffect(() => {
    if (audioDescriptionEnabled && currentStep?.instruction) {
      voiceCtrl.speak(currentStep.instruction);
    }
  }, [currentStepIdx]);

  // Controle por Voz Hands-Free (Web Speech API)
  const voiceCtrl = useVoiceControl({
    enabled: voiceControlEnabled,
    onNextStep: handleNextStep,
    onPrevStep: handlePrevStep,
    onRepeatStep: handleSpeakCurrentStep,
    onToggleTimer: () => setTimerRunning((prev) => !prev),
    onStartTimer: () => setTimerRunning(true),
    onPauseTimer: () => setTimerRunning(false),
    onReadIngredients: handleReadIngredients,
    onFinishRecipe: () => {
      finishCookingSession('Parabéns! Você concluiu o preparo com comandos de voz do Tempera.');
    },
    onHelp: () => {
      voiceCtrl.speak('Você pode dizer: Próximo passo, Voltar passo, Iniciar timer, Pausar timer, Ingredientes, ou Repetir instrução.');
    },
  });

  // Controle por Gestos Hands-Free (Google MediaPipe Hands)
  const {
    isReady,
    handStatus,
    lastGesture,
    lastGestureTimestamp,
    bridgeRef,
    handleBridgeMessage,
    triggerSimulatedGesture,
  } = useMediaPipeGestures({
    enabled: handsFreeEnabled,
    onThumbsUp: handleNextStep,
    onThumbsDown: handlePrevStep,
    onOpenPalm: () => setTimerRunning((prev) => !prev),
  });

  const handleExitCooking = () => {
    voiceCtrl.stopSpeaking();
    const routes = navigation.getState?.()?.routes;
    const prevRoute = Array.isArray(routes) && routes.length >= 2 ? routes[routes.length - 2] : null;
    if (navigation.canGoBack() && prevRoute?.name !== 'CookingMode') {
      navigation.goBack();
    } else {
      navigation.navigate('Main', { screen: 'FeedTab' });
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, styles.center, { backgroundColor: a11yColors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: a11yColors.textSecondary }]}>Iniciando Modo Cozinha...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: a11yColors.background }]}>
      {/* Feedback Visual Animado de Gestos */}
      <GestureFeedbackToast gesture={lastGesture} timestamp={lastGestureTimestamp} />

      {/* Feedback Visual Animado de Voz */}
      <VoiceFeedbackToast
        command={voiceCtrl.lastCommand}
        timestamp={voiceCtrl.lastCommandTimestamp}
      />

      {/* Barra Superior com Alto Contraste */}
      <View
        testID="cooking-mode-screen"
        style={[
          styles.topBar,
          { backgroundColor: a11yColors.surface, borderBottomColor: a11yColors.border },
        ]}
      >
        <TouchableOpacity
          testID="cooking-mode-exit"
          style={[
            styles.exitBtn,
            highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
          ]}
          onPress={handleExitCooking}
          activeOpacity={0.7}
        >
          <CloseIcon size={18} color={a11yColors.textPrimary} />
          <Text style={[styles.exitBtnText, { color: a11yColors.textPrimary }]}>Sair</Text>
        </TouchableOpacity>

        <View style={styles.topBarRightControls}>
          {/* Botão de Audiodescrição / Áudio Falado */}
          <TouchableOpacity
            style={[
              styles.handsFreeToggleBtn,
              audioDescriptionEnabled
                ? styles.handsFreeToggleBtnActive
                : styles.handsFreeToggleBtnInactive,
            ]}
            onPress={handleToggleAudioDescription}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={audioDescriptionEnabled ? 'Audiodescrição ativada' : 'Audiodescrição desativada'}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: !audioDescriptionEnabled
                    ? '#A8A29E'
                    : '#15803D',
                },
              ]}
            />
            {audioDescriptionEnabled ? (
              <VolumeUpIcon size={15} color="#0C0A09" />
            ) : (
              <VolumeMuteIcon size={15} color="#0C0A09" />
            )}
            <Text style={styles.handsFreeToggleBtnText}>
              {audioDescriptionEnabled ? 'ÁUDIO ON' : 'ÁUDIO'}
            </Text>
          </TouchableOpacity>

          {/* Botão de Toggle de Voz */}
          <TouchableOpacity
            style={[
              styles.handsFreeToggleBtn,
              voiceControlEnabled && voiceCtrl.isListening
                ? styles.voiceToggleBtnListening
                : voiceControlEnabled
                ? styles.handsFreeToggleBtnActive
                : styles.handsFreeToggleBtnInactive,
            ]}
            onPress={() => setVoiceControlEnabled((prev) => !prev)}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: !voiceControlEnabled
                    ? '#A8A29E'
                    : voiceCtrl.isListening
                    ? '#15803D'
                    : '#FED74C',
                },
              ]}
            />
            <MicrophoneIcon size={15} color="#0C0A09" />
            <Text style={styles.handsFreeToggleBtnText}>
              {voiceControlEnabled ? (voiceCtrl.isListening ? 'VOZ ON' : 'VOZ') : 'VOZ OFF'}
            </Text>
          </TouchableOpacity>

          {/* Botão de Toggle de Gestos */}
          <TouchableOpacity
            style={[
              styles.handsFreeToggleBtn,
              handsFreeEnabled ? styles.handsFreeToggleBtnActive : styles.handsFreeToggleBtnInactive,
            ]}
            onPress={() => setHandsFreeEnabled((prev) => !prev)}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: !handsFreeEnabled
                    ? '#A8A29E'
                    : handStatus.detected
                    ? '#22C55E'
                    : '#FED74C',
                },
              ]}
            />
            <HandGestureIcon size={15} color="#0C0A09" />
            <Text style={styles.handsFreeToggleBtnText}>
              {handsFreeEnabled ? 'GESTOS ON' : 'GESTOS OFF'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Progresso de Passos */}
      <View style={styles.progressBarWrapper}>
        <View
          style={[
            styles.progressBarFill,
            { width: `${((currentStepIdx + 1) / Math.max(steps.length, 1)) * 100}%` },
          ]}
        />
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Contador do Passo */}
        <View style={styles.stepBadge}>
          <Text style={styles.stepBadgeText}>
            PASSO {steps.length > 0 ? currentStepIdx + 1 : 1} DE {Math.max(steps.length, 1)}
          </Text>
        </View>

        {/* Instrução em Fonte Extragrande para Leitura à Distância */}
        <View
          style={[
            styles.instructionCard,
            { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
          ]}
        >
          <Text
            style={[
              styles.instructionText,
              { color: a11yColors.textPrimary, fontSize: scaleFont(22), lineHeight: scaleFont(32) },
            ]}
          >
            {currentStep?.instruction || 'Siga as instruções com calma.'}
          </Text>

          {/* Botões de Apoio do Passo: Áudio + Vídeo */}
          <View style={styles.stepActionsRow}>
            <TouchableOpacity
              style={[
                styles.listenStepBtn,
                voiceCtrl.isSpeaking && styles.listenStepBtnSpeaking,
              ]}
              onPress={() => {
                if (voiceCtrl.isSpeaking) {
                  voiceCtrl.stopSpeaking();
                } else {
                  handleSpeakCurrentStep();
                }
              }}
              activeOpacity={0.8}
              accessibilityLabel={voiceCtrl.isSpeaking ? 'Parar leitura de áudio' : 'Ouvir instrução do passo em voz alta'}
            >
              <VolumeUpIcon size={18} color="#0C0A09" />
              <Text style={styles.listenStepBtnText}>
                {voiceCtrl.isSpeaking ? 'Parar Áudio' : 'Ouvir Passo'}
              </Text>
              {voiceCtrl.isSpeaking && <View style={styles.speakingIndicatorDot} />}
            </TouchableOpacity>

            {currentStepVideoUrl && (
              <TouchableOpacity
                style={styles.stepVideoBtn}
                onPress={() => {
                  voiceCtrl.stopSpeaking();
                  setShowStepVideoModal(true);
                }}
                activeOpacity={0.8}
                accessibilityLabel={`Ver vídeo demonstrativo do passo ${currentStepIdx + 1}`}
              >
                <PlayIcon size={16} color="#FFFFFF" />
                <Text style={styles.stepVideoBtnText}>Ver Vídeo do Passo</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Cronômetro de Bancada */}
        <View
          style={[
            styles.timerCard,
            { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
          ]}
        >
          <Text style={[styles.timerDisplay, { color: a11yColors.textPrimary }]}>
            {formatTimer(timerSeconds)}
          </Text>
          <View style={styles.timerControls}>
            <TouchableOpacity
              testID="cooking-mode-timer-toggle"
              style={[
                styles.timerBtn,
                timerRunning ? styles.timerBtnPause : styles.timerBtnPlay,
                highContrastMode && { borderColor: '#FFFFFF' },
              ]}
              onPress={() => setTimerRunning((prev) => !prev)}
              activeOpacity={0.8}
            >
              <Text style={styles.timerBtnText}>{timerRunning ? 'Pausar Timer' : 'Iniciar Timer'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.timerResetBtn,
                highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
              ]}
              onPress={() => {
                setTimerRunning(false);
                const estMin = currentStep?.estimatedTimeMinutes || 5;
                setTimerSeconds(estMin * 60);
              }}
              activeOpacity={0.8}
            >
              <RefreshIcon size={18} color={a11yColors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Dica de Gestos e Voz */}
        <View
          style={[
            styles.gestureTipCard,
            highContrastMode && { backgroundColor: '#261C0A', borderColor: '#FBBF24' },
          ]}
        >
          <View style={styles.gestureIcon}>
            <HandGestureIcon size={20} color="#0C0A09" />
          </View>
          <Text style={[styles.gestureTipText, highContrastMode && { color: '#FDE68A' }]}>
            Dica: Use gestos na câmera (👍 avançar, 👎 voltar, ✋ timer) ou fale "Próximo passo", "Voltar", "Timer"! Arraste os widgets para onde preferir.
          </Text>
        </View>
      </ScrollView>

      {/* Rodapé de Navegação com Botões Grandes */}
      <View
        style={[
          styles.footer,
          { backgroundColor: a11yColors.surface, borderTopColor: a11yColors.border },
        ]}
      >
        <TouchableOpacity
          testID="cooking-mode-prev"
          style={[
            styles.navBtn,
            styles.navBtnPrev,
            highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
            currentStepIdx === 0 && styles.navBtnDisabled,
          ]}
          onPress={handlePrevStep}
          disabled={currentStepIdx === 0}
          activeOpacity={0.8}
        >
          <Text style={[styles.navBtnPrevText, { color: a11yColors.textPrimary }]}>Voltar</Text>
        </TouchableOpacity>

        <TouchableOpacity
          testID={steps.length === 0 || currentStepIdx >= steps.length - 1 ? 'cooking-mode-finish' : 'cooking-mode-next'}
          style={[styles.navBtn, styles.navBtnNext]}
          onPress={handleNextStep}
          activeOpacity={0.8}
        >
          <Text style={styles.navBtnNextText}>
            {steps.length === 0 || currentStepIdx >= steps.length - 1 ? 'Concluir Prato' : 'Próximo Passo'}
          </Text>
          <ArrowRightIcon size={18} color="#0C0A09" />
        </TouchableOpacity>
      </View>

      {/* Widget Flutuante de Voz (Canto Esquerdo) */}
      <VoiceControlWidget
        active={voiceControlEnabled}
        bridgeActive={true}
        isListening={voiceCtrl.isListening}
        isSpeaking={voiceCtrl.isSpeaking}
        isProcessing={voiceCtrl.isProcessing}
        isReady={voiceCtrl.isReady}
        transcript={voiceCtrl.transcript}
        error={voiceCtrl.error}
        autoSpeechEnabled={false}
        onBridgeMessage={voiceCtrl.handleBridgeMessage}
        onToggleListening={voiceCtrl.toggleListening}
        onToggleAutoSpeech={() => {}}
        onSimulateCommand={voiceCtrl.simulateVoiceCommand}
        onRepeatInstruction={handleSpeakCurrentStep}
        bridgeRef={voiceCtrl.bridgeRef}
        onToggleActive={() => setVoiceControlEnabled(false)}
      />

      {/* Mini-Preview Flutuante de Gestos MediaPipe (Canto Direito) */}
      <FloatingGesturePreview
        active={handsFreeEnabled}
        handStatus={handStatus}
        isReady={isReady}
        onBridgeMessage={handleBridgeMessage}
        onSimulateGesture={triggerSimulatedGesture}
        bridgeRef={bridgeRef}
        onToggleActive={() => setHandsFreeEnabled((prev) => !prev)}
      />

      <RecipeVideoModal
        visible={showStepVideoModal && Boolean(currentStepVideoUrl)}
        videoUrl={currentStepVideoUrl}
        title={`${recipe?.title || 'Modo Cozinha'} — Passo ${currentStepIdx + 1}`}
        onClose={() => setShowStepVideoModal(false)}
      />

      <AlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        buttonText={alertState.buttonText}
        variant={alertState.variant}
        onClose={() => {
          if (alertState.onConfirm) {
            alertState.onConfirm();
          } else {
            closeAlert();
          }
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9F2',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '700',
    color: '#0C0A09',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 2.5,
    borderBottomColor: '#0C0A09',
    backgroundColor: '#FFFFFF',
  },
  exitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  exitBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  topBarRightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    flexShrink: 1,
    gap: 6,
  },
  handsFreeToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 5,
    gap: 5,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  handsFreeToggleBtnActive: {
    backgroundColor: '#DCFCE7',
  },
  voiceToggleBtnListening: {
    backgroundColor: '#86EFAC',
    borderColor: '#15803D',
  },
  handsFreeToggleBtnInactive: {
    backgroundColor: '#E7E5E4',
    borderColor: '#78716C',
  },
  handsFreeToggleBtnText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#0C0A09',
    letterSpacing: 0.2,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  progressBarWrapper: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderBottomWidth: 2,
    borderBottomColor: '#0C0A09',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#F57820',
  },
  scrollArea: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 12,
  },
  stepBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FED74C',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  stepBadgeText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0C0A09',
  },
  instructionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3.5,
    borderColor: '#0C0A09',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    marginVertical: 12,
  },
  instructionText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0C0A09',
    lineHeight: 32,
  },
  stepActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
  },
  listenStepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 6,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  listenStepBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0C0A09',
    letterSpacing: 0.2,
  },
  stepVideoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#EA580C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 6,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  stepVideoBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  listenStepBtnSpeaking: {
    backgroundColor: '#FED74C',
    borderColor: '#0C0A09',
  },
  speakingIndicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DC2626',
    marginLeft: 2,
  },
  timerCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  timerDisplay: {
    fontSize: 48,
    fontWeight: '900',
    color: '#0C0A09',
    letterSpacing: 2,
    marginBottom: 10,
  },
  timerControls: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  timerBtn: {
    flex: 1,
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  timerBtnPlay: {
    backgroundColor: '#22C55E',
  },
  timerBtnPause: {
    backgroundColor: '#FED74C',
  },
  timerBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
  },
  timerResetBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gestureTipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFDF9',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  gestureIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FED74C',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gestureTipText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: '#4B5563',
    lineHeight: 16,
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    borderTopWidth: 2.5,
    borderTopColor: '#0C0A09',
    backgroundColor: '#FFFFFF',
  },
  navBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 3,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    gap: 8,
  },
  navBtnPrev: {
    backgroundColor: '#FFFFFF',
    flex: 0.8,
  },
  navBtnPrevText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0C0A09',
  },
  navBtnNext: {
    backgroundColor: '#FED74C',
    flex: 1.4,
  },
  navBtnNextText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0C0A09',
  },
  navBtnDisabled: {
    opacity: 0.4,
  },
});
