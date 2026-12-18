'use client';

import React, { use } from 'react';
import RecipeVideoModal from '../../../../components/recipes/RecipeVideoModal';
import { FloatingGesturePreview } from '../../../../components/gestures/FloatingGesturePreview';
import { GestureFeedbackToast } from '../../../../components/gestures/GestureFeedbackToast';
import { VoiceControlWidget } from '../../../../components/voice/VoiceControlWidget';
import { VoiceFeedbackToast } from '../../../../components/voice/VoiceFeedbackToast';
import CookingCompletionScreen from '../../../../components/recipes/cook/CookingCompletionScreen';
import CookingImmersiveHeader from '../../../../components/recipes/cook/CookingImmersiveHeader';
import CookingStepStageCard from '../../../../components/recipes/cook/CookingStepStageCard';
import { useCookingSession } from '../../../../components/recipes/cook/useCookingSession';
import { useSessionGate } from '../../../../hooks/useSessionGate';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function CookingModePage({ params }: PageProps) {
  const gate = useSessionGate('guest-or-auth');
  const resolvedParams = use(params);
  const session = useCookingSession(resolvedParams.id);

  if (gate.status === 'checking' || gate.status === 'unauthenticated' || session.isLoading || !session.recipe) {
    return (
      <div className="min-h-screen bg-[#FFF9F2] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-14 h-14 border-4 border-[#0C0A09] border-t-[#F57820] rounded-full animate-spin mx-auto" />
          <p className="font-display font-black text-base text-[#0C0A09]">
            Iniciando o Modo Cozinha...
          </p>
        </div>
      </div>
    );
  }

  if (session.isCompleted) {
    return (
      <CookingCompletionScreen
        recipeId={session.recipe.id}
        gamificationReward={session.gamificationReward}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF9F2] text-[#0C0A09] flex flex-col justify-between select-none">
      <CookingImmersiveHeader
        recipeId={session.recipe.id}
        recipeTitle={session.recipe.title}
        progressPercent={session.progressPercent}
        voiceControlEnabled={session.voiceControlEnabled}
        isVoiceListening={session.voice.isListening}
        onToggleVoiceControl={session.toggleVoiceControl}
        gesturesEnabled={session.gesturesEnabled}
        onToggleGestures={session.toggleGestures}
        isSpeaking={session.isSpeaking}
        onToggleSpeech={session.toggleSpeech}
      />

      <CookingStepStageCard
        currentStep={session.currentStep}
        currentStepIndex={session.currentStepIndex}
        stepsCount={Math.max(1, session.stepsCount)}
        timerSeconds={session.timerSeconds}
        isTimerRunning={session.isTimerRunning}
        onToggleTimer={session.toggleTimer}
        onResetTimer={session.resetTimer}
        aiChefAnswer={session.aiChefAnswer}
        onCloseAiAnswer={session.closeAiAnswer}
        isAiLoading={session.isAiLoading}
        onOpenStepVideo={session.openStepVideoModal}
        onRepeatInstruction={session.repeatCurrentInstruction}
        onPrevStep={session.handlePrevStep}
        onNextStep={session.handleNextStep}
        onFinishCooking={session.handleFinishCooking}
      />

      {/* 5. GESTOS: TOAST DE FEEDBACK E WIDGET FLUTUANTE DA CÂMERA */}
      <GestureFeedbackToast
        gesture={session.gestures.lastGesture}
        timestamp={session.gestures.lastGestureTimestamp}
      />

      <FloatingGesturePreview
        active={session.gesturesEnabled}
        handStatus={session.gestures.handStatus}
        isReady={session.gestures.isReady}
        onBridgeMessage={session.gestures.handleBridgeMessage}
        onSimulateGesture={session.gestures.triggerSimulatedGesture}
        bridgeRef={session.gestures.bridgeRef}
        onToggleActive={session.disableGestures}
      />

      {/* 6. VOZ: TOAST DE FEEDBACK E WIDGET FLUTUANTE DO MICROFONE */}
      <VoiceFeedbackToast
        command={session.voice.lastCommand}
        timestamp={session.voice.lastCommandTimestamp}
      />

      {session.voiceControlEnabled && (
        <VoiceControlWidget
          isListening={session.voice.isListening}
          isLoadingEngine={session.voice.isLoadingEngine}
          isSpeaking={session.voice.isSpeaking || session.isSpeaking}
          isSupported={session.voice.isSupported}
          transcript={session.voice.transcript}
          error={session.voice.error}
          autoSpeechEnabled={session.autoSpeechEnabled}
          onToggleListening={session.voice.toggleListening}
          onToggleAutoSpeech={session.toggleAutoSpeech}
          onSimulateCommand={session.voice.simulateVoiceCommand}
          onRepeatInstruction={session.repeatWidgetInstruction}
        />
      )}

      <RecipeVideoModal
        isOpen={session.showStepVideoModal && Boolean(session.currentStep.videoUrl)}
        videoUrl={session.currentStep.videoUrl}
        title={`${session.recipe.title} — Passo ${session.currentStepIndex + 1}`}
        posterUrl={session.recipe.imageUrl}
        onClose={session.closeStepVideoModal}
      />
    </div>
  );
}
