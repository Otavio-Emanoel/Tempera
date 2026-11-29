import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TouchableWithoutFeedback,
  Image,
  ScrollView,
} from 'react-native';
import {
  CameraIcon,
  ImageIcon,
  TrashIcon,
  ChefHatIcon,
  CloseIcon,
  UserIcon,
  EyeIcon,
} from '../common/VectorIcons';

interface AvatarActionModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectCamera: () => void;
  onSelectGallery: () => void;
  onSelectPreset: (photoUrl: string) => void;
  onRemovePhoto?: () => void;
  onViewPhoto?: () => void;
  hasCurrentPhoto: boolean;
}

import { NANO_AVATAR_PRESETS } from '../../constants/nanoAvatars';

const NANO_ASSETS: Record<string, any> = {
  'nano-classic': require('../../../assets/nano/nano-classic.png'),
  'nano-patissier': require('../../../assets/nano/nano-patissier.png'),
  'nano-star': require('../../../assets/nano/nano-star.png'),
  'nano-curious': require('../../../assets/nano/nano-curious.png'),
  'nano-in-love': require('../../../assets/nano/nano-in-love.png'),
  'nano-spicy': require('../../../assets/nano/nano-spicy.png'),
  'nano-zen': require('../../../assets/nano/nano-zen.png'),
  'nano-rockstar': require('../../../assets/nano/nano-rockstar.png'),
  'nano-healthy': require('../../../assets/nano/nano-healthy.png'),
};

