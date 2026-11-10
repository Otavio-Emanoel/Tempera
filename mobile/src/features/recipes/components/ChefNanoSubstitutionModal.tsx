import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  SparklesIcon,
  CloseIcon,
  MicrophoneIcon,
  CheckIcon,
  ChefHatIcon,
  ArrowRightIcon,
  VolumeUpIcon,
} from '../../../components/common/VectorIcons';
import { colors } from '../../../constants/theme';
import { api } from '../../../services/api';
import type {
  Recipe,
  Ingredient,
  SubstitutionOption,
  SubstitutionResponse,
} from '../../../types/api';

interface ChefNanoSubstitutionModalProps {
  visible: boolean;
  onClose: () => void;
  recipe: Recipe;
  initialVoiceQuery?: string;
  isVoiceListening: boolean;
  voiceTranscript: string;
  isTranscriptFinal?: boolean;
  transcriptSeq?: number;
  onToggleVoice: () => void;
  onSpeakText?: (text: string) => void;
  onApplySubstitution: (originalIngredientName: string, option: SubstitutionOption) => void;
  onUndoSubstitution?: (originalIngredientName: string) => void;
  swappedSummary?: Array<{ originalName: string; newName: string; ratio: string }>;
}

const REASON_FILTERS = [
  { id: 'indisponivel', label: 'Sem em casa', value: 'não tenho este ingrediente em casa' },
  { id: 'lactose', label: 'Zero Lactose', value: 'intolerância à lactose / sem lactose' },
  { id: 'vegano', label: 'Vegano', value: 'adaptação 100% vegetal / vegana' },
  { id: 'gluten', label: 'Sem Glúten', value: 'restrição ao glúten' },
];

function normalizeSimple(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,/#!$%^&*;:{}=\-_~()?]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanSpokenIngredientQuery(raw: string): string {
  return (raw || '')
    .trim()
    .replace(/^(?:(?:ei|oi|ola|olá|fala|opa)\b\s*)*(?:chefe?\b\s*)?(?:nano\b\s*)?/i, '')
    .trim()
    .replace(/^(?:chefe?\s*nano|chefe?|nano)\b\s*/i, '')
    .trim()
    .replace(
      /^(?:eu\s+)?(?:não\s+tenho|nao\s+tenho|quero|gostaria\s+de|posso|preciso|como\s+fa[cç]o\s+para|como|vamos|pode)?\s*(?:trocar|substituir|mudar|tirar|adaptar|alterar)?\s*(?:\b(?:o|a|os|as|um|uma|este|esta|esse|essa)\b\s*)*(?:\b(?:ingredientes?|itens?|item)\b\s*)*(?:\b(?:de|do|da|dos|das|o|a|os|as)\b\s*)*/i,
      ''
    )
    .trim()
    .replace(
      /\s*(?:\b(?:por\s+outro|por\s+outra|por\s+algo|sem\s+lactose|zero\s+lactose|sem\s+gl[uú]ten|vegano|vegana|vegetal|por\s+favor|na\s+receita|da\s+receita)\b\s*)+$/i,
      ''
    )
    .trim();
}

