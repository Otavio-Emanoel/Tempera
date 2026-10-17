import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TouchableWithoutFeedback,
  Image,
  Dimensions,
} from 'react-native';
import { CloseIcon, CameraIcon, ChefHatIcon } from '../common/VectorIcons';
import { resolveAvatarUrl } from '../../utils/avatarUrl';

interface AvatarViewModalProps {
  visible: boolean;
  onClose: () => void;
  photoURL?: string | null;
  userName?: string | null;
  onChangePhoto?: () => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PHOTO_SIZE = Math.min(SCREEN_WIDTH - 64, 320);

export const AvatarViewModal: React.FC<AvatarViewModalProps> = ({
  visible,
  onClose,
  photoURL,
  userName,
  onChangePhoto,
}) => {
  if (!visible) return null;

  const resolvedUri = resolveAvatarUrl(photoURL);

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
              {/* Header */}
              <View style={styles.headerRow}>
                <View style={styles.headerLeft}>
                  <View style={styles.iconCircle}>
                    <ChefHatIcon size={18} color="#0C0A09" />
                  </View>
                  <View>
                    <Text style={styles.title}>Foto de Perfil</Text>
                    <Text style={styles.subtitle} numberOfLines={1}>
                      {userName || 'Chef Tempera'}
                    </Text>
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

              {/* Moldura da Foto */}
              <View style={styles.imageFrameWrapper}>
                <View style={styles.imageFrame}>
                  {resolvedUri ? (
                    <Image
                      source={{ uri: resolvedUri }}
                      style={styles.fullImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.fallbackContainer}>
                      <ChefHatIcon size={72} color="#0C0A09" />
                      <Text style={styles.fallbackText}>Sem foto de perfil</Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Botões de Ação */}
              <View style={styles.actionsRow}>
                {onChangePhoto && (
                  <TouchableOpacity
                    style={styles.changeBtn}
                    onPress={() => {
                      onClose();
                      onChangePhoto();
                    }}
                    activeOpacity={0.8}
                  >
                    <CameraIcon size={16} color="#0C0A09" />
                    <Text style={styles.changeBtnText}>Alterar Foto</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.closeActionBtn}
                  onPress={onClose}
                  activeOpacity={0.8}
                >
                  <Text style={styles.closeActionBtnText}>Fechar</Text>
                </TouchableOpacity>
              </View>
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
    backgroundColor: 'rgba(12, 10, 9, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  cardContainer: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFF9F2',
    borderRadius: 24,
    borderWidth: 3,
    borderColor: '#0C0A09',
    padding: 20,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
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
  imageFrameWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  imageFrame: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE,
    borderRadius: PHOTO_SIZE / 2,
    borderWidth: 4,
    borderColor: '#0C0A09',
    backgroundColor: '#FED74C',
    overflow: 'hidden',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  fallbackContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fallbackText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  changeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FED74C',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  changeBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0C0A09',
  },
  closeActionBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  closeActionBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0C0A09',
  },
});