export const AvatarActionModal: React.FC<AvatarActionModalProps> = ({
  visible,
  onClose,
  onSelectCamera,
  onSelectGallery,
  onSelectPreset,
  onRemovePhoto,
  onViewPhoto,
  hasCurrentPhoto,
}) => {
  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View style={styles.cardContainer} testID="avatar-action-modal">
              {/* Header do Modal com Mascote Nano */}
              <View style={styles.headerRow}>
                <View style={styles.headerLeft}>
                  <View style={styles.nanoMascotPill}>
                    <ChefHatIcon size={18} color="#0C0A09" />
                  </View>
                  <View>
                    <Text style={styles.title}>Foto de Perfil</Text>
                    <Text style={styles.subtitle}>Personalize seu avatar no Tempera</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={onClose}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  testID="avatar-action-close"
                >
                  <CloseIcon size={16} color="#0C0A09" />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.optionsScroll}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.optionsContent}
              >
                {/* Opção Visualizar: Ver Foto de Perfil (se houver foto) */}
                {hasCurrentPhoto && onViewPhoto && (
                  <TouchableOpacity
                    style={[styles.actionCard, { borderColor: '#16A34A', backgroundColor: '#F0FDF4' }]}
                    onPress={() => {
                      onClose();
                      onViewPhoto();
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.iconCircle, { backgroundColor: '#BBF7D0' }]}>
                      <EyeIcon size={20} color="#0C0A09" />
                    </View>
                    <View style={styles.actionTexts}>
                      <Text style={[styles.actionTitle, { color: '#15803D' }]}>Ver Foto de Perfil</Text>
                      <Text style={styles.actionSub}>Visualizar sua foto em tamanho original</Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* Opção 1: Tirar com Câmera */}
                <TouchableOpacity
                  style={styles.actionCard}
                  onPress={() => {
                    onClose();
                    onSelectCamera();
                  }}
                  activeOpacity={0.7}
                >
                  <View style={[styles.iconCircle, { backgroundColor: '#FED74C' }]}>
                    <CameraIcon size={20} color="#0C0A09" />
                  </View>
                  <View style={styles.actionTexts}>
                    <Text style={styles.actionTitle}>Tirar Foto com a Câmera</Text>
                    <Text style={styles.actionSub}>Abra a câmera e tire uma nova foto agora</Text>
                  </View>
                </TouchableOpacity>

                {/* Opção 2: Escolher da Galeria */}
                <TouchableOpacity
                  style={styles.actionCard}
                  onPress={() => {
                    onClose();
                    onSelectGallery();
                  }}
                  activeOpacity={0.7}
                >
                  <View style={[styles.iconCircle, { backgroundColor: '#BFDBFE' }]}>
                    <ImageIcon size={20} color="#0C0A09" />
                  </View>
                  <View style={styles.actionTexts}>
                    <Text style={styles.actionTitle}>Escolher da Galeria</Text>
                    <Text style={styles.actionSub}>Selecione uma foto da sua galeria de fotos</Text>
                  </View>
                </TouchableOpacity>

                {/* Opção 3: Avatares Prontos do Mascote Nano */}
                <View style={styles.presetsSection}>
                  <View style={styles.presetsHeaderRow}>
                    <Text style={styles.presetsSectionTitle}>Avatares do Mascote Nano</Text>
                  </View>
                  <Text style={styles.presetsSectionSub}>
                    Deslize para o lado e escolha a sua versão favorita do Nano:
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.presetsScrollContent}
                  >
                    {NANO_AVATAR_PRESETS.map((preset, idx) => (
                      <TouchableOpacity
                        key={preset.id}
                        testID={`avatar-preset-${idx}`}
                        style={styles.presetItem}
                        onPress={() => {
                          onClose();
                          onSelectPreset(preset.url);
                        }}
                        activeOpacity={0.75}
                      >
                        <View style={styles.presetImageWrapper}>
                          <Image
                            source={NANO_ASSETS[preset.id] || { uri: preset.base64Uri }}
                            style={styles.presetImage}
                          />
                        </View>
                        <Text style={styles.presetName} numberOfLines={1}>
                          {preset.name}
                        </Text>
                        <Text style={styles.presetTagline} numberOfLines={1}>
                          {preset.tagline}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {/* Opção 4: Remover Foto Atual (se houver) */}
                {hasCurrentPhoto && onRemovePhoto && (
                  <TouchableOpacity
                    style={[styles.actionCard, styles.destructiveActionCard]}
                    onPress={() => {
                      onClose();
                      onRemovePhoto();
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.iconCircle, { backgroundColor: '#FEE2E2' }]}>
                      <TrashIcon size={18} color="#EF4444" />
                    </View>
                    <View style={styles.actionTexts}>
                      <Text style={[styles.actionTitle, { color: '#DC2626' }]}>
                        Remover Foto Atual
                      </Text>
                      <Text style={styles.actionSub}>
                        Voltar a exibir o ícone padrão de cozinheiro
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}
              </ScrollView>

              {/* Botão Cancelar */}
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={onClose}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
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
    justifyContent: 'flex-end',
  },
  cardContainer: {
    backgroundColor: '#FFF9F2',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderBottomWidth: 0,
    padding: 20,
    paddingBottom: 32,
    maxHeight: '85%',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: 2,
    borderBottomColor: '#E5E0D8',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  nanoMascotPill: {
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
    fontSize: 18,
    fontWeight: '900',
    color: '#0C0A09',
  },
  subtitle: {
    fontSize: 12,
    color: '#787878',
    fontWeight: '600',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionsScroll: {
    maxHeight: 420,
  },
  optionsContent: {
    gap: 12,
    paddingBottom: 8,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 18,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    gap: 12,
  },
  destructiveActionCard: {
    borderColor: '#F87171',
    backgroundColor: '#FFF5F5',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTexts: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
    marginBottom: 2,
  },
  actionSub: {
    fontSize: 11,
    color: '#787878',
    fontWeight: '500',
  },
  presetsSection: {
    marginTop: 4,
    padding: 14,
    backgroundColor: '#FFF1E0',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 18,
  },
  presetsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  presetsSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  countBadge: {
    backgroundColor: '#FED74C',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
  },
  countBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0C0A09',
  },
  presetsSectionSub: {
    fontSize: 11,
    color: '#787878',
    fontWeight: '500',
    marginBottom: 10,
  },
  presetsScrollContent: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  presetItem: {
    width: 108,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  presetImageWrapper: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FFF9F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  presetImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  presetName: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
    textAlign: 'center',
    marginBottom: 2,
  },
  presetTagline: {
    fontSize: 9,
    fontWeight: '600',
    color: '#787878',
    textAlign: 'center',
  },
  cancelButton: {
    marginTop: 14,
    paddingVertical: 14,
    backgroundColor: '#E5E0D8',
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
  },
});