export const ChefNanoSubstitutionModal: React.FC<ChefNanoSubstitutionModalProps> = ({
  visible,
  onClose,
  recipe,
  initialVoiceQuery,
  isVoiceListening,
  voiceTranscript,
  isTranscriptFinal = false,
  transcriptSeq = 0,
  onToggleVoice,
  onSpeakText,
  onApplySubstitution,
  onUndoSubstitution,
  swappedSummary = [],
}) => {
  const [inputText, setInputText] = useState('');
  const [selectedReason, setSelectedReason] = useState<string>(REASON_FILTERS[0].value);
  const [isLoading, setIsLoading] = useState(false);
  const [currentResult, setCurrentResult] = useState<SubstitutionResponse | null>(null);
  const [activeOptionIndex, setActiveOptionIndex] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Diga o nome do ingrediente que deseja substituir ou toque em um item abaixo.'
  );
  const [autoSendingText, setAutoSendingText] = useState<string>('');

  const debounceTimerRef = useRef<any>(null);
  const lastSubmittedVoiceRef = useRef<string>('');
  const lastSubmittedTimeRef = useRef<number>(0);
  const lastProcessedSeqRef = useRef<number>(transcriptSeq);
  const processSpokenPhraseRef = useRef<(phrase: string) => void>(() => {});

  const executeSubstitutionRequest = useCallback(
    async (rawQuery: string, reasonOverride?: string) => {
      const cleaned = cleanSpokenIngredientQuery(rawQuery);
      if (!cleaned || cleaned.length < 2 || isLoading) return;

      setAutoSendingText('');
      setInputText('');
      setIsLoading(true);
      setStatusMessage(`Consultando Chef Nano para "${cleaned}"...`);

      try {
        const reasonToUse = reasonOverride || selectedReason;
        const response = await api.ai.substituteIngredient({
          targetIngredient: cleaned,
          reason: reasonToUse,
          recipeContext: recipe.title,
          recipeIngredients: (recipe.ingredients || []).map((ing) => ({
            name: ing.name,
            quantity: ing.quantity,
          })),
          allowFallback: true,
        });

        setCurrentResult(response);
        setActiveOptionIndex(0);

        // Caso o ingrediente não exista nesta receita
        if (response.foundInRecipe === false || !response.options || response.options.length === 0) {
          const warningText =
            response.spokenSummary ||
            response.nanoAdvice ||
            `O ingrediente ${cleaned} não faz parte da receita de ${recipe.title}.`;
          setStatusMessage(warningText);
          onSpeakText?.(warningText);
          return;
        }

        // Aplica automaticamente a Opção 1 na receita sem exigir nenhum clique!
        const bestOption = response.options[0];
        onApplySubstitution(response.targetIngredient, bestOption);
        setStatusMessage(
          `Substituído automaticamente: "${response.targetIngredient}" por "${bestOption.name}". Diga "opção 2" ou "opção 3" para mudar.`
        );

        // Chef Nano fala o resumo com as opções disponíveis
        const toSpeak =
          response.spokenSummary ||
          `Para substituir ${response.targetIngredient}, encontrei ${response.options.length} opções. A opção 1, ${bestOption.name}, foi aplicada na receita. Diga opção 2 ou 3 para mudar.`;
        onSpeakText?.(toSpeak);
      } catch {
        const errText = 'Não foi possível consultar o Chef Nano agora. Tente falar novamente o nome do ingrediente.';
        setStatusMessage(errText);
        onSpeakText?.(errText);
      } finally {
        setIsLoading(false);
      }
    },
    [isLoading, selectedReason, recipe, onApplySubstitution, onSpeakText]
  );

  // Processa comandos de voz dentro do modal (opção 1/2/3, desfazer, fechar, ou nome de ingrediente)
  const processSpokenPhrase = useCallback(
    (phrase: string) => {
      const norm = normalizeSimple(phrase);
      if (!norm) return;

      // Evita disparar exatamente a mesma frase duas vezes seguidas em menos de 2.2s
      const now = Date.now();
      if (
        norm === lastSubmittedVoiceRef.current &&
        now - lastSubmittedTimeRef.current < 2200
      ) {
        return;
      }

      // Ignora caso seja apenas a wake-word pura sem ingrediente
      if (
        /^(ei chef|oi chef|ola chef|ei chefe|oi chefe|ola chefe|chef nano|chefe nano|ei nano|oi nano|chef|chefe|nano|trocar ingrediente|substituir ingrediente|trocar|substituir)$/.test(
          norm
        )
      ) {
        return;
      }

      // 1. Comando de voz para fechar o modal
      if (/\b(fechar|pronto|concluir|sair|terminei)\b/.test(norm)) {
        lastSubmittedVoiceRef.current = norm;
        lastSubmittedTimeRef.current = now;
        onClose();
        return;
      }

      // 2. Comando de voz para desfazer a substituição atual
      if (/\b(desfazer|cancelar|voltar|original)\b/.test(norm)) {
        if (currentResult && onUndoSubstitution) {
          lastSubmittedVoiceRef.current = norm;
          lastSubmittedTimeRef.current = now;
          onUndoSubstitution(currentResult.targetIngredient);
          const undoMsg = `Substituição desfeita. "${currentResult.targetIngredient}" voltou para a receita original.`;
          setStatusMessage(undoMsg);
          onSpeakText?.(undoMsg);
          setCurrentResult(null);
        }
        return;
      }

      // 3. Comando de voz para trocar entre Opção 1, Opção 2 ou Opção 3
      if (currentResult && currentResult.options && currentResult.options.length > 0) {
        let targetIdx = -1;
        if (/\b(opcao um|opcao 1|primeira opcao|primeira|numero um)\b/.test(norm)) {
          targetIdx = 0;
        } else if (/\b(opcao dois|opcao 2|segunda opcao|segunda|numero dois)\b/.test(norm)) {
          targetIdx = 1;
        } else if (/\b(opcao tres|opcao 3|terceira opcao|terceira|numero tres)\b/.test(norm)) {
          targetIdx = 2;
        }

        if (targetIdx !== -1 && currentResult.options[targetIdx]) {
          lastSubmittedVoiceRef.current = norm;
          lastSubmittedTimeRef.current = now;
          const chosen = currentResult.options[targetIdx];
          setActiveOptionIndex(targetIdx);
          onApplySubstitution(currentResult.targetIngredient, chosen);
          const switchMsg = `Alterado para Opção ${targetIdx + 1}: "${chosen.name}" aplicado na receita.`;
          setStatusMessage(switchMsg);
          onSpeakText?.(`Opção ${targetIdx + 1} aplicada: ${chosen.name}.`);
          return;
        }
      }

      // 4. Detecta se o usuário mencionou restrição na frase falada
      let detectedReason = selectedReason;
      if (norm.includes('sem lactose') || norm.includes('zero lactose')) {
        detectedReason = REASON_FILTERS[1].value;
        setSelectedReason(detectedReason);
      } else if (norm.includes('vegano') || norm.includes('vegana') || norm.includes('vegetal')) {
        detectedReason = REASON_FILTERS[2].value;
        setSelectedReason(detectedReason);
      } else if (norm.includes('sem gluten')) {
        detectedReason = REASON_FILTERS[3].value;
        setSelectedReason(detectedReason);
      }

      const cleanedQuery = cleanSpokenIngredientQuery(phrase);
      if (cleanedQuery.length >= 2) {
        lastSubmittedVoiceRef.current = norm;
        lastSubmittedTimeRef.current = now;
        executeSubstitutionRequest(cleanedQuery, detectedReason);
      }
    },
    [currentResult, onClose, onUndoSubstitution, onApplySubstitution, onSpeakText, selectedReason, executeSubstitutionRequest]
  );

  useEffect(() => {
    processSpokenPhraseRef.current = processSpokenPhrase;
  }, [processSpokenPhrase]);

  // Quando o modal abre
  useEffect(() => {
    if (visible && recipe) {
      lastProcessedSeqRef.current = transcriptSeq;
      const cleanedInitial = cleanSpokenIngredientQuery(initialVoiceQuery || '');
      if (cleanedInitial.length >= 2) {
        lastSubmittedVoiceRef.current = normalizeSimple(initialVoiceQuery || cleanedInitial);
        lastSubmittedTimeRef.current = Date.now();
        executeSubstitutionRequest(cleanedInitial);
      } else {
        setStatusMessage(
          'Escuta ativa: fale o ingrediente que deseja trocar (ele será enviado e substituído automaticamente).'
        );
      }
    } else if (!visible) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      setAutoSendingText('');
    }
  }, [visible, recipe?.id, initialVoiceQuery]);

  // Auto-envio fluido quando o usuário fala no microfone (sem precisar clicar em Enviar!)
  useEffect(() => {
    if (!visible) {
      setAutoSendingText('');
      return;
    }

    if (transcriptSeq <= lastProcessedSeqRef.current) {
      return;
    }

    const clean = (voiceTranscript || '').trim();
    if (!clean) {
      return;
    }

    const norm = normalizeSimple(clean);
    if (!norm) return;

    // Ignora wake-word sozinha
    if (
      /^(ei chef|oi chef|ola chef|ei chefe|oi chefe|ola chefe|chef nano|chefe nano|ei nano|oi nano|chef|chefe|nano|trocar ingrediente|substituir ingrediente|trocar|substituir)$/.test(
        norm
      )
    ) {
      lastProcessedSeqRef.current = transcriptSeq;
      return;
    }

    setAutoSendingText(clean);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Se o motor de voz marcou como final, envia quase instantaneamente (150ms); se parcial, aguarda 650ms de pausa
    const waitMs = isTranscriptFinal ? 150 : 650;
    const seqAtSchedule = transcriptSeq;
    debounceTimerRef.current = setTimeout(() => {
      lastProcessedSeqRef.current = seqAtSchedule;
      setAutoSendingText('');
      processSpokenPhraseRef.current(clean);
    }, waitMs);
  }, [voiceTranscript, isTranscriptFinal, transcriptSeq, visible]);

  const handleSelectOptionManual = (idx: number) => {
    if (!currentResult || !currentResult.options[idx]) return;
    const chosen = currentResult.options[idx];
    setActiveOptionIndex(idx);
    onApplySubstitution(currentResult.targetIngredient, chosen);
    setStatusMessage(
      `Opção ${idx + 1} aplicada na receita: "${chosen.name}" (${chosen.ratio}).`
    );
    onSpeakText?.(`Opção ${idx + 1} aplicada: ${chosen.name}.`);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          {/* 1. Cabeçalho Limpo e Direto */}
          <View style={styles.header}>
            <View style={styles.headerTitleGroup}>
              <View style={styles.headerIconBox}>
                <ChefHatIcon size={18} color="#0C0A09" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.headerTitle}>Substituição Inteligente</Text>
                <Text style={styles.headerRecipeName} numberOfLines={1}>
                  {recipe.title}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              accessibilityLabel="Fechar modal de substituição"
            >
              <CloseIcon size={16} color="#0C0A09" />
            </TouchableOpacity>
          </View>

          {/* 2. Barra de Status de Voz e Envio Automático */}
          <View
            style={[
              styles.voiceStatusBar,
              isVoiceListening ? styles.voiceStatusActive : styles.voiceStatusMuted,
            ]}
          >
            <TouchableOpacity
              style={[
                styles.voiceTogglePill,
                isVoiceListening ? styles.voiceTogglePillOn : styles.voiceTogglePillOff,
              ]}
              onPress={onToggleVoice}
            >
              <MicrophoneIcon size={14} color={isVoiceListening ? '#FFFFFF' : '#0C0A09'} />
              <Text
                style={[
                  styles.voiceToggleText,
                  isVoiceListening && { color: '#FFFFFF' },
                ]}
              >
                {isVoiceListening ? 'Voz Ativa' : 'Voz Pausada'}
              </Text>
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              {autoSendingText ? (
                <Text style={styles.voiceLiveTranscript} numberOfLines={1}>
                  Enviando: "{autoSendingText}"...
                </Text>
              ) : (
                <Text style={styles.voiceStatusHint} numberOfLines={2}>
                  {statusMessage}
                </Text>
              )}
            </View>
          </View>

          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* 3. Motivo da Adaptação (Compacto) */}
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionLabel}>Preferência da troca:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalRow}
              >
                {REASON_FILTERS.map((rf) => {
                  const active = selectedReason === rf.value;
                  return (
                    <TouchableOpacity
                      key={rf.id}
                      style={[styles.filterPill, active && styles.filterPillActive]}
                      onPress={() => {
                        setSelectedReason(rf.value);
                        if (currentResult && !isLoading) {
                          executeSubstitutionRequest(currentResult.targetIngredient, rf.value);
                        }
                      }}
                    >
                      <Text
                        style={[
                          styles.filterPillText,
                          active && styles.filterPillTextActive,
                        ]}
                      >
                        {rf.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* 4. Estado de Carregamento */}
            {isLoading && (
              <View style={styles.loadingCard}>
                <ActivityIndicator size="small" color={colors.secondary} />
                <Text style={styles.loadingCardText}>
                  Consultando IA e aplicando a melhor substituição na receita...
                </Text>
              </View>
            )}

            {/* 5. Ingrediente não encontrado na receita */}
            {!isLoading &&
              currentResult &&
              (currentResult.foundInRecipe === false ||
                !currentResult.options ||
                currentResult.options.length === 0) && (
                <View style={styles.notFoundBanner}>
                  <View style={styles.notFoundHeader}>
                    <Text style={styles.notFoundTitle}>
                      INGREDIENTE NÃO ESTÁ NA RECEITA
                    </Text>
                    {onSpeakText && (
                      <TouchableOpacity
                        style={styles.replayAudioBtn}
                        onPress={() =>
                          onSpeakText(
                            currentResult.spokenSummary || currentResult.nanoAdvice
                          )
                        }
                        accessibilityLabel="Ouvir aviso do Chef Nano"
                      >
                        <VolumeUpIcon size={13} color="#0C0A09" />
                        <Text style={styles.replayAudioText}>Ouvir</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <Text style={styles.notFoundAdvice}>
                    {currentResult.nanoAdvice ||
                      `O ingrediente "${currentResult.targetIngredient}" não faz parte desta receita.`}
                  </Text>
                  <Text style={styles.notFoundHint}>
                    Toque ou fale um dos ingredientes da receita abaixo para ver substitutos:
                  </Text>
                </View>
              )}

            {/* 6. Resultado Atual Aplicado Automaticamente (No topo para visualização imediata no mobile) */}
            {!isLoading &&
              currentResult &&
              currentResult.options &&
              currentResult.options.length > 0 && (
                <View style={styles.resultContainer}>
                  <View style={styles.autoAppliedBanner}>
                    <View style={styles.autoAppliedHeader}>
                      <View style={styles.autoAppliedTitleGroup}>
                        <View style={styles.checkBadge}>
                          <CheckIcon size={12} color="#FFFFFF" />
                        </View>
                        <Text style={styles.autoAppliedTitle}>
                          SUBSTITUIÇÃO APLICADA NA RECEITA
                        </Text>
                      </View>

                      {onSpeakText && (
                        <TouchableOpacity
                          style={styles.replayAudioBtn}
                          onPress={() => {
                            const toSpeak =
                              currentResult.spokenSummary ||
                              `Para substituir ${currentResult.targetIngredient}, encontrei ${currentResult.options.length} opções. A opção ${activeOptionIndex + 1}, ${currentResult.options[activeOptionIndex]?.name}, está aplicada na receita. Diga opção 2 ou 3 para mudar.`;
                            onSpeakText(toSpeak);
                          }}
                          accessibilityLabel="Ouvir resumo das opções"
                        >
                          <VolumeUpIcon size={13} color="#0C0A09" />
                          <Text style={styles.replayAudioText}>Ouvir opções</Text>
                        </TouchableOpacity>
                      )}
                    </View>

                    <Text style={styles.swapSummaryLine}>
                      <Text style={styles.swapOriginalText}>
                        {currentResult.targetIngredient}
                      </Text>
                      {'  foi trocado por  '}
                      <Text style={styles.swapNewText}>
                        {currentResult.options[activeOptionIndex]?.name}
                      </Text>
                    </Text>

                    <Text style={styles.nanoAdviceText}>{currentResult.nanoAdvice}</Text>

                    {onUndoSubstitution && (
                      <TouchableOpacity
                        style={styles.undoBtn}
                        onPress={() => {
                          onUndoSubstitution(currentResult.targetIngredient);
                          const undoMsg = `Substituição desfeita. "${currentResult.targetIngredient}" voltou para a receita original.`;
                          setStatusMessage(undoMsg);
                          onSpeakText?.(undoMsg);
                          setCurrentResult(null);
                        }}
                      >
                        <Text style={styles.undoBtnText}>
                          Desfazer (ou diga "desfazer")
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  <Text style={styles.alternativesHeader}>
                    Alternativas disponíveis (diga "opção 1", "opção 2" ou "opção 3"):
                  </Text>

                  {currentResult.options.map((opt, idx) => {
                    const isSelected = idx === activeOptionIndex;
                    return (
                      <TouchableOpacity
                        key={`${opt.name}-${idx}`}
                        style={[
                          styles.optionRowCard,
                          isSelected && styles.optionRowCardActive,
                        ]}
                        onPress={() => handleSelectOptionManual(idx)}
                        activeOpacity={0.8}
                      >
                        <View style={styles.optionTopLine}>
                          <View style={styles.optionIndexBadge}>
                            <Text style={styles.optionIndexText}>Opção {idx + 1}</Text>
                          </View>
                          <Text style={styles.optionTitleText} numberOfLines={1}>
                            {opt.name}
                          </Text>
                          {isSelected && (
                            <View style={styles.activeTag}>
                              <Text style={styles.activeTagText}>EM USO</Text>
                            </View>
                          )}
                        </View>

                        <Text style={styles.optionMetaText}>
                          Proporção: {opt.ratio}
                        </Text>
                        <Text style={styles.optionDetailText}>
                          {opt.textureImpact} {opt.preparationTip}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

            {/* 6. Ingredientes da Receita (Toque ou Fale o Nome) */}
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionLabel}>
                {currentResult
                  ? 'Trocar outro ingrediente da receita (fale o nome ou toque):'
                  : 'Ingredientes da receita (fale o nome ou toque para substituir):'}
              </Text>
              <View style={styles.ingredientsWrap}>
                {(recipe.ingredients || []).map((ing: Ingredient, idx: number) => {
                  const isCurrentlyTargeted =
                    currentResult &&
                    normalizeSimple(ing.name).includes(
                      normalizeSimple(currentResult.targetIngredient)
                    );
                  return (
                    <TouchableOpacity
                      key={`${ing.name}-${idx}`}
                      style={[
                        styles.ingChip,
                        isCurrentlyTargeted && styles.ingChipSelected,
                      ]}
                      onPress={() => executeSubstitutionRequest(ing.name)}
                      disabled={isLoading}
                    >
                      <Text
                        style={[
                          styles.ingChipText,
                          isCurrentlyTargeted && styles.ingChipTextSelected,
                        ]}
                        numberOfLines={1}
                      >
                        {ing.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* 7. Resumo das trocas já feitas nesta receita */}
            {swappedSummary.length > 0 && (
              <View style={styles.historyBox}>
                <Text style={styles.historyTitle}>
                  Adaptações ativas nesta receita ({swappedSummary.length}):
                </Text>
                {swappedSummary.map((item, i) => (
                  <View key={`${item.originalName}-${i}`} style={styles.historyRow}>
                    <Text style={styles.historyRowText}>
                      {item.originalName} {'->'} {item.newName} ({item.ratio})
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>

          {/* 8. Barra Inferior Simples (Para digitação opcional) */}
          <View style={styles.footerInputBar}>
            <TextInput
              style={styles.textInput}
              placeholder="Ou digite o ingrediente para trocar..."
              placeholderTextColor="#787878"
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={() => executeSubstitutionRequest(inputText)}
              returnKeyType="send"
            />
            <TouchableOpacity
              style={[
                styles.sendBtn,
                (!inputText.trim() || isLoading) && styles.sendBtnDisabled,
              ]}
              onPress={() => executeSubstitutionRequest(inputText)}
              disabled={!inputText.trim() || isLoading}
              accessibilityLabel="Substituir ingrediente digitado"
            >
              <ArrowRightIcon size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 9, 0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFF9F2',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    maxHeight: '84%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FED74C',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 2.5,
    borderBottomColor: '#0C0A09',
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0C0A09',
  },
  headerRecipeName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3F3B36',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceStatusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: '#0C0A09',
  },
  voiceStatusActive: {
    backgroundColor: '#ECFDF5',
  },
  voiceStatusMuted: {
    backgroundColor: '#F3F4F6',
  },
  voiceTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1.8,
    borderColor: '#0C0A09',
  },
  voiceTogglePillOn: {
    backgroundColor: '#1E7E34',
  },
  voiceTogglePillOff: {
    backgroundColor: '#FFFFFF',
  },
  voiceToggleText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  voiceLiveTranscript: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E7E34',
  },
  voiceStatusHint: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2D2A26',
    lineHeight: 16,
  },
  bodyScroll: {
    flexGrow: 0,
  },
  bodyContent: {
    padding: 14,
    gap: 14,
    paddingBottom: 20,
  },
  sectionBlock: {
    gap: 6,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#4A4A4A',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  horizontalRow: {
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
  },
  filterPillActive: {
    backgroundColor: '#0C0A09',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0C0A09',
  },
  filterPillTextActive: {
    color: '#FED74C',
  },
  ingredientsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ingChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
  },
  ingChipSelected: {
    backgroundColor: '#FED74C',
  },
  ingChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0C0A09',
  },
  ingChipTextSelected: {
    fontWeight: '900',
  },
  loadingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0C0A09',
  },
  loadingCardText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#2D2A26',
  },
  resultContainer: {
    gap: 10,
  },
  autoAppliedBanner: {
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#1E7E34',
    padding: 12,
    gap: 6,
  },
  autoAppliedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  autoAppliedTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  notFoundBanner: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D97706',
    padding: 12,
    gap: 6,
  },
  notFoundHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  notFoundTitle: {
    flex: 1,
    fontSize: 11,
    fontWeight: '900',
    color: '#92400E',
    letterSpacing: 0.3,
  },
  notFoundAdvice: {
    fontSize: 12,
    fontWeight: '600',
    color: '#78350F',
    lineHeight: 17,
  },
  notFoundHint: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
  },
  replayAudioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
  },
  replayAudioText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  checkBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#1E7E34',
    alignItems: 'center',
    justifyContent: 'center',
  },
  autoAppliedTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: '#1E7E34',
    letterSpacing: 0.3,
  },
  swapSummaryLine: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0C0A09',
    lineHeight: 20,
  },
  swapOriginalText: {
    textDecorationLine: 'line-through',
    color: '#6B7280',
  },
  swapNewText: {
    fontWeight: '900',
    color: '#1E7E34',
  },
  nanoAdviceText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    lineHeight: 17,
  },
  undoBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
  },
  undoBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  alternativesHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: '#4A4A4A',
    marginTop: 2,
  },
  optionRowCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#0C0A09',
    padding: 11,
    gap: 4,
  },
  optionRowCardActive: {
    backgroundColor: '#FEF9C3',
    borderWidth: 2.5,
  },
  optionTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionIndexBadge: {
    backgroundColor: '#0C0A09',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  optionIndexText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  optionTitleText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '900',
    color: '#0C0A09',
  },
  activeTag: {
    backgroundColor: '#1E7E34',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  activeTagText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  optionMetaText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.secondary,
  },
  optionDetailText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#4B5563',
    lineHeight: 16,
  },
  historyBox: {
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    padding: 10,
    gap: 4,
  },
  historyTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  historyRow: {
    paddingVertical: 2,
  },
  historyRowText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E7E34',
  },
  footerInputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 2,
    borderTopColor: '#0C0A09',
  },
  textInput: {
    flex: 1,
    height: 40,
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '600',
    color: '#0C0A09',
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.secondary,
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
});

export default ChefNanoSubstitutionModal;
