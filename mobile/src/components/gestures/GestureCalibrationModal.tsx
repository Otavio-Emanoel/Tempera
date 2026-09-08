import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import {
  CloseIcon,
  CheckIcon,
  HandGestureIcon,
  ArrowRightIcon,
  CameraIcon,
  SparklesIcon,
} from '../common/VectorIcons';
import { MediaPipeGestureBridge } from '../../services/mediapipe/MediaPipeGestureBridge';
import { useMediaPipeGestures } from '../../services/mediapipe/useMediaPipeGestures';
import { GestureFeedbackToast } from './GestureFeedbackToast';
import type { GestureType } from '../../services/mediapipe/types';

interface GestureCalibrationModalProps {
  visible: boolean;
  onClose: () => void;
}

export const GestureCalibrationModal: React.FC<GestureCalibrationModalProps> = ({
  visible,
  onClose,
}) => {
  const [completedGestures, setCompletedGestures] = useState<{
    SWIPE_RIGHT: boolean;
    SWIPE_LEFT: boolean;
    OPEN_PALM: boolean;
  }>({
    SWIPE_RIGHT: false,
    SWIPE_LEFT: false,
    OPEN_PALM: false,
  });

  const {
    isReady,
    handStatus,
    lastGesture,
    lastGestureTimestamp,
    bridgeRef,
    handleBridgeMessage,
    triggerSimulatedGesture,
  } = useMediaPipeGestures({
    enabled: visible,
    onSwipeRight: () => {
      setCompletedGestures((prev) => ({ ...prev, SWIPE_RIGHT: true }));
    },
    onSwipeLeft: () => {
      setCompletedGestures((prev) => ({ ...prev, SWIPE_LEFT: true }));
    },
    onOpenPalm: () => {
      setCompletedGestures((prev) => ({ ...prev, OPEN_PALM: true }));
    },
  });

  const allCompleted =
    completedGestures.SWIPE_RIGHT &&
    completedGestures.SWIPE_LEFT &&
    completedGestures.OPEN_PALM;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.headerTitleRow}>
              <View style={styles.headerIconWrapper}>
                <HandGestureIcon size={20} color="#0C0A09" />
              </View>
              <View>
                <Text style={styles.modalTitle}>Calibração de Gestos</Text>
                <Text style={styles.modalSubtitle}>MediaPipe Hands-Free AI</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <CloseIcon size={20} color="#0C0A09" />
            </TouchableOpacity>
          </View>

          {/* Feedback Toast */}
          <GestureFeedbackToast gesture={lastGesture} timestamp={lastGestureTimestamp} />

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Janela de Câmera / MediaPipe */}
            <View style={styles.cameraBox}>
              <MediaPipeGestureBridge
                ref={bridgeRef as any}
                onMessage={handleBridgeMessage}
                active={visible}
              />
              <View style={styles.cameraStatusBadge}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: handStatus.detected ? '#22C55E' : '#FED74C' },
                  ]}
                />
                <Text style={styles.cameraStatusText}>
                  {handStatus.detected ? 'MÃO RASTREADA' : 'POSICIONE A MÃO EM FRENTE À CÂMERA'}
                </Text>
              </View>
            </View>

            {/* Checklist de Gestos */}
            <Text style={styles.sectionTitle}>Teste os 3 gestos para calibrar:</Text>

            <View style={styles.gesturesList}>
              {/* 1. Aceno Direita */}
              <View
                style={[
                  styles.gestureItem,
                  completedGestures.SWIPE_RIGHT && styles.gestureItemDone,
                ]}
              >
                <View style={styles.gestureItemLeft}>
                  <View
                    style={[
                      styles.gestureItemBadge,
                      completedGestures.SWIPE_RIGHT && styles.gestureItemBadgeDone,
                    ]}
                  >
                    {completedGestures.SWIPE_RIGHT ? (
                      <CheckIcon size={16} color="#0C0A09" />
                    ) : (
                      <ArrowRightIcon size={16} color="#0C0A09" />
                    )}
                  </View>
                  <View>
                    <Text style={styles.gestureItemName}>Aceno para Direita</Text>
                    <Text style={styles.gestureItemDesc}>Avança para o próximo passo</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.testBtn}
                  onPress={() => triggerSimulatedGesture('SWIPE_RIGHT')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.testBtnText}>Testar</Text>
                </TouchableOpacity>
              </View>

              {/* 2. Aceno Esquerda */}
              <View
                style={[
                  styles.gestureItem,
                  completedGestures.SWIPE_LEFT && styles.gestureItemDone,
                ]}
              >
                <View style={styles.gestureItemLeft}>
                  <View
                    style={[
                      styles.gestureItemBadge,
                      completedGestures.SWIPE_LEFT && styles.gestureItemBadgeDone,
                    ]}
                  >
                    {completedGestures.SWIPE_LEFT ? (
                      <CheckIcon size={16} color="#0C0A09" />
                    ) : (
                      <View style={{ transform: [{ rotate: '180deg' }] }}>
                        <ArrowRightIcon size={16} color="#0C0A09" />
                      </View>
                    )}
                  </View>
                  <View>
                    <Text style={styles.gestureItemName}>Aceno para Esquerda</Text>
                    <Text style={styles.gestureItemDesc}>Retorna ao passo anterior</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.testBtn}
                  onPress={() => triggerSimulatedGesture('SWIPE_LEFT')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.testBtnText}>Testar</Text>
                </TouchableOpacity>
              </View>

              {/* 3. Palma Aberta */}
              <View
                style={[
                  styles.gestureItem,
                  completedGestures.OPEN_PALM && styles.gestureItemDone,
                ]}
              >
                <View style={styles.gestureItemLeft}>
                  <View
                    style={[
                      styles.gestureItemBadge,
                      completedGestures.OPEN_PALM && styles.gestureItemBadgeDone,
                    ]}
                  >
                    {completedGestures.OPEN_PALM ? (
                      <CheckIcon size={16} color="#0C0A09" />
                    ) : (
                      <HandGestureIcon size={16} color="#0C0A09" />
                    )}
                  </View>
                  <View>
                    <Text style={styles.gestureItemName}>Palma Aberta Parada</Text>
                    <Text style={styles.gestureItemDesc}>Pausa ou inicia o cronômetro</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.testBtn}
                  onPress={() => triggerSimulatedGesture('OPEN_PALM')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.testBtnText}>Testar</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Banner de Conclusão */}
            {allCompleted && (
              <View style={styles.successBanner}>
                <SparklesIcon size={20} color="#0C0A09" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.successBannerTitle}>Gestos Calibrados com Sucesso!</Text>
                  <Text style={styles.successBannerSub}>
                    Você já pode cozinhar com as mãos livres no Modo Cozinha.
                  </Text>
                </View>
              </View>
            )}

            {/* Dica de Iluminação e Distância */}
            <View style={styles.tipsBox}>
              <Text style={styles.tipsBoxTitle}>Dicas para melhor precisão:</Text>
              <Text style={styles.tipsBoxItem}>• Mantenha o celular apoiado a cerca de 40 a 70 cm de distância.</Text>
              <Text style={styles.tipsBoxItem}>• Garanta boa iluminação na bancada da cozinha.</Text>
              <Text style={styles.tipsBoxItem}>• Faça movimentos suaves e laterais com a mão aberta.</Text>
            </View>
          </ScrollView>

          {/* Rodapé com botão Concluir */}
          <View style={styles.modalFooter}>
            <TouchableOpacity style={styles.doneBtn} onPress={onClose} activeOpacity={0.8}>
              <Text style={styles.doneBtnText}>
                {allCompleted ? 'Salvar & Voltar' : 'Fechar Calibração'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 9, 0.65)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFF9F2',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    maxHeight: '90%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 2,
    borderBottomColor: '#0C0A09',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0C0A09',
  },
  modalSubtitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#78716C',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F5F5F4',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 20,
  },
  cameraBox: {
    width: '100%',
    height: 220,
    backgroundColor: '#0C0A09',
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 20,
  },
  cameraStatusBadge: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(12, 10, 9, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  cameraStatusText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0C0A09',
    marginBottom: 12,
  },
  gesturesList: {
    gap: 10,
    marginBottom: 16,
  },
  gestureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  gestureItemDone: {
    backgroundColor: '#F0FDF4',
    borderColor: '#22C55E',
  },
  gestureItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  gestureItemBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F5F5F4',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gestureItemBadgeDone: {
    backgroundColor: '#86EFAC',
    borderColor: '#22C55E',
  },
  gestureItemName: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0C0A09',
  },
  gestureItemDesc: {
    fontSize: 11,
    fontWeight: '600',
    color: '#78716C',
    marginTop: 1,
  },
  testBtn: {
    backgroundColor: '#FED74C',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#0C0A09',
  },
  testBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#BBF7D0',
    padding: 14,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#0C0A09',
    gap: 10,
    marginBottom: 16,
  },
  successBannerTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0C0A09',
  },
  successBannerSub: {
    fontSize: 11,
    fontWeight: '700',
    color: '#166534',
    marginTop: 2,
  },
  tipsBox: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E7E5E4',
    gap: 4,
  },
  tipsBoxTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
    marginBottom: 2,
  },
  tipsBoxItem: {
    fontSize: 11,
    fontWeight: '600',
    color: '#57534E',
    lineHeight: 16,
  },
  modalFooter: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  doneBtn: {
    backgroundColor: '#FED74C',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0C0A09',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});

export default GestureCalibrationModal;
