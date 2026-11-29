import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Image,
  Platform,
  Share,
  TextInput,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../../constants/theme';
import { AlertModal } from '../../../components/common/AlertModal';
import { GuestLockView } from '../../../components/common/GuestLockView';
import { useAuth } from '../../../contexts/AuthContext';
import {
  CrownIcon,
  CloseIcon,
  CheckIcon,
  QrCodeIcon,
  PlayIcon,
} from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import { sanitizeErrorMessage } from '../../../utils/friendlyError';
import type { SubscriptionPlan, SubscriptionStatus, PixChargeResponse } from '../../../types/api';

interface SubscriptionScreenProps {
  navigation: any;
}

export const SubscriptionScreen: React.FC<SubscriptionScreenProps> = ({ navigation }) => {
  const { isGuest, isAuthenticated } = useAuth();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [status, setStatus] = useState<SubscriptionStatus | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('tempera-chef-annual');
  const [cpfCnpj, setCpfCnpj] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // PIX Modal State
  const [pixModalVisible, setPixModalVisible] = useState(false);
  const [pixCharge, setPixCharge] = useState<PixChargeResponse | null>(null);
  const [qrLoadFailed, setQrLoadFailed] = useState(false);
  const [isGeneratingPix, setIsGeneratingPix] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [statusHint, setStatusHint] = useState<string | null>(null);
  const [pixChargeEnded, setPixChargeEnded] = useState(false);
  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'info' | 'success' | 'angry' | 'confused';
  }>({
    visible: false,
    title: '',
    message: '',
    variant: 'info',
  });

  const showSubAlert = useCallback(
    (title: string, message: string, variant: 'info' | 'success' | 'angry' | 'confused' = 'info') => {
      setAlertState({ visible: true, title, message, variant });
    },
    []
  );

  const formatCpfCnpj = (value: string): string => {
    const digits = value.replace(/\D/g, '').slice(0, 14);
    if (digits.length <= 11) {
      return digits
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    }
    return digits
      .replace(/^(\d{2})(\d)/, '$1.$2')
      .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1/$2')
      .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
  };

  const formatPlanPeriod = (period: string): string => {
    const normalized = period.toLowerCase();
    if (normalized === 'monthly') return 'mês';
    if (normalized === 'annual') return 'ano';
    return normalized;
  };

  const needsCpfCnpj = Boolean(status?.paymentProvider === 'asaas' && !status?.hasCpfCnpj);

  useEffect(() => {
    if (isGuest || !isAuthenticated) {
      setLoading(false);
      return;
    }
    const load = async () => {
      try {
        setLoading(true);
        const [plansData, statusData] = await Promise.all([
          api.payments.getPlans(),
          api.payments.getSubscriptionStatus(),
        ]);
        setPlans(plansData.plans);
        setStatus(statusData);
      } catch (err: any) {
        showSubAlert('Erro', sanitizeErrorMessage(err, 'Falha ao carregar planos.', 'pagamento'), 'angry');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isGuest, isAuthenticated, showSubAlert]);

  const refreshAfterApproval = useCallback(async () => {
    setPixModalVisible(false);
    setPixChargeEnded(true);
    showSubAlert('Bem-vindo ao Tempera Chef!', 'Sua assinatura foi ativada com sucesso!', 'success');
    try {
      const updatedStatus = await api.payments.getSubscriptionStatus();
      setStatus(updatedStatus);
    } catch {
      // Silencioso
    }
  }, [showSubAlert]);

  const handleCheckPaymentStatus = useCallback(
    async (manual: boolean) => {
      if (!pixCharge?.paymentId) return;
      if (manual) {
        setIsCheckingStatus(true);
        setStatusHint(null);
      }
      try {
        const res = await api.payments.getPaymentStatus(pixCharge.paymentId);
        if (res.status === 'approved') {
          await refreshAfterApproval();
        } else if (res.status === 'expired' || res.status === 'cancelled') {
          setPixChargeEnded(true);
          setStatusHint(
            res.status === 'expired'
              ? 'Este PIX expirou. Gere uma nova cobrança.'
              : 'Esta cobrança PIX foi cancelada.'
          );
        } else if (manual) {
          setStatusHint('Pagamento ainda pendente. A liberação ocorre em segundos após o pagamento.');
        }
      } catch (err: any) {
        if (manual) {
          setStatusHint(
            sanitizeErrorMessage(
              err,
              'Não foi possível consultar o status agora.',
              'pagamento'
            )
          );
        }
      } finally {
        if (manual) setIsCheckingStatus(false);
      }
    },
    [pixCharge?.paymentId, refreshAfterApproval]
  );

  useEffect(() => {
    if (!pixModalVisible || !pixCharge?.paymentId || pixChargeEnded) return;
    const interval = setInterval(() => {
      handleCheckPaymentStatus(false);
    }, 4000);
    return () => clearInterval(interval);
  }, [pixModalVisible, pixCharge?.paymentId, pixChargeEnded, handleCheckPaymentStatus]);

  const handleGeneratePix = async () => {
    const digits = cpfCnpj.replace(/\D/g, '');
    if (needsCpfCnpj && digits.length !== 11 && digits.length !== 14) {
      showSubAlert(
        'CPF/CNPJ Necessário',
        'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido para emitir o PIX.',
        'confused'
      );
      return;
    }

    try {
      setIsGeneratingPix(true);
      setQrLoadFailed(false);
      setStatusHint(null);
      setPixChargeEnded(false);
      const charge = await api.payments.createPix(selectedPlanId, digits || undefined);
      setPixCharge(charge);
      setPixModalVisible(true);
    } catch (err: any) {
      showSubAlert(
        'Erro PIX',
        sanitizeErrorMessage(err, 'Não foi possível gerar a cobrança PIX.', 'pagamento'),
        'angry'
      );
    } finally {
      setIsGeneratingPix(false);
    }
  };

  const handleSharePixPayload = async (payload: string) => {
    if (!payload) return;
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload);
        setStatusHint('Código PIX Copia e Cola copiado para a área de transferência!');
        return;
      }
      await Share.share({
        title: 'Código PIX Copia e Cola - Tempera Chef',
        message: payload,
      });
    } catch (err: any) {
      showSubAlert(
        'Erro',
        sanitizeErrorMessage(err, 'Não foi possível compartilhar o código PIX.', 'pagamento'),
        'angry'
      );
    }
  };

  const handleRewardedAd = async () => {
    try {
      await api.payments.rewardedAdUnlock();
      showSubAlert(
        'Crédito Extra Desbloqueado!',
        'Você assistiu ao vídeo de demonstração e ganhou +1 crédito de IA gratuito para hoje!',
        'success'
      );
      const updatedStatus = await api.payments.getSubscriptionStatus();
      setStatus(updatedStatus);
    } catch (err: any) {
      showSubAlert(
        'Erro',
        sanitizeErrorMessage(err, 'Não foi possível resgatar o bônus.', 'pagamento'),
        'angry'
      );
    }
  };

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Main', { screen: 'ProfileTab' });
    }
  };

  if (isGuest) {
    return (
      <SafeAreaView testID="subscription-screen" style={styles.container}>
        <View style={styles.topBar}>
          <TouchableOpacity testID="subscription-back-btn" style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
            <CloseIcon size={18} color="#0C0A09" />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Planos & Assinatura</Text>
          <View style={{ width: 38 }} />
        </View>
        <GuestLockView
          icon={<CrownIcon size={38} color="#EA580C" />}
          badgeText="CONTA NECESSÁRIA"
          title="Assinatura Tempera Chef"
          subtitle="Entre na sua conta para assinar via PIX"
          description="Crie sua conta ou faça login para liberar créditos extras de IA e gerenciar seu plano."
          benefits={[
            { title: 'Chef Nano Ilimitado', description: 'Gere receitas e adaptações inclusivas sem limite diário.' },
            { title: 'Pagamento PIX Seguro', description: 'Liberação automática integrada ao seu perfil.' },
          ]}
          primaryButtonText="Criar Conta Gratuita"
          secondaryButtonText="Já tenho conta / Fazer Login"
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView testID="subscription-screen" style={styles.container}>
      <AlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        variant={alertState.variant}
        buttonText="Entendi"
        onClose={() => setAlertState((prev) => ({ ...prev, visible: false }))}
      />
      {/* TopBar */}
      <View style={styles.topBar}>
        <TouchableOpacity testID="subscription-back-btn" style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
          <CloseIcon size={18} color="#0C0A09" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Planos & Assinatura</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Banner Hero */}
        <View style={styles.heroCard}>
          <View style={styles.crownCircle}>
            <CrownIcon size={28} color="#0C0A09" />
          </View>
          <Text style={styles.heroTitle}>Seja um Tempera Chef</Text>
          <Text style={styles.heroSubtitle}>
            Potencialize sua rotina culinária com créditos de IA ilimitados e navegação hands-free sem fronteiras.
          </Text>
        </View>

        {/* Status Atual da Assinatura & Cota Diária de IA */}
        {status && (
          <View style={[styles.statusBanner, status.isActive && styles.statusBannerPremium]}>
            <View style={styles.statusBannerTop}>
              <View style={styles.statusPill}>
                <Text style={styles.statusPillText}>
                  {status.isActive || status.tier !== 'FREE' ? 'TEMPERA CHEF ATIVO' : 'PLANO GRATUITO'}
                </Text>
              </View>
              {status.expiresAt && (
                <Text style={styles.statusExpiryText}>
                  Válido até {new Date(status.expiresAt).toLocaleDateString('pt-BR')}
                </Text>
              )}
            </View>
            <Text style={styles.statusQuotaTitle}>
              {status.isActive || status.aiQuotaLimit >= 9999
                ? 'Cota de IA (Chef Nano): Ilimitada'
                : `Créditos de IA hoje: ${status.aiQuotaRemaining} de ${status.aiQuotaLimit} restantes`}
            </Text>
            {!status.isActive && (status.rewardedAdBonusToday ?? 0) > 0 && (
              <Text style={styles.statusBonusText}>
                Inclui +{status.rewardedAdBonusToday} bônus diário desbloqueado por vídeo.
              </Text>
            )}
          </View>
        )}

        {/* Bônus Anúncio Recompensado (apenas plano gratuito) */}
        {!status?.isActive && (
          <View style={styles.adBonusCard}>
            <View style={styles.adBonusLeft}>
              <View style={styles.adPlayCircle}>
                <PlayIcon size={16} color="#0C0A09" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.adBonusTitle}>Quer testar mais hoje?</Text>
                <Text style={styles.adBonusSub}>Assista a um vídeo rápido de 15s e ganhe +1 crédito de IA grátis.</Text>
              </View>
            </View>
            <TouchableOpacity testID="subscription-ad-bonus-btn" style={styles.adBonusBtn} onPress={handleRewardedAd} activeOpacity={0.8}>
              <Text style={styles.adBonusBtnText}>Assistir (+1)</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Seleção de Planos */}
        <Text style={styles.sectionHeader}>Escolha a melhor opção para você:</Text>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Carregando opções...</Text>
          </View>
        ) : (
          <View style={styles.plansContainer}>
            {plans.map((plan) => {
              const isSelected = selectedPlanId === plan.id;
              const isAnnual = plan.id.includes('annual');

              return (
                <TouchableOpacity
                  key={plan.id}
                  style={[styles.planCard, isSelected && styles.planCardSelected]}
                  onPress={() => setSelectedPlanId(plan.id)}
                  activeOpacity={0.8}
                >
                  {isAnnual && (
                    <View style={styles.discountBadge}>
                      <Text style={styles.discountText}>ECONOMIZE 33%</Text>
                    </View>
                  )}

                  <View style={styles.planHeader}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={styles.planName}>{plan.name}</Text>
                      <Text style={styles.planDesc}>{plan.description}</Text>
                    </View>
                    <View style={styles.planPriceBox}>
                      <Text style={styles.planPrice}>R$ {plan.priceBrl.toFixed(2).replace('.', ',')}</Text>
                      <Text style={styles.planPeriod}>/{formatPlanPeriod(plan.period)}</Text>
                    </View>
                  </View>

                  <View style={styles.featuresList}>
                    {plan.features.map((feat, idx) => (
                      <View key={idx} style={styles.featureRow}>
                        <View style={styles.featureCheck}>
                          <CheckIcon size={12} color="#0C0A09" />
                        </View>
                        <Text style={styles.featureText}>{feat}</Text>
                      </View>
                    ))}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* CPF / CNPJ para Asaas quando ainda não cadastrado */}
        {needsCpfCnpj && (
          <View style={styles.cpfCard}>
            <Text style={styles.cpfLabel}>CPF ou CNPJ (obrigatório para emitir o PIX)</Text>
            <TextInput
              style={styles.cpfInput}
              value={cpfCnpj}
              onChangeText={(txt) => setCpfCnpj(formatCpfCnpj(txt))}
              placeholder="000.000.000-00"
              placeholderTextColor="#9CA3AF"
              keyboardType="numeric"
              maxLength={18}
            />
          </View>
        )}

        {/* Botão de Checkout PIX */}
        <TouchableOpacity
          style={[styles.checkoutBtn, isGeneratingPix && styles.buttonDisabled]}
          onPress={handleGeneratePix}
          disabled={isGeneratingPix}
          activeOpacity={0.8}
        >
          {isGeneratingPix ? (
            <ActivityIndicator size="small" color="#0C0A09" />
          ) : (
            <>
              <Text style={styles.checkoutBtnText}>Pagar Instantaneamente via PIX</Text>
              <Text style={styles.checkoutBtnSub}>Liberação automática imediata</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Modal PIX com QR Code e Copia-e-Cola */}
      <Modal visible={pixModalVisible} transparent animationType="slide" onRequestClose={() => setPixModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.pixModalCard}>
            <View style={styles.pixModalHeader}>
              <Text style={styles.pixModalTitle}>Pagamento via PIX</Text>
              <TouchableOpacity
                style={styles.pixCloseBtn}
                onPress={() => setPixModalVisible(false)}
                activeOpacity={0.7}
              >
                <CloseIcon size={16} color="#0C0A09" />
              </TouchableOpacity>
            </View>

            <View style={styles.pixBody}>
              <Text style={styles.pixAmountText}>
                Total: R$ {pixCharge?.amountBrl.toFixed(2).replace('.', ',')}
              </Text>
              <Text style={styles.pixInstructions}>
                Copie o código abaixo ou escaneie o QR Code em seu aplicativo bancário:
              </Text>

              {(() => {
                const qrBase64 = pixCharge?.pixQrCodeBase64 || pixCharge?.qrCodeBase64 || '';
                const qrUri = qrBase64
                  ? qrBase64.startsWith('data:')
                    ? qrBase64
                    : `data:image/png;base64,${qrBase64}`
                  : null;
                return (
                  <View style={styles.qrCodePlaceholder}>
                    {qrUri && !qrLoadFailed ? (
                      <Image
                        source={{ uri: qrUri }}
                        style={styles.qrCodeImage}
                        resizeMode="contain"
                        onError={() => setQrLoadFailed(true)}
                      />
                    ) : (
                      <>
                        <QrCodeIcon size={40} color="#0C0A09" />
                        <Text style={styles.qrCodeLabel}>QR Code Dinâmico Gerado</Text>
                      </>
                    )}
                  </View>
                );
              })()}

              {(() => {
                const pixCode = pixCharge?.pixCopiaECola || pixCharge?.qrCodePayload || '';
                if (!pixCode) return null;
                return (
                  <>
                    <View style={styles.pixPayloadBox}>
                      <Text style={styles.pixPayloadText} numberOfLines={3} selectable>
                        {pixCode}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={styles.copyPixBtn}
                      onPress={() => handleSharePixPayload(pixCode)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.copyPixBtnText}>Compartilhar / Copiar PIX Copia e Cola</Text>
                    </TouchableOpacity>
                  </>
                );
              })()}

              <TouchableOpacity
                style={[styles.checkStatusBtn, isCheckingStatus && styles.buttonDisabled]}
                onPress={() => handleCheckPaymentStatus(true)}
                disabled={isCheckingStatus}
                activeOpacity={0.8}
              >
                {isCheckingStatus ? (
                  <ActivityIndicator size="small" color="#0C0A09" />
                ) : (
                  <Text style={styles.checkStatusBtnText}>Já paguei • Verificar agora</Text>
                )}
              </TouchableOpacity>

              {pixCharge?.invoiceUrl && (
                <TouchableOpacity
                  style={styles.invoiceBtn}
                  onPress={() => Linking.openURL(pixCharge.invoiceUrl!)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.invoiceBtnText}>Abrir Fatura do PIX</Text>
                </TouchableOpacity>
              )}

              {statusHint && <Text style={styles.statusHintText}>{statusHint}</Text>}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9F2',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 2.5,
    borderBottomColor: '#0C0A09',
    backgroundColor: '#FFF9F2',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0C0A09',
  },
  scrollContent: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  heroCard: {
    backgroundColor: '#FED74C',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  crownCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0C0A09',
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 13,
    color: '#374151',
    textAlign: 'center',
    lineHeight: 18,
  },
  adBonusCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  adBonusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  adPlayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  adBonusTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  adBonusSub: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  adBonusBtn: {
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  adBonusBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0C0A09',
  },
  loadingContainer: {
    paddingVertical: 30,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: '#787878',
    fontWeight: '600',
  },
  plansContainer: {
    gap: 14,
  },
  planCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  planCardSelected: {
    borderColor: '#F57820',
    borderWidth: 3.5,
    backgroundColor: '#FFFDF9',
  },
  discountBadge: {
    position: 'absolute',
    top: -12,
    right: 16,
    backgroundColor: '#F57820',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  discountText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  planName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0C0A09',
  },
  planDesc: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  planPriceBox: {
    alignItems: 'flex-end',
  },
  planPrice: {
    fontSize: 20,
    fontWeight: '900',
    color: '#F57820',
  },
  planPeriod: {
    fontSize: 11,
    color: '#787878',
    fontWeight: '600',
  },
  featuresList: {
    gap: 8,
    borderTopWidth: 1.5,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureCheck: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#DCFCE7',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  checkoutBtn: {
    backgroundColor: '#FED74C',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    marginTop: 8,
  },
  checkoutBtnText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0C0A09',
  },
  checkoutBtnSub: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
    marginTop: 2,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 9, 0.7)',
    justifyContent: 'center',
    padding: 20,
  },
  pixModalCard: {
    backgroundColor: '#FFF9F2',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 20,
    padding: 18,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  pixModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#0C0A09',
    paddingBottom: 10,
    marginBottom: 12,
  },
  pixModalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0C0A09',
  },
  pixCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pixBody: {
    alignItems: 'center',
    gap: 10,
  },
  pixAmountText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#F57820',
  },
  pixInstructions: {
    fontSize: 12,
    color: '#4B5563',
    textAlign: 'center',
  },
  qrCodePlaceholder: {
    width: 130,
    height: 130,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
  },
  qrCodeLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#787878',
    marginTop: 4,
  },
  qrCodeImage: {
    width: 116,
    height: 116,
    borderRadius: 8,
  },
  statusBanner: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 14,
    gap: 6,
  },
  statusBannerPremium: {
    backgroundColor: '#FEF08A',
  },
  statusBannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusPill: {
    backgroundColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FED74C',
  },
  statusExpiryText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#374151',
  },
  statusQuotaTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  statusBonusText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#15803D',
  },
  copyPixBtn: {
    width: '100%',
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  copyPixBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  pixPayloadBox: {
    width: '100%',
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    padding: 8,
  },
  pixPayloadText: {
    fontSize: 10,
    fontFamily: 'monospace',
    color: '#6B7280',
  },
  cpfCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  cpfLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  cpfInput: {
    backgroundColor: '#FFF9F2',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '700',
    color: '#0C0A09',
  },
  checkStatusBtn: {
    width: '100%',
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  checkStatusBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  invoiceBtn: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  invoiceBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#F57820',
  },
  statusHintText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E3A8A',
    textAlign: 'center',
    marginTop: 2,
  },
});
