import React, { useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Animated,
} from 'react-native';
import { theme } from '../../../constants/theme';
import { CheckIcon } from '../../../components/common/VectorIcons';

export interface RestrictionDetailInfo {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  recommended: string[];
  icon: React.ReactNode;
}

interface RestrictionDetailModalProps {
  visible: boolean;
  item: RestrictionDetailInfo | null;
  isSelected: boolean;
  onClose: () => void;
  onToggleSelect: (id: string) => void;
}

export const RestrictionDetailModal: React.FC<RestrictionDetailModalProps> = ({
  visible,
  item,
  isSelected,
  onClose,
  onToggleSelect,
}) => {
  const modalScale = useRef(new Animated.Value(0.9)).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    if (visible) {
      Animated.spring(modalScale, {
        toValue: 1,
        friction: 5,
        tension: 110,
        useNativeDriver: true,
      }).start();
    } else {
      modalScale.setValue(0.9);
    }
  }, [visible]);

  if (!item) return null;

  const handleSelectAndClose = () => {
    onToggleSelect(item.id);
    onClose();
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <Animated.View
              style={[
                styles.modalContainer,
                { transform: [{ scale: modalScale }] },
              ]}
            >
              {/* CABEÇALHO DO MODAL */}
              <View style={styles.modalHeaderRow}>
                <View style={styles.iconBadgeContainer}>{item.icon}</View>
                <View style={styles.headerTextCol}>
                  <Text style={styles.modalTitle}>{item.title}</Text>
                  <Text style={styles.modalSubtitle}>{item.subtitle}</Text>
                </View>
              </View>

              {/* DESCRIÇÃO DETALHADA */}
              <View style={styles.descriptionBox}>
                <Text style={styles.descriptionText}>{item.description}</Text>
              </View>

              {/* LISTA DE ALIMENTOS RECOMENDADOS OU PRIORIZADOS */}
              {item.recommended && item.recommended.length > 0 && (
                <View style={styles.recommendedSection}>
                  <Text style={styles.recommendedTitle}>Foco da Dieta:</Text>
                  <View style={styles.recommendedTagsRow}>
                    {item.recommended.map((food, idx) => (
                      <View key={idx} style={styles.foodTag}>
                        <Text style={styles.foodTagText}>• {food}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {/* BOTÕES DE AÇÃO */}
              <View style={styles.actionButtonsRow}>
                <TouchableOpacity
                  activeOpacity={0.88}
                  onPress={handleSelectAndClose}
                  onPressIn={() => {
                    Animated.timing(btnScale, { toValue: 0.94, duration: 80, useNativeDriver: true }).start();
                  }}
                  onPressOut={() => {
                    Animated.spring(btnScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }).start();
                  }}
                  style={{ flex: 1 }}
                >
                  <Animated.View
                    style={[
                      styles.toggleSelectBtn,
                      isSelected ? styles.toggleSelectBtnRemove : styles.toggleSelectBtnAdd,
                      { transform: [{ scale: btnScale }] },
                    ]}
                  >
                    <Text style={styles.toggleSelectBtnText}>
                      {isSelected ? 'Remover esta Restrição' : 'Selecionar esta Restrição'}
                    </Text>
                  </Animated.View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={onClose}
                  activeOpacity={0.8}
                >
                  <Text style={styles.closeBtnText}>Fechar</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 9, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  modalContainer: {
    width: '100%',
    backgroundColor: theme.colors.whiteChef,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: theme.colors.blackContour,
    padding: theme.spacing.lg,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 10,
  },

  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  iconBadgeContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: theme.colors.primary,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
  },
  headerTextCol: {
    flex: 1,
  },
  modalTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },
  modalSubtitle: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.textSecondary,
  },

  descriptionBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  descriptionText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
    lineHeight: 18,
  },

  recommendedSection: {
    marginBottom: theme.spacing.md,
  },
  recommendedTitle: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  recommendedTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  foodTag: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1.5,
    borderColor: theme.colors.blackContour,
  },
  foodTagText: {
    fontSize: 11,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },

  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toggleSelectBtn: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  toggleSelectBtnAdd: {
    backgroundColor: theme.colors.primary,
  },
  toggleSelectBtnRemove: {
    backgroundColor: '#EF4444',
  },
  toggleSelectBtnText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
  },

  closeBtn: {
    backgroundColor: '#E2E8F0',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.blackContour,
  },
});

export default RestrictionDetailModal;
