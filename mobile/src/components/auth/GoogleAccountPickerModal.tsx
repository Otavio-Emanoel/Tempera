import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { theme } from '../../constants/theme';
import { sanitizeErrorMessage } from '../../utils/friendlyError';

const DEVICE_GOOGLE_ACCOUNTS_KEY = '@tempera_google_device_accounts';

export interface EmulatorGoogleAccount {
  email: string;
  displayName: string;
  photoURL?: string | null;
}

interface GoogleAccountPickerModalProps {
  visible: boolean;
  mode: 'login' | 'register';
  onClose: () => void;
  onSelectAccount: (account: EmulatorGoogleAccount) => void | Promise<void>;
}

export const GoogleAccountPickerModal: React.FC<GoogleAccountPickerModalProps> = ({
  visible,
  mode,
  onClose,
  onSelectAccount,
}) => {
  const [accounts, setAccounts] = useState<EmulatorGoogleAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(true);
  const [customName, setCustomName] = useState('');
  const [customEmail, setCustomEmail] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setErrorText(null);
    setLoading(true);
    AsyncStorage.getItem(DEVICE_GOOGLE_ACCOUNTS_KEY)
      .then((raw) => {
        if (!raw) {
          setAccounts([]);
          setShowCustomForm(true);
          return;
        }
        const parsed = JSON.parse(raw) as EmulatorGoogleAccount[];
        const valid = Array.isArray(parsed) ? parsed.filter((a) => Boolean(a?.email)) : [];
        setAccounts(valid);
        setShowCustomForm(valid.length === 0);
      })
      .catch(() => {
        setAccounts([]);
        setShowCustomForm(true);
      })
      .finally(() => setLoading(false));
  }, [visible]);

  const persistAccountOnDevice = async (account: EmulatorGoogleAccount) => {
    const normalizedEmail = account.email.trim().toLowerCase();
    const updated = [
      { ...account, email: normalizedEmail },
      ...accounts.filter((a) => a.email.toLowerCase() !== normalizedEmail),
    ].slice(0, 5);
    setAccounts(updated);
    await AsyncStorage.setItem(DEVICE_GOOGLE_ACCOUNTS_KEY, JSON.stringify(updated)).catch(() => {});
  };

  const handleRemoveDeviceAccount = async (emailToRemove: string) => {
    const filtered = accounts.filter((a) => a.email.toLowerCase() !== emailToRemove.toLowerCase());
    setAccounts(filtered);
    if (filtered.length === 0) setShowCustomForm(true);
    await AsyncStorage.setItem(DEVICE_GOOGLE_ACCOUNTS_KEY, JSON.stringify(filtered)).catch(() => {});
  };

  const handleConfirmAccount = async (account: EmulatorGoogleAccount) => {
    setSubmitting(true);
    setErrorText(null);
    try {
      await onSelectAccount(account);
      await persistAccountOnDevice(account);
      onClose();
    } catch (err: any) {
      setErrorText(
        sanitizeErrorMessage(
          err,
          'Não foi possível entrar com esta conta. Tente novamente.',
          'autenticacao'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCustom = async () => {
    const email = customEmail.trim().toLowerCase();
    const displayName = customName.trim() || (email ? email.split('@')[0] : 'Chef Tempera');

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorText('Informe um e-mail Google válido.');
      return;
    }

    await handleConfirmAccount({ email, displayName });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.googleLogoBadge}>
              <Image
                source={require('../../../assets/google-logo.png')}
                style={styles.googleLogoImage}
                resizeMode="contain"
              />
            </View>
            <View style={styles.headerTextWrap}>
              <Text style={styles.title}>
                {mode === 'register' ? 'Cadastrar com o Google' : 'Fazer login com o Google'}
              </Text>
              <Text style={styles.subtitle}>
                {accounts.length > 0 && !showCustomForm
                  ? 'Escolha uma conta para continuar no Tempera'
                  : 'Use sua conta Google para continuar no Tempera'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Fechar">
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {errorText && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorText}</Text>
            </View>
          )}

          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="small" color={theme.colors.blackContour} />
              <Text style={styles.loadingText}>Verificando contas no aparelho...</Text>
            </View>
          ) : (
            <ScrollView style={styles.listScroll} showsVerticalScrollIndicator={false}>
              {accounts.length > 0 && (
                <>
                  {accounts.map((acc) => (
                    <View key={acc.email} style={styles.accountRow}>
                      <TouchableOpacity
                        style={styles.accountSelectArea}
                        disabled={submitting}
                        onPress={() => handleConfirmAccount(acc)}
                        activeOpacity={0.85}
                      >
                        <View style={styles.avatarCircle}>
                          <Text style={styles.avatarInitial}>
                            {(acc.displayName || acc.email || 'G')[0].toUpperCase()}
                          </Text>
                        </View>
                        <View style={styles.accountInfo}>
                          <Text style={styles.accountName} numberOfLines={1}>
                            {acc.displayName}
                          </Text>
                          <Text style={styles.accountEmail} numberOfLines={1}>
                            {acc.email}
                          </Text>
                        </View>
                        <Text style={styles.continueTag}>Continuar →</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleRemoveDeviceAccount(acc.email)}
                        disabled={submitting}
                        style={styles.removeBtn}
                        accessibilityLabel={`Remover ${acc.email}`}
                      >
                        <Text style={styles.removeBtnText}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  ))}

                  {!showCustomForm && (
                    <TouchableOpacity
                      style={styles.otherAccountBtn}
                      onPress={() => setShowCustomForm(true)}
                      disabled={submitting}
                    >
                      <Text style={styles.otherAccountText}>+ Usar outra conta</Text>
                    </TouchableOpacity>
                  )}
                </>
              )}

              {showCustomForm && (
                <View style={styles.customForm}>
                  <Text style={styles.customTitle}>Usar sua Conta do Google</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Seu e-mail (ex: seunome@gmail.com)"
                    placeholderTextColor={theme.colors.textMuted}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    value={customEmail}
                    onChangeText={setCustomEmail}
                    editable={!submitting}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Seu nome (opcional)"
                    placeholderTextColor={theme.colors.textMuted}
                    value={customName}
                    onChangeText={setCustomName}
                    editable={!submitting}
                  />
                  <TouchableOpacity
                    style={[styles.confirmBtn, submitting && styles.confirmBtnDisabled]}
                    onPress={handleConfirmCustom}
                    disabled={submitting}
                  >
                    <Text style={styles.confirmBtnText}>
                      {submitting ? 'Conectando...' : 'Continuar'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 9, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '85%',
    backgroundColor: theme.colors.whiteChef,
    borderRadius: theme.borderRadius.lg,
    borderWidth: theme.borders.contour,
    borderColor: theme.colors.blackContour,
    padding: theme.spacing.lg,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  googleLogoBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleLogoImage: {
    width: 20,
    height: 20,
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  subtitle: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 13,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#DC2626',
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  errorText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
    color: '#991B1B',
  },
  loadingWrap: {
    paddingVertical: theme.spacing.xl,
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  loadingText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.textMuted,
    fontWeight: theme.typography.weights.semibold,
  },
  listScroll: {
    maxHeight: 360,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    overflow: 'hidden',
  },
  accountSelectArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm + 2,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 15,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  accountEmail: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.textMuted,
  },
  continueTag: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.black,
    color: '#1E3A8A',
  },
  removeBtn: {
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: theme.spacing.md,
    borderLeftWidth: 1.5,
    borderLeftColor: theme.colors.blackContour,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeBtnText: {
    fontSize: 12,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.textMuted,
  },
  otherAccountBtn: {
    paddingVertical: theme.spacing.sm + 2,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  otherAccountText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },
  customForm: {
    marginTop: theme.spacing.xs,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    gap: theme.spacing.sm,
  },
  customTitle: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  input: {
    backgroundColor: theme.colors.whiteChef,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: theme.spacing.sm,
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.blackContour,
  },
  confirmBtn: {
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    borderRadius: theme.borderRadius.sm,
    paddingVertical: theme.spacing.sm + 2,
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },
  confirmBtnDisabled: {
    opacity: 0.6,
  },
  confirmBtnText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
});
