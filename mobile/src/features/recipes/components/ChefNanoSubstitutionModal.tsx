import React, { useState, useEffect, useRef } from 'react';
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
} from '../../../components/common/VectorIcons';
import { colors } from '../../../constants/theme';
import { api } from '../../../services/api';
import type { Recipe, Ingredient, SubstitutionOption, SubstitutionResponse } from '../../../types/api';

export interface ChatDialogMessage {
  id: string;
  sender: 'nano' | 'user';
  text: string;
  timestamp: string;
  substitutionResult?: SubstitutionResponse;
  appliedOptionName?: string;
}

interface ChefNanoSubstitutionModalProps {
  visible: boolean;
  onClose: () => void;
  recipe: Recipe;
  initialVoiceQuery?: string;
  isVoiceListening: boolean;
  voiceTranscript: string;
  onToggleVoice: () => void;
  onSpeakText?: (text: string) => void;
  onStopSpeaking?: () => void;
  isSpeaking?: boolean;
  onApplySubstitution: (originalIngredientName: string, option: SubstitutionOption) => void;
}

const QUICK_REASONS = [
  { id: 'sem-casa', label: '🏠 Não tenho em casa', value: 'não tenho este ingrediente em casa' },
  { id: 'sem-lactose', label: '🥛 Sem Lactose', value: 'intolerância à lactose / zero lactose' },
  { id: 'vegano', label: '🌱 Vegano', value: 'adaptação 100% vegana / vegetal' },
  { id: 'sem-gluten', label: '🌾 Sem Glúten', value: 'restrição ao glúten / celíaco' },
  { id: 'leve', label: '🥗 Mais Saudável', value: 'opção mais leve e nutritiva' },
];

