import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { theme } from '../../../constants/theme';
import { HandGestureIcon, MicrophoneIcon, CameraIcon, SparklesIcon } from '../../../components/common/VectorIcons';
import { GestureCalibrationModal } from '../../../components/gestures/GestureCalibrationModal';

export const GestureDemoInteractive: React.FC = () => {
  const [activeDemo, setActiveDemo] = useState<'none' | 'gesture' | 'voice'>('none');
  const [showCalibrationModal, setShowCalibrationModal] = useState(false);
  const [demoMessage, setDemoMessage] = useState<string>(
    'Pressione um dos botões abaixo para testar a sensibilidade da sua câmera ou microfone!'
  );

  const handSlideX = useRef(new Animated.Value(0)).current;
  const voiceWaveScale = useRef(new Animated.Value(1)).current;
  const btnGestureScale = useRef(new Animated.Value(1)).current;
  const btnVoiceScale = useRef(new Animated.Value(1)).current;

  const handleTestGesture = () => {
    setActiveDemo('gesture');
    setDemoMessage('Gesto Detectado: Aceno para a Direita -> Próximo Passo!');

    handSlideX.setValue(-40);
    Animated.sequence([
      Animated.timing(handSlideX, { toValue: 40, duration: 450, useNativeDriver: true }),
      Animated.spring(handSlideX, { toValue: 0, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();
  };

  const handleTestVoice = () => {
    setActiveDemo('voice');
    setDemoMessage('Voz Reconhecida: Comando "PRÓXIMO" acionado!');

    voiceWaveScale.setValue(1);
    Animated.sequence([
      Animated.timing(voiceWaveScale, { toValue: 1.35, duration: 250, useNativeDriver: true }),
      Animated.spring(voiceWaveScale, { toValue: 1, friction: 3, tension: 150, useNativeDriver: true }),
    ]).start();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionLabel}>Teste Rápido & Calibração</Text>

      <View style={styles.demoCard}>
        {/* ÁREA DE VISUALIZAÇÃO INTERATIVA DE GESTO E VOZ */}
        <View style={styles.previewBox}>
          {activeDemo === 'gesture' && (
            <Animated.View
              style={[
                styles.movingHandBadge,
                { transform: [{ translateX: handSlideX }] },
              ]}
            >
              <HandGestureIcon size={24} color={theme.colors.blackContour} />
            </Animated.View>
          )}

          {activeDemo === 'voice' && (
            <Animated.View
              style={[
                styles.pulsingMicBadge,
                { transform: [{ scale: voiceWaveScale }] },
              ]}
            >
              <MicrophoneIcon size={24} color={theme.colors.blackContour} />
            </Animated.View>
          )}

          {activeDemo === 'none' && (
            <View style={styles.idleBadge}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <CameraIcon size={14} color={theme.colors.blackContour} />
                <Text style={styles.idleBadgeText}>/</Text>
                <MicrophoneIcon size={14} color={theme.colors.blackContour} />
              </View>
            </View>
          )}

          <Text style={styles.demoFeedbackText}>{demoMessage}</Text>
        </View>

        {/* BOTÕES DE TESTE RÁPIDO */}
        <View style={styles.testButtonsRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleTestGesture}
            onPressIn={() => {
              Animated.timing(btnGestureScale, { toValue: 0.92, duration: 80, useNativeDriver: true }).start();
            }}
            onPressOut={() => {
              Animated.spring(btnGestureScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
            }}
            style={styles.testBtnWrapper}
          >
            <Animated.View
              style={[
                styles.testBtn,
                activeDemo === 'gesture' && styles.testBtnActive,
                { transform: [{ scale: btnGestureScale }] },
              ]}
            >
              <HandGestureIcon size={16} color={theme.colors.blackContour} />
              <Text style={styles.testBtnText}>Testar Gesto</Text>
            </Animated.View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleTestVoice}
            onPressIn={() => {
              Animated.timing(btnVoiceScale, { toValue: 0.92, duration: 80, useNativeDriver: true }).start();
            }}
            onPressOut={() => {
              Animated.spring(btnVoiceScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
            }}
            style={styles.testBtnWrapper}
          >
            <Animated.View
              style={[
                styles.testBtn,
                activeDemo === 'voice' && styles.testBtnActive,
                { transform: [{ scale: btnVoiceScale }] },
              ]}
            >
              <MicrophoneIcon size={16} color={theme.colors.blackContour} />
              <Text style={styles.testBtnText}>Testar Voz</Text>
            </Animated.View>
          </TouchableOpacity>
        </View>

        {/* BOTÃO CALIBRAÇÃO DE CÂMERA COM MEDIAPIPE */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setShowCalibrationModal(true)}
          style={styles.calibrateCameraBtn}
        >
          <View style={styles.calibrateCameraContent}>
            <SparklesIcon size={16} color="#0C0A09" />
            <Text style={styles.calibrateCameraText}>Calibrar Câmera com IA (MediaPipe)</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Modal de Calibração com Câmera ao Vivo */}
      <GestureCalibrationModal
        visible={showCalibrationModal}
        onClose={() => setShowCalibrationModal(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: theme.spacing.md,
  },
  sectionLabel: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: theme.spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  demoCard: {
    backgroundColor: theme.colors.whiteChef,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    padding: theme.spacing.md,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },

  previewBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    padding: theme.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 90,
    marginBottom: theme.spacing.md,
  },
  idleBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.primary,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  idleBadgeText: {
    fontSize: 16,
  },
  movingHandBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  pulsingMicBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#38BDF8',
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },

  demoFeedbackText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
    textAlign: 'center',
    lineHeight: 17,
  },

  testButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: -4,
  },
  testBtnWrapper: {
    flex: 1,
    paddingHorizontal: 4,
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.whiteChef,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  testBtnActive: {
    backgroundColor: theme.colors.primary,
  },
  testBtnText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginLeft: 6,
  },
  calibrateCameraBtn: {
    marginTop: theme.spacing.sm,
    backgroundColor: '#FED74C',
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  calibrateCameraContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  calibrateCameraText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
});

export default GestureDemoInteractive;
