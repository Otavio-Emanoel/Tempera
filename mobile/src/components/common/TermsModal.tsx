import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Modal,
  TouchableWithoutFeedback,
  ScrollView,
  Dimensions,
  Platform,
} from 'react-native';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
import { theme } from '../../constants/theme';
import { LawyerNanoMascot } from './LawyerNanoMascot';

const LAWYER_QUOTES = [
  'Olá, futuro chef! Antes de cozinhar, confira nossos termos transparentes de privacidade (LGPD) e segurança alimentar!',
  'Ordem na cozinha! Pela LGPD, suas restrições alimentares e dados pessoais nunca serão vendidos para terceiros.',
  'Lembrete jurídico do Nano: nossas sugestões de IA são educativas. Em alergias severas, confira sempre os rótulos!',
  'Transparência total: você pode editar preferências ou excluir sua conta e todos os dados quando quiser.',
];

export interface TermsModalProps {
  visible: boolean;
  onClose: () => void;
  onAccept?: (sensitiveHealthConsent?: boolean) => void;
  readOnly?: boolean;
  sensitiveHealthConsent?: boolean;
  onChangeSensitiveHealthConsent?: (value: boolean) => void;
}

export const TermsModal: React.FC<TermsModalProps> = ({
  visible,
  onClose,
  onAccept,
  readOnly = false,
  sensitiveHealthConsent = false,
  onChangeSensitiveHealthConsent,
}) => {
  const [modalVisible, setModalVisible] = useState(visible);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const modalVisibleRef = useRef(modalVisible);
  modalVisibleRef.current = modalVisible;
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [localSensitiveConsent, setLocalSensitiveConsent] = useState(
    sensitiveHealthConsent
  );

  const backdropFade = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0.75)).current;
  const modalTranslateY = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    if (visible) {
      activeAnimRef.current?.stop();
      setLocalSensitiveConsent(sensitiveHealthConsent);
      setModalVisible(true);
      backdropFade.setValue(0);
      modalScale.setValue(0.75);
      modalTranslateY.setValue(40);

      const enterAnim = Animated.parallel([
        Animated.timing(backdropFade, {
          toValue: 1,
          duration: 250,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(modalScale, {
          toValue: 1,
          friction: 6,
          tension: 90,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(modalTranslateY, {
          toValue: 0,
          friction: 6,
          tension: 85,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]);
      activeAnimRef.current = enterAnim;
      enterAnim.start();
    } else if (modalVisibleRef.current) {
      activeAnimRef.current?.stop();
      const exitAnim = Animated.parallel([
        Animated.timing(backdropFade, {
          toValue: 0,
          duration: 200,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(modalScale, {
          toValue: 0.85,
          duration: 200,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(modalTranslateY, {
          toValue: 40,
          duration: 200,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]);
      activeAnimRef.current = exitAnim;
      exitAnim.start(({ finished }) => {
        if (finished && !visibleRef.current) {
          setModalVisible(false);
        }
      });
    }
  }, [visible]);

  const handleToggleSensitiveConsent = () => {
    const next = !localSensitiveConsent;
    setLocalSensitiveConsent(next);
    onChangeSensitiveHealthConsent?.(next);
  };

  if (!modalVisible) return null;

  return (
    <Modal
      transparent
      visible={modalVisible}
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.backdrop, { opacity: backdropFade }]}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <Animated.View
              testID="terms-modal"
              style={[
                styles.modalCard,
                {
                  transform: [
                    { scale: modalScale },
                    { translateY: modalTranslateY },
                  ],
                },
              ]}
            >
              {/* BOTÃO FECHAR (X) */}
              <TouchableOpacity
                style={styles.closeButton}
                onPress={onClose}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Fechar termos de uso"
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>

              {/* CABEÇALHO DO NANO ADVOGADO ANIMADO */}
              <View style={styles.header}>
                <View style={styles.nanoAvatarWrapper}>
                  <LawyerNanoMascot
                    onTap={() => setQuoteIndex((prev) => (prev + 1) % LAWYER_QUOTES.length)}
                    scale={0.86}
                  />
                </View>

                <View style={styles.headerTextWrapper}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>LGPD · VERSÃO 1.0.0</Text>
                  </View>
                  <Text style={styles.title}>Termos de Uso e Privacidade</Text>
                  <Text style={styles.subtitle}>
                    Toque ou puxe o Nano para bater o martelo! Tudo transparente e seguro.
                  </Text>
                </View>
              </View>

              {/* BALÃOZINHO INTERATIVO DO NANO */}
              <View style={styles.speechBubble}>
                <Text style={styles.speechText}>
                  <Text style={styles.speechBold}>Nano Advogado:</Text> "{LAWYER_QUOTES[quoteIndex]}"
                </Text>
              </View>

              {/* CONTEÚDO DOS TERMOS ROLÁVEL */}
              <ScrollView
                style={styles.scrollArea}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator
              >
                <View style={styles.termSection}>
                  <Text style={styles.termTitle}>1. Propósito Inclusivo e Aceitação</Text>
                  <Text style={styles.termParagraph}>
                    O Tempera é uma plataforma criada para transformar a experiência culinária em algo acessível, inclusivo e seguro para todas as pessoas. Ao criar sua conta, você concorda com estes termos e com a convivência respeitosa em nossa comunidade.
                  </Text>
                </View>

                <View style={styles.termSection}>
                  <Text style={styles.termTitle}>2. Uso da Inteligência Artificial (Chef Nano)</Text>
                  <Text style={styles.termParagraph}>
                    As sugestões de receitas e trocas de ingredientes geradas por IA são orientações educativas. Sempre confira o estado dos alimentos, datas de validade e suas prescrições médicas para alérgenos severos.
                  </Text>
                </View>

                <View style={styles.termSection}>
                  <Text style={styles.termTitle}>3. Dados Pessoais e Dados Sensíveis (LGPD Art. 7º e 11)</Text>
                  <Text style={styles.termParagraph}>
                    Dados cadastrais (nome e e-mail) são tratados para execução do serviço. Dados sensíveis de saúde e sensoriais (condições clínicas, dietas, alergias/restrições alimentares e aversões a texturas) são coletados mediante seu consentimento específico (Art. 11 da Lei nº 13.709/2018) exclusivamente para filtrar receitas inseguras e personalizar sugestões do Chef Nano. Nunca comercializamos dados pessoais.
                  </Text>
                </View>

                <View style={styles.termSection}>
                  <Text style={styles.termTitle}>4. Acessibilidade, Voz e Gestos Hands-Free</Text>
                  <Text style={styles.termParagraph}>
                    Os recursos de comando de voz e controle por gestos garantem autonomia a pessoas com deficiência motora ou mãos ocupadas durante o cozimento. O processamento de áudio e gestos ocorre localmente no seu aparelho (client-side), sem enviar gravações de voz ou câmera aos servidores.
                  </Text>
                </View>

                <View style={styles.termSection}>
                  <Text style={styles.termTitle}>5. Conteúdo, Comunidade e Pagamentos (Art. 16)</Text>
                  <Text style={styles.termParagraph}>
                    As receitas publicadas continuam sob sua autoria. Conteúdos ofensivos ou inseguros podem ser moderados. Em caso de assinaturas, registros fiscais de pagamento PIX são retidos pelo prazo legal aplicável de forma anonimizada mesmo após exclusão da conta (Art. 16, I da LGPD).
                  </Text>
                </View>

                <View style={styles.termSection}>
                  <Text style={styles.termTitle}>6. Seus Direitos do Titular (LGPD Art. 18)</Text>
                  <Text style={styles.termParagraph}>
                    Pela Central de Privacidade no seu Perfil, você pode a qualquer momento: (a) confirmar e acessar seus dados; (b) exportar todos os seus dados em JSON estruturado (Portabilidade — Art. 18, V); (c) revogar o consentimento de dados sensíveis de saúde ou IA (Art. 18, IX), apagando automaticamente alergias/doenças/texturas do servidor; e (d) excluir definitivamente sua conta e coleções (Eliminação — Art. 18, VI).
                  </Text>
                </View>
              </ScrollView>

              {/* CONSENTIMENTO ESPECÍFICO LGPD ART. 11 (OPCIONAL) */}
              {!readOnly && (
                <TouchableOpacity
                  testID="terms-health-checkbox"
                  style={styles.consentContainer}
                  activeOpacity={0.8}
                  onPress={handleToggleSensitiveConsent}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: localSensitiveConsent }}
                  accessibilityLabel="Permitir uso de restrições alimentares e texturas para personalização (LGPD Art. 11)"
                >
                  <View
                    style={[
                      styles.checkboxBox,
                      localSensitiveConsent && styles.checkboxBoxChecked,
                    ]}
                  >
                    {localSensitiveConsent && (
                      <Text style={styles.checkboxCheckmark}>✓</Text>
                    )}
                  </View>
                  <Text style={styles.consentLabel}>
                    Autorizo o uso de restrições alimentares, condições e texturas para filtragem segura de receitas (LGPD Art. 11 — opcional)
                  </Text>
                </TouchableOpacity>
              )}

              {/* BOTÕES DE AÇÃO */}
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  testID="terms-close-button"
                  style={styles.cancelButton}
                  onPress={onClose}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cancelButtonText}>Fechar</Text>
                </TouchableOpacity>

                {!readOnly && onAccept && (
                  <TouchableOpacity
                    testID="terms-accept-button"
                    style={styles.acceptButton}
                    onPress={() => {
                      onChangeSensitiveHealthConsent?.(localSensitiveConsent);
                      onAccept(localSensitiveConsent);
                      onClose();
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.acceptButtonText}>Li e Concordo ✓</Text>
                  </TouchableOpacity>
                )}
              </View>
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 9, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: SCREEN_HEIGHT * 0.85,
    backgroundColor: theme.colors.whiteChef,
    borderRadius: theme.borderRadius.lg,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    padding: theme.spacing.lg,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
  },
  closeButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.background,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  closeButtonText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    paddingRight: 28,
    zIndex: 20,
  },
  nanoAvatarWrapper: {
    width: 108,
    height: 102,
    borderRadius: theme.borderRadius.md,
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 2,
    paddingBottom: 6,
    paddingRight: 16,
    marginRight: theme.spacing.sm,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    elevation: 2,
    overflow: 'visible',
    zIndex: 30,
  },
  headerTextWrapper: {
    flex: 1,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    marginBottom: 2,
  },
  badgeText: {
    color: theme.colors.primary,
    fontSize: 9,
    fontWeight: theme.typography.weights.black,
    letterSpacing: 0.5,
  },
  title: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    lineHeight: 22,
  },
  subtitle: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.textSecondary,
    fontWeight: theme.typography.weights.medium,
  },
  speechBubble: {
    backgroundColor: theme.colors.background,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  speechText: {
    fontSize: 11,
    color: theme.colors.blackContour,
    lineHeight: 16,
  },
  speechBold: {
    fontWeight: theme.typography.weights.black,
    color: '#1E3A8A',
  },
  scrollArea: {
    maxHeight: 220,
    flexShrink: 1,
    backgroundColor: '#FAF9F6',
    borderWidth: 1.5,
    borderColor: '#E5E5E5',
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  scrollContent: {
    paddingVertical: theme.spacing.sm,
  },
  consentContainer: {
    backgroundColor: theme.colors.background,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    backgroundColor: theme.colors.whiteChef,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxChecked: {
    backgroundColor: theme.colors.primary,
  },
  checkboxCheckmark: {
    fontSize: 13,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    lineHeight: 16,
  },
  consentLabel: {
    fontSize: 11,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
    flex: 1,
    flexShrink: 1,
    lineHeight: 15,
  },
  termSection: {
    marginBottom: theme.spacing.sm,
  },
  termTitle: {
    fontSize: theme.typography.sizes.xs + 1,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
    marginBottom: 2,
  },
  termParagraph: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    lineHeight: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    alignItems: 'center',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.md,
    paddingVertical: 12,
    alignItems: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    elevation: 2,
  },
  cancelButtonText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  acceptButton: {
    flex: 2,
    backgroundColor: theme.colors.primary,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.md,
    paddingVertical: 12,
    alignItems: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    elevation: 3,
  },
  acceptButtonText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
});

export default TermsModal;
