import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNetwork } from '../../contexts/NetworkContext';
import { useAccessibility } from '../../contexts/AccessibilityContext';
import { AlertModal } from './AlertModal';
import { ShieldAlertIcon, CloseIcon, RefreshIcon } from './VectorIcons';

/**
 * Barra persistente no topo + alerta proativo com o Nano quando o aparelho fica sem internet
 * ou quando não há conexão com o servidor do Tempera.
 */
export const NetworkStatusOverlay: React.FC = () => {
  const {
    hasConnectionIssue,
    offlineReason,
    isChecking,
    retryConnection,
  } = useNetwork();
  const { highContrastMode, scaleFont } = useAccessibility();
  const insets = useSafeAreaInsets();

  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const promptedForCurrentOutageRef = useRef(false);

  useEffect(() => {
    if (hasConnectionIssue) {
      setBannerDismissed(false);
      if (!promptedForCurrentOutageRef.current) {
        promptedForCurrentOutageRef.current = true;
        setModalVisible(true);
      }
    } else {
      promptedForCurrentOutageRef.current = false;
      setBannerDismissed(false);
      setModalVisible(false);
    }
  }, [hasConnectionIssue]);

  const isNoInternet = offlineReason === 'no-internet';

  const handleRetryFromModal = () => {
    setModalVisible(false);
    void retryConnection();
  };

  return (
    <>
      {hasConnectionIssue && !bannerDismissed && (
        <View
          testID="network-offline-banner"
          style={[
            styles.bannerContainer,
            { paddingTop: Math.max(insets.top, 8) + 4 },
            highContrastMode && styles.bannerContainerHc,
          ]}
        >
          <View style={styles.bannerLeft}>
            <View
              style={[
                styles.iconCircle,
                highContrastMode && { backgroundColor: '#FED74C', borderColor: '#09090B' },
              ]}
            >
              <ShieldAlertIcon size={16} color={highContrastMode ? '#09090B' : '#DC2626'} />
            </View>
            <View style={styles.textWrap}>
              <Text
                style={[
                  styles.bannerTitle,
                  { fontSize: scaleFont(12.5) },
                  highContrastMode && { color: '#FFFFFF' },
                ]}
              >
                {isNoInternet ? 'Você está sem internet' : 'Sem conexão com o servidor'}
              </Text>
              <Text
                style={[
                  styles.bannerSubtitle,
                  { fontSize: scaleFont(11) },
                  highContrastMode && { color: '#D4D4D8' },
                ]}
              >
                {isNoInternet
                  ? 'Verifique seu Wi-Fi ou dados móveis e toque em Tentar.'
                  : 'Não foi possível conectar ao Tempera agora. Verifique sua internet.'}
              </Text>
            </View>
          </View>

          <View style={styles.bannerActions}>
            <TouchableOpacity
              testID="network-retry-btn"
              onPress={() => void retryConnection()}
              disabled={isChecking}
              activeOpacity={0.8}
              style={[
                styles.retryBtn,
                highContrastMode && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Tentar reconectar à internet"
            >
              {isChecking ? (
                <ActivityIndicator size="small" color="#0C0A09" />
              ) : (
                <>
                  <RefreshIcon size={13} color="#0C0A09" />
                  <Text style={[styles.retryBtnText, { fontSize: scaleFont(11) }]}>
                    Tentar
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setBannerDismissed(true)}
              activeOpacity={0.7}
              style={styles.dismissBtn}
              accessibilityRole="button"
              accessibilityLabel="Ocultar aviso de conexão"
            >
              <CloseIcon size={14} color={highContrastMode ? '#FFFFFF' : '#0C0A09'} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      <AlertModal
        visible={modalVisible}
        title={isNoInternet ? 'Você está sem internet' : 'Servidor indisponível'}
        message={
          isNoInternet
            ? 'Não detectamos conexão com Wi-Fi ou dados móveis. Algumas receitas, login e recursos com IA precisam de internet para funcionar.'
            : 'Não foi possível alcançar o servidor do Tempera. Verifique sua conexão com a internet e tente novamente.'
        }
        variant="confused"
        buttonText="Tentar Novamente"
        secondaryButtonText="Fechar"
        onSecondaryPress={() => setModalVisible(false)}
        onDismiss={() => setModalVisible(false)}
        onClose={handleRetryFromModal}
      />
    </>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    backgroundColor: '#FED74C',
    borderBottomWidth: 2.5,
    borderBottomColor: '#0C0A09',
    paddingHorizontal: 14,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    zIndex: 999,
  },
  bannerContainerHc: {
    backgroundColor: '#2A1215',
    borderBottomColor: '#F87171',
  },
  bannerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
  },
  bannerTitle: {
    fontWeight: '900',
    color: '#0C0A09',
  },
  bannerSubtitle: {
    fontWeight: '600',
    color: '#44403C',
    marginTop: 1,
  },
  bannerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minWidth: 66,
    justifyContent: 'center',
  },
  retryBtnText: {
    fontWeight: '900',
    color: '#0C0A09',
  },
  dismissBtn: {
    padding: 6,
    borderRadius: 8,
  },
});

export default NetworkStatusOverlay;
