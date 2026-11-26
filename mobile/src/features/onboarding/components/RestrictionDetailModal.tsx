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
  const modalScale = useRef(new Animated.Value(0.95)).current;

  React.useEffect(() => {
    if (visible) {
      Animated.spring(modalScale, {
        toValue: 1,
        friction: 6,
        tension: 120,
        useNativeDriver: true,
      }).start();
    } else {
      modalScale.setValue(0.95);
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
              <View style={styles.modalHeaderRow}>
                <View style={styles.iconBadgeContainer}>{item.icon}</View>
                <View style={styles.headerTextCol}>
                  <Text style={styles.modalTitle}>{item.title}</Text>
                  <Text style={styles.modalSubtitle}>{item.subtitle}</Text>
                </View>
              </View>

              <Text style={styles.sectionHeading}>Como o Tempera usa essa preferência</Text>
              <View style={styles.descriptionBox}>
                <Text style={styles.descriptionText}>{item.description}</Text>
              </View>

              {item.recommended && item.recommended.length > 0 && (
                <View style={styles.recommendedSection}>
                  <Text style={styles.sectionHeading}>Foco nas recomendações</Text>
                  <View style={styles.recommendedTagsRow}>
                    {item.recommended.map((food, idx) => (
                      <View key={idx} style={styles.foodTag}>
                        <Text style={styles.foodTagText}>{food}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              <View style={styles.actionButtonsRow}>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={onClose}
                  activeOpacity={0.85}
                >
                  <Text style={styles.closeBtnText}>Fechar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={handleSelectAndClose}
                  style={styles.primaryActionBtn}
                >
                  <Text style={styles.primaryActionText}>
                    {isSelected ? 'Remover seleção' : 'Selecionar opção'}
                  </Text>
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
    backgroundColor: 'rgba(12, 10, 9, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContainer: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    padding: 20,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  iconBadgeContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFF4EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextCol: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1C1917',
  },
  modalSubtitle: {
    fontSize: 12.5,
    fontWeight: '400',
    color: '#57534E',
    marginTop: 2,
    lineHeight: 17,
  },
  sectionHeading: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#57534E',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  descriptionBox: {
    backgroundColor: '#F8F7F5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    padding: 12,
    marginBottom: 14,
  },
  descriptionText: {
    fontSize: 13.5,
    fontWeight: '400',
    color: '#1C1917',
    lineHeight: 19,
  },
  recommendedSection: {
    marginBottom: 18,
  },
  recommendedTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  foodTag: {
    backgroundColor: '#FFF4EB',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#FCD5B5',
  },
  foodTagText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.secondary,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  closeBtn: {
    flex: 1,
    backgroundColor: '#F5F5F4',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1C1917',
  },
  primaryActionBtn: {
    flex: 1.5,
    backgroundColor: theme.colors.secondary,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default RestrictionDetailModal;
