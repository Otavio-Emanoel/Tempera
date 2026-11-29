import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { theme } from '../../constants/theme';
import {
  LockIcon,
  ArrowRightIcon,
  ChefHatIcon,
  CheckIcon,
} from './VectorIcons';
import { useAuth } from '../../contexts/AuthContext';
import { useAccessibility } from '../../contexts/AccessibilityContext';

export interface GuestFeatureBenefit {
  title: string;
  description: string;
}

export interface GuestLockViewProps {
  icon: React.ReactNode;
  badgeText?: string;
  title: string;
  subtitle: string;
  description: string;
  benefits?: GuestFeatureBenefit[];
  primaryButtonText?: string;
  secondaryButtonText?: string;
  onPrimaryPress?: () => void;
  onSecondaryPress?: () => void;
  headerRight?: React.ReactNode;
}

export const GuestLockView: React.FC<GuestLockViewProps> = ({
  icon,
  badgeText = 'RECURSO EXCLUSIVO',
  title,
  subtitle,
  description,
  benefits = [],
  primaryButtonText = 'Criar Conta Gratuita',
  secondaryButtonText = 'Já tenho conta / Fazer Login',
  onPrimaryPress,
  onSecondaryPress,
  headerRight,
}) => {
  const { navigateToAuth } = useAuth();
  const { colors: a11yColors, highContrastMode, scaleFont } = useAccessibility();

  const handlePrimary = () => {
    if (onPrimaryPress) {
      onPrimaryPress();
    } else {
      navigateToAuth('Register');
    }
  };

  const handleSecondary = () => {
    if (onSecondaryPress) {
      onSecondaryPress();
    } else {
      navigateToAuth('Login');
    }
  };

  return (
    <ScrollView
      testID="guest-lock-view"
      style={[styles.container, { backgroundColor: a11yColors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {headerRight && <View style={styles.headerRightContainer}>{headerRight}</View>}

      {/* Hero Icon com Cadeado Integrado */}
      <View style={styles.iconWrapper}>
        <View
          style={[
            styles.iconCircle,
            highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
          ]}
        >
          {icon}
        </View>
        <View style={styles.lockBadge}>
          <LockIcon size={14} color="#FFFFFF" />
        </View>
      </View>

      {/* Pill Badge */}
      <View
        style={[
          styles.badgeContainer,
          highContrastMode && { backgroundColor: '#261C0A', borderColor: '#FBBF24' },
        ]}
      >
        <ChefHatIcon size={12} color={highContrastMode ? '#FDE68A' : '#EA580C'} />
        <Text style={[styles.badgeText, highContrastMode && { color: '#FDE68A' }]}>{badgeText}</Text>
      </View>

      {/* Título & Descrição */}
      <Text style={[styles.title, { color: a11yColors.textPrimary, fontSize: scaleFont(22) }]}>{title}</Text>
      <Text style={[styles.subtitle, highContrastMode && { color: '#FFA94D', fontSize: scaleFont(14) }]}>
        {subtitle}
      </Text>
      <Text style={[styles.description, { color: a11yColors.textSecondary, fontSize: scaleFont(14) }]}>
        {description}
      </Text>

      {/* Lista de Vantagens / Benefícios */}
      {benefits.length > 0 && (
        <View
          style={[
            styles.benefitsContainer,
            { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
          ]}
        >
          {benefits.map((b, idx) => (
            <View key={idx} style={styles.benefitRow}>
              <View
                style={[
                  styles.checkIconBox,
                  highContrastMode && { backgroundColor: '#0B2617', borderColor: '#4ADE80' },
                ]}
              >
                <CheckIcon size={12} color={highContrastMode ? '#BBF7D0' : '#EA580C'} />
              </View>
              <View style={styles.benefitTextContainer}>
                <Text style={[styles.benefitTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(13) }]}>
                  {b.title}
                </Text>
                <Text style={[styles.benefitDesc, { color: a11yColors.textSecondary, fontSize: scaleFont(12) }]}>
                  {b.description}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Botões de Ação */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity
          testID="guest-lock-cta"
          style={[
            styles.primaryButton,
            highContrastMode && { backgroundColor: '#B43403', borderColor: '#FFFFFF' },
          ]}
          onPress={handlePrimary}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryButtonText}>{primaryButtonText}</Text>
          <ArrowRightIcon size={16} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.secondaryButton,
            highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
          ]}
          onPress={handleSecondary}
          activeOpacity={0.7}
        >
          <Text style={[styles.secondaryButtonText, { color: a11yColors.textPrimary }]}>
            {secondaryButtonText}
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.footerNote, { color: a11yColors.textSecondary }]}>
        O cadastro é 100% gratuito e leva menos de 1 minuto.
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FBF9F5',
  },
  contentContainer: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 36,
    paddingBottom: 120, // Espaço seguro para navbar flutuante
  },
  headerRightContainer: {
    alignSelf: 'flex-end',
    marginBottom: 8,
  },
  iconWrapper: {
    position: 'relative',
    marginBottom: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#FFF7ED',
    borderWidth: 2,
    borderColor: '#FED7AA',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
  },
  lockBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EA580C',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    gap: 6,
    marginBottom: 14,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#C2410C',
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    color: '#1C1917',
    textAlign: 'center',
    marginBottom: 6,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#EA580C',
    textAlign: 'center',
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: '#78716C',
    textAlign: 'center',
    marginBottom: 26,
    maxWidth: 320,
  },
  benefitsContainer: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    marginBottom: 26,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkIconBox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  benefitTextContainer: {
    flex: 1,
  },
  benefitTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 2,
  },
  benefitDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#6B7280',
  },
  actionsContainer: {
    width: '100%',
    gap: 10,
    marginBottom: 16,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EA580C',
    paddingVertical: 15,
    borderRadius: 18,
    gap: 8,
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 4,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#D6D3D1',
    paddingVertical: 14,
    borderRadius: 18,
  },
  secondaryButtonText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#44403C',
  },
  footerNote: {
    fontSize: 12,
    color: '#A8A29E',
    textAlign: 'center',
  },
});