export const ChefNanoSubstitutionModal: React.FC<ChefNanoSubstitutionModalProps> = ({
  visible,
  onClose,
  recipe,
  initialVoiceQuery,
  isVoiceListening,
  voiceTranscript,
  onToggleVoice,
  onSpeakText,
  onStopSpeaking,
  isSpeaking = false,
  onApplySubstitution,
}) => {
  const [messages, setMessages] = useState<ChatDialogMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [selectedReason, setSelectedReason] = useState<string>(QUICK_REASONS[0].value);
  const [isLoading, setIsLoading] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const scrollViewRef = useRef<any>(null);
  const lastProcessedVoiceRef = useRef<string>('');

  // Inicializa o diálogo com o contexto da receita atual
  useEffect(() => {
    if (visible && recipe) {
      const ingredientPreview = (recipe.ingredients || [])
        .slice(0, 4)
        .map((i) => i.name)
        .join(', ');

      const welcomeText = `Oi! Eu sou o Chef Nano 🤖✨ Estou com a receita "${recipe.title}" aberta aqui (${recipe.ingredients?.length || 0} ingredientes: ${ingredientPreview}...).\n\nQual ingrediente você quer trocar ou adaptar hoje? Você pode falar comigo pelo microfone, tocar em um ingrediente abaixo ou digitar sua dúvida!`;

      setMessages([
        {
          id: 'welcome-msg',
          sender: 'nano',
          text: welcomeText,
          timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);

      // Se o modal foi aberto por comando de voz já contendo um ingrediente específico
      const cleanedInitial = (initialVoiceQuery || '')
        .replace(/^(ei|oi|ola|olá)?\s*(chef)?\s*(nano)?\s*/i, '')
        .replace(/^(trocar|substituir)\s*(ingrediente|ingredientes)?\s*/i, '')
        .trim();

      if (cleanedInitial.length >= 3) {
        handleAskSubstitution(cleanedInitial, selectedReason);
      } else if (ttsEnabled && onSpeakText) {
        onSpeakText(`Oi! Estou com a receita de ${recipe.title} aberta. Qual ingrediente você quer trocar?`);
      }
    } else if (!visible) {
      lastProcessedVoiceRef.current = '';
      onStopSpeaking?.();
    }
  }, [visible, recipe?.id]);

  // Preenche o campo de texto quando o usuário fala com o modal aberto
  useEffect(() => {
    if (!visible || !voiceTranscript) return;
    const clean = voiceTranscript.trim();
    if (!clean) return;

    // Ignora apenas a wake-word isolada caso ela tenha acabado de abrir o modal
    if (/^(ei chef|oi chef|ola chef|chef nano|ei nano)$/i.test(clean)) {
      return;
    }

    setInputText(clean);
  }, [voiceTranscript, visible]);

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 150);
  };

  const handleAskSubstitution = async (targetQuery: string, reasonOverride?: string) => {
    const trimmed = targetQuery.trim();
    if (!trimmed || isLoading) return;

    const reasonToUse = reasonOverride || selectedReason;
    const userMessage: ChatDialogMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: `Quero trocar "${trimmed}" (${reasonToUse})`,
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);
    scrollToBottom();

    try {
      const response = await api.ai.substituteIngredient({
        targetIngredient: trimmed,
        reason: reasonToUse,
        recipeContext: `${recipe.title} (${recipe.description || 'Receita culinária'})`,
        recipeIngredients: (recipe.ingredients || []).map((ing) => ({
          name: ing.name,
          quantity: ing.quantity,
        })),
        allowFallback: true,
      });

      const nanoMessage: ChatDialogMessage = {
        id: `nano-${Date.now()}`,
        sender: 'nano',
        text:
          response.nanoAdvice ||
          `Separei as melhores opções para substituir ${response.targetIngredient} na receita de ${recipe.title}:`,
        timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        substitutionResult: response,
      };

      setMessages((prev) => [...prev, nanoMessage]);
      scrollToBottom();

      if (ttsEnabled && onSpeakText) {
        const firstOption = response.options?.[0];
        const spokenSummary = firstOption
          ? `${response.nanoAdvice} A principal sugestão para substituir ${response.targetIngredient} é usar ${firstOption.name} na proporção ${firstOption.ratio}.`
          : response.nanoAdvice;
        onSpeakText(spokenSummary);
      }
    } catch (error) {
      const errMessage: ChatDialogMessage = {
        id: `nano-err-${Date.now()}`,
        sender: 'nano',
        text: 'Ops! Tive um pequeno soluço na cozinha, mas você pode tentar tocar no ingrediente novamente.',
        timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errMessage]);
      scrollToBottom();
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyOption = (msgId: string, targetIngredient: string, option: SubstitutionOption) => {
    onApplySubstitution(targetIngredient, option);

    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, appliedOptionName: option.name } : m))
    );

    const confirmMsg: ChatDialogMessage = {
      id: `nano-confirm-${Date.now()}`,
      sender: 'nano',
      text: `✅ Pronto! Troquei "${targetIngredient}" por "${option.name}" (${option.ratio}) direto na sua lista de ingredientes da receita "${recipe.title}"! Precisa adaptar mais algum item?`,
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, confirmMsg]);
    scrollToBottom();

    if (ttsEnabled && onSpeakText) {
      onSpeakText(`Pronto! Substituí ${targetIngredient} por ${option.name} na sua receita.`);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.modalContainer}>
          {/* Header Neo-Brutalista do Chef Nano */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.nanoAvatar}>
                <ChefHatIcon size={22} color="#1A1A1A" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.headerTitleRow}>
                  <Text style={styles.headerTitle}>CHEF NANO • IA</Text>
                  <View style={styles.liveBadge}>
                    <SparklesIcon size={11} color="#1A1A1A" />
                    <Text style={styles.liveBadgeText}>ATIVO</Text>
                  </View>
                </View>
                <Text style={styles.headerSubtitle} numberOfLines={1}>
                  Receita: {recipe.title}
                </Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              <TouchableOpacity
                style={[styles.iconBtn, ttsEnabled && styles.iconBtnActive]}
                onPress={() => {
                  const next = !ttsEnabled;
                  setTtsEnabled(next);
                  if (!next) onStopSpeaking?.();
                }}
                accessibilityLabel="Alternar voz do Chef Nano"
              >
                <Text style={{ fontSize: 15 }}>{ttsEnabled ? '🔊' : '🔇'}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.closeBtn}
                onPress={onClose}
                accessibilityLabel="Fechar assistente Chef Nano"
              >
                <CloseIcon size={18} color="#1A1A1A" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Seletor rápido de motivo + Ingredientes da Receita */}
          <View style={styles.contextPanel}>
            <Text style={styles.contextSectionTitle}>1. POR QUE VOCÊ QUER TROCAR?</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsScroll}
            >
              {QUICK_REASONS.map((r) => {
                const active = selectedReason === r.value;
                return (
                  <TouchableOpacity
                    key={r.id}
                    style={[styles.reasonChip, active && styles.reasonChipActive]}
                    onPress={() => setSelectedReason(r.value)}
                  >
                    <Text style={[styles.reasonChipText, active && styles.reasonChipTextActive]}>
                      {r.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={[styles.contextSectionTitle, { marginTop: 8 }]}>
              2. TOQUE EM UM INGREDIENTE DA RECEITA OU FALE COMIGO:
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsScroll}
            >
              {(recipe.ingredients || []).map((ing: Ingredient, idx: number) => (
                <TouchableOpacity
                  key={`${ing.name}-${idx}`}
                  style={styles.ingredientChip}
                  onPress={() => handleAskSubstitution(ing.name)}
                  disabled={isLoading}
                >
                  <SparklesIcon size={12} color={colors.secondary} />
                  <Text style={styles.ingredientChipText}>{ing.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Histórico de Diálogo com o Chef Nano */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.chatArea}
            contentContainerStyle={styles.chatContent}
            showsVerticalScrollIndicator={false}
          >
            {messages.map((msg) => {
              const isNano = msg.sender === 'nano';
              return (
                <View
                  key={msg.id}
                  style={[
                    styles.messageWrapper,
                    isNano ? styles.messageWrapperNano : styles.messageWrapperUser,
                  ]}
                >
                  <View
                    style={[
                      styles.messageBubble,
                      isNano ? styles.bubbleNano : styles.bubbleUser,
                    ]}
                  >
                    <View style={styles.messageHeader}>
                      <Text style={[styles.senderLabel, !isNano && { color: '#FFFFFF' }]}>
                        {isNano ? '🤖 CHEF NANO' : '🗣️ VOCÊ'}
                      </Text>
                      <Text style={[styles.timeLabel, !isNano && { color: '#FFE3D6' }]}>
                        {msg.timestamp}
                      </Text>
                    </View>

                    <Text style={[styles.messageText, !isNano && { color: '#FFFFFF' }]}>
                      {msg.text}
                    </Text>

                    {/* Cards estruturados de opções de substituição */}
                    {msg.substitutionResult &&
                      msg.substitutionResult.options &&
                      msg.substitutionResult.options.length > 0 && (
                        <View style={styles.optionsList}>
                          <View style={styles.targetBadge}>
                            <Text style={styles.targetBadgeText}>
                              SUBSTITUINDO: {msg.substitutionResult.targetIngredient.toUpperCase()}
                            </Text>
                          </View>

                          {msg.substitutionResult.options.map((opt, optIdx) => {
                            const isApplied = msg.appliedOptionName === opt.name;
                            return (
                              <View
                                key={`${opt.name}-${optIdx}`}
                                style={[
                                  styles.optionCard,
                                  isApplied && styles.optionCardApplied,
                                ]}
                              >
                                <View style={styles.optionHeader}>
                                  <Text style={styles.optionName}>{opt.name}</Text>
                                  <View style={styles.ratioBadge}>
                                    <Text style={styles.ratioBadgeText}>{opt.ratio}</Text>
                                  </View>
                                </View>

                                <Text style={styles.optionImpact}>
                                  <Text style={{ fontWeight: '800' }}>Textura: </Text>
                                  {opt.textureImpact}
                                </Text>
                                <Text style={styles.optionTip}>
                                  <Text style={{ fontWeight: '800' }}>Como usar: </Text>
                                  {opt.preparationTip}
                                </Text>

                                <TouchableOpacity
                                  style={[
                                    styles.applyOptionBtn,
                                    isApplied && styles.applyOptionBtnDone,
                                  ]}
                                  onPress={() =>
                                    handleApplyOption(
                                      msg.id,
                                      msg.substitutionResult!.targetIngredient,
                                      opt
                                    )
                                  }
                                >
                                  {isApplied ? (
                                    <>
                                      <CheckIcon size={14} color="#FFFFFF" />
                                      <Text style={styles.applyOptionBtnTextDone}>
                                        APLICADO NA RECEITA!
                                      </Text>
                                    </>
                                  ) : (
                                    <>
                                      <ArrowRightIcon size={14} color="#1A1A1A" />
                                      <Text style={styles.applyOptionBtnText}>
                                        USAR ESTE SUBSTITUTO NA RECEITA
                                      </Text>
                                    </>
                                  )}
                                </TouchableOpacity>
                              </View>
                            );
                          })}
                        </View>
                      )}
                  </View>
                </View>
              );
            })}

            {isLoading && (
              <View style={[styles.messageWrapper, styles.messageWrapperNano]}>
                <View style={[styles.messageBubble, styles.bubbleNano, styles.loadingBubble]}>
                  <ActivityIndicator size="small" color={colors.secondary} />
                  <Text style={styles.loadingText}>
                    O Chef Nano está analisando a química dos ingredientes de "{recipe.title}"...
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Barra de status de voz em tempo real */}
          {isVoiceListening && (
            <View style={styles.voiceBanner}>
              <View style={styles.voicePulseDot} />
              <Text style={styles.voiceBannerText} numberOfLines={1}>
                {voiceTranscript
                  ? `Ouvindo: "${voiceTranscript}" — toque em Enviar!`
                  : isSpeaking
                  ? 'Chef Nano está falando...'
                  : 'Microfone ativo! Diga qual ingrediente quer trocar...'}
              </Text>
            </View>
          )}

          {/* Barra de Entrada (Voz + Texto) */}
          <View style={styles.inputBar}>
            <TouchableOpacity
              style={[
                styles.micButton,
                isVoiceListening && styles.micButtonActive,
              ]}
              onPress={onToggleVoice}
              accessibilityLabel="Ativar ou desativar microfone para falar com o Chef Nano"
            >
              <MicrophoneIcon size={20} color={isVoiceListening ? '#FFFFFF' : '#1A1A1A'} />
            </TouchableOpacity>

            <TextInput
              style={styles.textInput}
              placeholder="Ex: Quero trocar o leite por opção vegana..."
              placeholderTextColor="#8C857B"
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={() => handleAskSubstitution(inputText)}
              returnKeyType="send"
            />

            <TouchableOpacity
              style={[
                styles.sendButton,
                (!inputText.trim() || isLoading) && styles.sendButtonDisabled,
              ]}
              onPress={() => handleAskSubstitution(inputText)}
              disabled={!inputText.trim() || isLoading}
              accessibilityLabel="Enviar pergunta para o Chef Nano"
            >
              <ArrowRightIcon size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(26, 26, 26, 0.72)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFFDF9',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 3,
    borderColor: '#1A1A1A',
    height: '88%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F2C94C',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 3,
    borderBottomColor: '#1A1A1A',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  nanoAvatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#1A1A1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1A1A1A',
    letterSpacing: 0.4,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#6FCF97',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
  },
  liveBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#1A1A1A',
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2D2A26',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1A1A1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnActive: {
    backgroundColor: '#FFE8A3',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1A1A1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contextPanel: {
    backgroundColor: '#F7F3EB',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 2.5,
    borderBottomColor: '#1A1A1A',
  },
  contextSectionTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: '#4F4B45',
    marginBottom: 6,
    letterSpacing: 0.4,
  },
  chipsScroll: {
    gap: 8,
    paddingRight: 12,
  },
  reasonChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1A1A1A',
  },
  reasonChipActive: {
    backgroundColor: '#1A1A1A',
  },
  reasonChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  reasonChipTextActive: {
    color: '#F2C94C',
  },
  ingredientChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#FFF5EE',
    borderWidth: 2,
    borderColor: '#1A1A1A',
    shadowColor: '#1A1A1A',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  ingredientChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  chatArea: {
    flex: 1,
    backgroundColor: '#FFFDF9',
  },
  chatContent: {
    padding: 14,
    gap: 12,
    paddingBottom: 24,
  },
  messageWrapper: {
    width: '100%',
  },
  messageWrapperNano: {
    alignItems: 'flex-start',
  },
  messageWrapperUser: {
    alignItems: 'flex-end',
  },
  messageBubble: {
    maxWidth: '94%',
    padding: 13,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#1A1A1A',
    shadowColor: '#1A1A1A',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  bubbleNano: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 4,
  },
  bubbleUser: {
    backgroundColor: colors.secondary,
    borderTopRightRadius: 4,
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    gap: 12,
  },
  senderLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: '#1A1A1A',
    letterSpacing: 0.4,
  },
  timeLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6E6A64',
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  optionsList: {
    marginTop: 12,
    gap: 10,
  },
  targetBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#F2C94C',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
  },
  targetBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#1A1A1A',
  },
  optionCard: {
    backgroundColor: '#F9F6F0',
    borderRadius: 12,
    padding: 11,
    borderWidth: 2,
    borderColor: '#1A1A1A',
    gap: 5,
  },
  optionCardApplied: {
    backgroundColor: '#E9F9EE',
    borderColor: '#1E7E34',
  },
  optionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  optionName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '900',
    color: '#1A1A1A',
  },
  ratioBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#1A1A1A',
  },
  ratioBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.secondary,
  },
  optionImpact: {
    fontSize: 12,
    color: '#2D2A26',
    lineHeight: 17,
  },
  optionTip: {
    fontSize: 12,
    color: '#4F4B45',
    lineHeight: 17,
  },
  applyOptionBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F2C94C',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#1A1A1A',
  },
  applyOptionBtnDone: {
    backgroundColor: '#27AE60',
  },
  applyOptionBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#1A1A1A',
  },
  applyOptionBtnTextDone: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  loadingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#4F4B45',
  },
  voiceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#1A1A1A',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  voicePulseDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#27AE60',
  },
  voiceBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
    color: '#F2C94C',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#F7F3EB',
    borderTopWidth: 2.5,
    borderTopColor: '#1A1A1A',
  },
  micButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#1A1A1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  micButtonActive: {
    backgroundColor: '#27AE60',
  },
  textInput: {
    flex: 1,
    height: 44,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 2.5,
    borderColor: '#1A1A1A',
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.secondary,
    borderWidth: 2.5,
    borderColor: '#1A1A1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.45,
  },
});

export default ChefNanoSubstitutionModal;
