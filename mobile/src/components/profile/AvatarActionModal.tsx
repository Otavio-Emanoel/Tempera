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
  SparklesIcon,
  TrashIcon,
  ChefHatIcon,
  CloseIcon,
  UserIcon,
} from '../common/VectorIcons';

interface AvatarActionModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectCamera: () => void;
  onSelectGallery: () => void;
  onSelectPreset: (photoUrl: string) => void;
  onRemovePhoto?: () => void;
  hasCurrentPhoto: boolean;
}

const NANO_PRESETS = [
  {
    id: 'nano-chef-1',
    name: 'Chef Criativo',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'nano-chef-2',
    name: 'Mestre Gourmet',
    url: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'nano-chef-3',
    name: 'Chef Autodidata',
    url: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=400&q=80',
  },
];

export const AvatarActionModal: React.FC<AvatarActionModalProps> = ({
  visible,
  onClose,
  onSelectCamera,
  onSelectGallery,
  onSelectPreset,
  onRemovePhoto,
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
            <View style={styles.cardContainer}>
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
                >
                  <CloseIcon size={16} color="#0C0A09" />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.optionsScroll}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.optionsContent}
              >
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
                    <SparklesIcon size={20} color="#0C0A09" />
                  </View>
                  <View style={styles.actionTexts}>
                    <Text style={styles.actionTitle}>Escolher da Galeria</Text>
                    <Text style={styles.actionSub}>Selecione uma foto da sua galeria de fotos</Text>
                  </View>
                </TouchableOpacity>

                {/* Opção 3: Avatares Prontos do Mascote */}
                <View style={styles.presetsSection}>
                  <Text style={styles.presetsSectionTitle}>Avatares do Mascote Nano</Text>
                  <Text style={styles.presetsSectionSub}>Toque para usar uma ilustração especial:</Text>
                  <View style={styles.presetsRow}>
                    {NANO_PRESETS.map((preset) => (
                      <TouchableOpacity
                        key={preset.id}
                        style={styles.presetItem}
                        onPress={() => {
                          onClose();
                          onSelectPreset(preset.url);
                        }}
                        activeOpacity={0.75}
                      >
                        <Image source={{ uri: preset.url }} style={styles.presetImage} />
                        <Text style={styles.presetName} numberOfLines={1}>
                          {preset.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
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
  presetsSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  presetsSectionSub: {
    fontSize: 11,
    color: '#787878',
    fontWeight: '500',
    marginBottom: 10,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
  },
  presetItem: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  presetImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    marginBottom: 4,
  },
  presetName: {
    fontSize: 9,
    fontWeight: '700',
    color: '#0C0A09',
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
