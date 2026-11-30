import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  ActivityIndicator,
  Platform,
  Share,
} from 'react-native';
import { theme } from '../../constants/theme';
import { CloseIcon, LockIcon, ShieldAlertIcon, TrashIcon, InfoCircleIcon } from '../common/VectorIcons';
import { AlertModal } from '../common/AlertModal';
import { TermsModal } from '../common/TermsModal';
import api from '../../services/api';
import { sanitizeErrorMessage } from '../../utils/friendlyError';
import type { UserLgpdConsent, UserProfile } from '../../types/api';

interface LgpdPrivacyModalProps {
  visible: boolean;
  onClose: () => void;
  onProfileUpdated: (updated: UserProfile) => void;
  onAccountDeleted: () => void;
}

function formatDateBr(iso?: string | null): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export const LgpdPrivacyModal: React.FC<LgpdPrivacyModalProps> = ({
  visible,
  onClose,
  onProfileUpdated,
  onAccountDeleted,
}) => {
  const [consent, setConsent] = useState<UserLgpdConsent | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingConsent, setUpdatingConsent] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'info' | 'success' | 'angry' | 'confused';
    buttonText: string;
    secondaryButtonText?: string;
    onSecondaryPress?: () => void;
    onConfirm?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    variant: 'info',
    buttonText: 'Entendi',
  });

  const closeAlert = () => setAlertState((prev) => ({ ...prev, visible: false }));

  useEffect(() => {
    if (!visible) return;
    const loadConsent = async () => {
      try {
        setLoading(true);
        const data = await api.auth.getConsent();
        setConsent(data);
      } catch (err: any) {
        setAlertState({
          visible: true,
          title: 'Privacidade',
          message: sanitizeErrorMessage(
            err,
            'Não foi possível consultar seu registro de consentimento.',
            'perfil'
          ),
          variant: 'angry',
          buttonText: 'Entendi',
        });
      } finally {
        setLoading(false);
      }
    };
    loadConsent();
  }, [visible]);

  const applyConsentChange = async (payload: {
    sensitiveHealthDataConsent?: boolean;
    aiPersonalizationConsent?: boolean;
  }) => {
    try {
      setUpdatingConsent(true);
      const result = await api.auth.updateConsent(payload);
      setConsent(result.lgpdConsent);
      if (result.profile) {
        onProfileUpdated(result.profile);
      }
    } catch (err: any) {
      setAlertState({
        visible: true,
        title: 'Privacidade',
        message: sanitizeErrorMessage(err, 'Falha ao atualizar preferências de privacidade.', 'perfil'),
        variant: 'angry',
        buttonText: 'Entendi',
      });
    } finally {
      setUpdatingConsent(false);
    }
  };

  const handleToggleSensitiveHealth = (nextValue: boolean) => {
    if (updatingConsent) return;
    if (!nextValue) {
      setAlertState({
        visible: true,
        title: 'Revogar Consentimento (Art. 18, IX)',
        message:
          'Ao revogar o consentimento para dados sensíveis de saúde, suas restrições alimentares, condições médicas, dietas e aversões a texturas serão apagadas do perfil imediatamente. Deseja continuar?',
        variant: 'confused',
        buttonText: 'Revogar e Limpar',
        secondaryButtonText: 'Cancelar',
        onSecondaryPress: closeAlert,
        onConfirm: () => {
          closeAlert();
          applyConsentChange({ sensitiveHealthDataConsent: false });
        },
      });
      return;
    }
    applyConsentChange({ sensitiveHealthDataConsent: true });
  };

  const handleToggleAiPersonalization = (nextValue: boolean) => {
    if (updatingConsent) return;
    applyConsentChange({ aiPersonalizationConsent: nextValue });
  };

  const handleExportData = async () => {
    try {
      setExporting(true);
      const exported = await api.auth.exportData();
      const jsonContent = JSON.stringify(exported, null, 2);
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([jsonContent], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `tempera-dados-lgpd-${Date.now()}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        setAlertState({
          visible: true,
          title: 'Dados Exportados!',
          message: 'O download do arquivo JSON com seus dados foi iniciado.',
          variant: 'success',
          buttonText: 'Ótimo!',
        });
      } else {
        await Share.share({
          title: 'Meus Dados Tempera (LGPD Art. 18, V)',
          message: jsonContent,
        });
      }
    } catch (err: any) {
      setAlertState({
        visible: true,
        title: 'Exportação de Dados',
        message: sanitizeErrorMessage(err, 'Não foi possível exportar seus dados.', 'perfil'),
        variant: 'angry',
        buttonText: 'Entendi',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleConfirmDeleteAccount = () => {
    setAlertState({
      visible: true,
      title: 'Excluir Conta Permanentemente?',
      message:
        'Conforme o Art. 18, VI da LGPD, sua conta, receitas autorais, favoritos, histórico, planejador e lista de compras serão apagados definitivamente. Registros fiscais de pagamento são anonimizados (Art. 16, I). Esta ação não pode ser desfeita.',
      variant: 'angry',
      buttonText: 'Sim, Excluir Tudo',
      secondaryButtonText: 'Cancelar',
      onSecondaryPress: closeAlert,
      onConfirm: async () => {
        closeAlert();
        try {
          setDeleting(true);
          await api.auth.deleteAccount();
          onClose();
          onAccountDeleted();
        } catch (err: any) {
          setAlertState({
            visible: true,
            title: 'Erro ao Excluir',
            message: sanitizeErrorMessage(err, 'Não foi possível excluir sua conta.', 'perfil'),
            variant: 'angry',
            buttonText: 'Entendi',
          });
        } finally {
          setDeleting(false);
        }
      },
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (showTermsModal) {
          setShowTermsModal(false);
          return;
        }
        onClose();
      }}
    >
      <View testID="lgpd-modal" style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.headerBadge}>
                <LockIcon size={18} color="#0C0A09" />
              </View>
              <View>
                <Text style={styles.title}>Privacidade e Dados (LGPD)</Text>
                <Text style={styles.subtitle}>Lei nº 13.709/2018 · Seus Direitos (Art. 18)</Text>
              </View>
            </View>
            <TouchableOpacity testID="lgpd-close-btn" style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <CloseIcon size={18} color="#0C0A09" />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Consultando registro de consentimento...</Text>
            </View>
          ) : (
            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
              {/* Resumo do registro LGPD */}
              <View style={styles.statusBox}>
                <Text style={styles.statusTitle}>Registro de Consentimento</Text>
                <Text style={styles.statusLine}>Versão dos Termos: {consent?.termsVersion || '1.0.0'}</Text>
                <Text style={styles.statusLine}>Aceite inicial: {formatDateBr(consent?.acceptedAt)}</Text>
                <Text style={styles.statusLine}>Última atualização: {formatDateBr(consent?.updatedAt)}</Text>
                {consent?.revokedAt && (
                  <Text style={[styles.statusLine, { color: '#B91C1C', fontWeight: '800' }]}>
                    Revogação parcial registrada em: {formatDateBr(consent.revokedAt)}
                  </Text>
                )}
              </View>

              {/* Toggles de Consentimento */}
              <View style={styles.toggleCard}>
                <View style={styles.toggleRow}>
                  <View style={styles.toggleInfo}>
                    <Text style={styles.toggleTitle}>Dados Sensíveis de Saúde e Texturas (Art. 11)</Text>
                    <Text style={styles.toggleDesc}>
                      Permite filtrar receitas por alergias, condições médicas, dietas e aversões.
                    </Text>
                  </View>
                  <Switch
                    testID="lgpd-health-switch"
                    value={Boolean(consent?.sensitiveHealthDataConsent)}
                    onValueChange={handleToggleSensitiveHealth}
                    disabled={updatingConsent || deleting}
                    trackColor={{ false: '#E5E7EB', true: '#FCD34D' }}
                    thumbColor={consent?.sensitiveHealthDataConsent ? '#FF6B00' : '#9CA3AF'}
                  />
                </View>

                <View style={styles.divider} />

                <View style={styles.toggleRow}>
                  <View style={styles.toggleInfo}>
                    <Text style={styles.toggleTitle}>Personalização com IA (Chef Nano)</Text>
                    <Text style={styles.toggleDesc}>
                      Autoriza o uso das suas preferências nas gerações da Geladeira Inteligente e planejador.
                    </Text>
                  </View>
                  <Switch
                    value={Boolean(consent?.aiPersonalizationConsent)}
                    onValueChange={handleToggleAiPersonalization}
                    disabled={updatingConsent || deleting}
                    trackColor={{ false: '#E5E7EB', true: '#FCD34D' }}
                    thumbColor={consent?.aiPersonalizationConsent ? '#FF6B00' : '#9CA3AF'}
                  />
                </View>
              </View>

              {/* Ações de Direitos do Titular */}
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => setShowTermsModal(true)}
                activeOpacity={0.8}
              >
                <InfoCircleIcon size={18} color="#0C0A09" />
                <View style={styles.actionTextWrap}>
                  <Text style={styles.actionTitle}>Consultar Termos e Política de Privacidade</Text>
                  <Text style={styles.actionSub}>Versão vigente 1.0.0 e bases legais</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                testID="lgpd-export-btn"
                style={[styles.actionBtn, { backgroundColor: '#DBEAFE' }]}
                onPress={handleExportData}
                disabled={exporting || deleting}
                activeOpacity={0.8}
              >
                {exporting ? (
                  <ActivityIndicator size="small" color="#0C0A09" />
                ) : (
                  <ShieldAlertIcon size={18} color="#0C0A09" />
                )}
                <View style={styles.actionTextWrap}>
                  <Text style={styles.actionTitle}>Exportar Meus Dados (JSON · Art. 18, V)</Text>
                  <Text style={styles.actionSub}>
                    Portabilidade completa do perfil, histórico, receitas, favoritos e pagamentos
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                testID="lgpd-delete-btn"
                style={[styles.actionBtn, styles.dangerBtn]}
                onPress={handleConfirmDeleteAccount}
                disabled={deleting}
                activeOpacity={0.8}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color="#B91C1C" />
                ) : (
                  <TrashIcon size={18} color="#B91C1C" />
                )}
                <View style={styles.actionTextWrap}>
                  <Text style={[styles.actionTitle, { color: '#B91C1C' }]}>
                    Excluir Minha Conta e Dados (Art. 18, VI)
                  </Text>
                  <Text style={[styles.actionSub, { color: '#991B1B' }]}>
                    Eliminação definitiva em cascata + anonimização fiscal
                  </Text>
                </View>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </View>

      <TermsModal
        visible={showTermsModal}
        onClose={() => setShowTermsModal(false)}
        readOnly
        useNativeModal={false}
      />

      <AlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        variant={alertState.variant}
        buttonText={alertState.buttonText}
        secondaryButtonText={alertState.secondaryButtonText}
        onSecondaryPress={alertState.onSecondaryPress}
        useNativeModal={false}
        onClose={() => {
          if (alertState.onConfirm) {
            alertState.onConfirm();
          } else {
            closeAlert();
          }
        }}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 9, 0.72)',
    justifyContent: 'flex-end',
  },
  card: {
    maxHeight: '88%',
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    padding: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0C0A09',
  },
  subtitle: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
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
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    gap: 12,
    paddingBottom: 20,
  },
  statusBox: {
    backgroundColor: '#DCFCE7',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 12,
    gap: 3,
  },
  statusTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0C0A09',
    marginBottom: 2,
  },
  statusLine: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1F2937',
  },
  toggleCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggleInfo: {
    flex: 1,
    gap: 2,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  toggleDesc: {
    fontSize: 11,
    color: '#4B5563',
    lineHeight: 15,
  },
  divider: {
    height: 1.5,
    backgroundColor: '#F3F4F6',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 14,
  },
  dangerBtn: {
    backgroundColor: '#FEE2E2',
    borderColor: '#B91C1C',
  },
  actionTextWrap: {
    flex: 1,
    gap: 2,
  },
  actionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  actionSub: {
    fontSize: 11,
    color: '#4B5563',
  },
});
