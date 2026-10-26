import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Image,
  PanResponder,
  Animated,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import {
  RotateCcwIcon,
  CheckIcon,
  CloseIcon,
  PlusIcon,
} from '../common/VectorIcons';

interface AvatarCropModalProps {
  visible: boolean;
  imageUri: string | null;
  onClose: () => void;
  onSaveCroppedImage: (croppedUri: string, base64?: string) => Promise<void> | void;
}

const CROP_BOX_SIZE = 280;

export const AvatarCropModal: React.FC<AvatarCropModalProps> = ({
  visible,
  imageUri,
  onClose,
  onSaveCroppedImage,
}) => {
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [imgSize, setImgSize] = useState<{ width: number; height: number } | null>(null);

  // Animação e offsets de Pan (Arrasto) e Pinch (Zoom por Gesto)
  const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const currentPan = useRef({ x: 0, y: 0 });
  const currentScaleRef = useRef(1);
  const initialDistanceRef = useRef<number | null>(null);
  const initialScaleRef = useRef(1);

  useEffect(() => {
    if (visible && imageUri) {
      setScale(1);
      currentScaleRef.current = 1;
      setRotation(0);
      pan.setValue({ x: 0, y: 0 });
      currentPan.current = { x: 0, y: 0 };
      initialDistanceRef.current = null;
      Image.getSize(
        imageUri,
        (width, height) => setImgSize({ width, height }),
        () => setImgSize({ width: 500, height: 500 })
      );
    }
  }, [visible, imageUri]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        if (e.nativeEvent.touches && e.nativeEvent.touches.length === 2) {
          const [t1, t2] = e.nativeEvent.touches;
          const dist = Math.hypot(t1.pageX - t2.pageX, t1.pageY - t2.pageY);
          initialDistanceRef.current = dist;
          initialScaleRef.current = currentScaleRef.current;
        } else {
          initialDistanceRef.current = null;
          pan.setOffset({
            x: currentPan.current.x,
            y: currentPan.current.y,
          });
          pan.setValue({ x: 0, y: 0 });
        }
      },
      onPanResponderMove: (e, gestureState) => {
        if (e.nativeEvent.touches && e.nativeEvent.touches.length === 2) {
          const [t1, t2] = e.nativeEvent.touches;
          const dist = Math.hypot(t1.pageX - t2.pageX, t1.pageY - t2.pageY);
          if (!initialDistanceRef.current) {
            initialDistanceRef.current = dist;
            initialScaleRef.current = currentScaleRef.current;
          } else if (dist > 0 && initialDistanceRef.current > 0) {
            const factor = dist / initialDistanceRef.current;
            const newScale = Math.min(3.0, Math.max(1.0, +(initialScaleRef.current * factor).toFixed(2)));
            currentScaleRef.current = newScale;
            setScale(newScale);
          }
        } else if (e.nativeEvent.touches && e.nativeEvent.touches.length === 1) {
          if (initialDistanceRef.current !== null) {
            initialDistanceRef.current = null;
            pan.setOffset({
              x: currentPan.current.x,
              y: currentPan.current.y,
            });
            pan.setValue({ x: 0, y: 0 });
          }
          pan.x.setValue(gestureState.dx);
          pan.y.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (e, gestureState) => {
        initialDistanceRef.current = null;
        pan.flattenOffset();
        currentPan.current.x += gestureState.dx;
        currentPan.current.y += gestureState.dy;

        // Limita o arrasto para não sumir da tela
        const maxOffset = 120 * currentScaleRef.current;
        if (Math.abs(currentPan.current.x) > maxOffset) {
          currentPan.current.x = Math.sign(currentPan.current.x) * maxOffset;
          pan.x.setValue(currentPan.current.x);
        }
        if (Math.abs(currentPan.current.y) > maxOffset) {
          currentPan.current.y = Math.sign(currentPan.current.y) * maxOffset;
          pan.y.setValue(currentPan.current.y);
        }
      },
    })
  ).current;

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleZoomIn = () => {
    setScale((prev) => {
      const next = Math.min(3, +(prev + 0.25).toFixed(2));
      currentScaleRef.current = next;
      return next;
    });
  };

  const handleZoomOut = () => {
    setScale((prev) => {
      const next = Math.max(1, +(prev - 0.25).toFixed(2));
      currentScaleRef.current = next;
      return next;
    });
  };

  const handleReset = () => {
    setScale(1);
    currentScaleRef.current = 1;
    setRotation(0);
    pan.setValue({ x: 0, y: 0 });
    currentPan.current = { x: 0, y: 0 };
    initialDistanceRef.current = null;
  };

  const handleConfirmCrop = async () => {
    if (!imageUri) return;
    setIsProcessing(true);

    try {
      const origW = imgSize?.width || 500;
      const origH = imgSize?.height || 500;

      // Dimensões após rotação
      const is90or270 = rotation === 90 || rotation === 270;
      const rotatedW = is90or270 ? origH : origW;
      const rotatedH = is90or270 ? origW : origH;

      // Tamanho base do quadrado no centro da imagem
      const minDim = Math.min(rotatedW, rotatedH);
      const effectiveCropSize = Math.max(50, Math.floor(minDim / scale));

      // Calcula centro com offset do pan do usuário
      const normPanX = currentPan.current.x / CROP_BOX_SIZE;
      const normPanY = currentPan.current.y / CROP_BOX_SIZE;

      let originX = Math.floor((rotatedW - effectiveCropSize) / 2 - normPanX * rotatedW);
      let originY = Math.floor((rotatedH - effectiveCropSize) / 2 - normPanY * rotatedH);

      // Clamp dentro da imagem
      originX = Math.max(0, Math.min(rotatedW - effectiveCropSize, originX));
      originY = Math.max(0, Math.min(rotatedH - effectiveCropSize, originY));

      const actions: any[] = [];

      // 1. Rotação se houver
      if (rotation !== 0) {
        actions.push({ rotate: rotation });
      }

      // 2. Recorte quadrado 1:1
      actions.push({
        crop: {
          originX,
          originY,
          width: effectiveCropSize,
          height: effectiveCropSize,
        },
      });

      // 3. Redimensiona para resolução ideal 512x512
      actions.push({
        resize: { width: 512, height: 512 },
      });

      const manipResult = await manipulateAsync(imageUri, actions, {
        compress: 0.88,
        format: SaveFormat.JPEG,
        base64: true,
      });

      try {
        await onSaveCroppedImage(manipResult.uri, manipResult.base64);
      } finally {
        onClose();
      }
    } catch (err) {
      console.error('Falha ao recortar imagem:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!visible || !imageUri) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header do Editor */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            disabled={isProcessing}
            activeOpacity={0.7}
          >
            <CloseIcon size={16} color="#0C0A09" />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle}>Ajustar Foto de Perfil</Text>
            <Text style={styles.headerSubtitle}>Arraste, gire e amplie como preferir</Text>
          </View>
          <TouchableOpacity
            style={styles.resetBtn}
            onPress={handleReset}
            disabled={isProcessing}
            activeOpacity={0.7}
          >
            <Text style={styles.resetBtnText}>Redefinir</Text>
          </TouchableOpacity>
        </View>

        {/* Viewport Central com Máscara Circular */}
        <View style={styles.cropViewportContainer}>
          <View style={styles.cropBox} {...panResponder.panHandlers}>
            <Animated.Image
              source={{ uri: imageUri }}
              style={[
                styles.cropImage,
                {
                  transform: [
                    { translateX: pan.x },
                    { translateY: pan.y },
                    { scale },
                    { rotate: `${rotation}deg` },
                  ],
                },
              ]}
              resizeMode="contain"
            />

            {/* Máscara de recorte circular com vinheta Neo-Brutalista */}
            <View style={styles.circularMaskOverlay} pointerEvents="none">
              <View style={styles.circularGuideRing} />
            </View>
          </View>

          <Text style={styles.cropHintText}>
            Dica: Arraste para mover e use dois dedos (pinça) ou os botões para dar zoom
          </Text>
        </View>

        {/* Controles de Zoom e Rotação */}
        <View style={styles.controlsBar}>
          {/* Zoom Out */}
          <TouchableOpacity
            style={[styles.toolBtn, scale <= 1 && styles.toolBtnDisabled]}
            onPress={handleZoomOut}
            disabled={scale <= 1 || isProcessing}
            activeOpacity={0.7}
          >
            <Text style={styles.toolBtnSymbol}>-</Text>
          </TouchableOpacity>

          {/* Badge de Zoom */}
          <View style={styles.zoomBadge}>
            <Text style={styles.zoomBadgeText}>{Math.round(scale * 100)}%</Text>
          </View>

          {/* Zoom In */}
          <TouchableOpacity
            style={[styles.toolBtn, scale >= 3 && styles.toolBtnDisabled]}
            onPress={handleZoomIn}
            disabled={scale >= 3 || isProcessing}
            activeOpacity={0.7}
          >
            <Text style={styles.toolBtnSymbol}>+</Text>
          </TouchableOpacity>

          {/* Girar 90° */}
          <TouchableOpacity
            style={[styles.rotateBtn, isProcessing && styles.toolBtnDisabled]}
            onPress={handleRotate}
            disabled={isProcessing}
            activeOpacity={0.7}
          >
            <RotateCcwIcon size={16} color="#0C0A09" />
            <Text style={styles.rotateBtnText}>Girar 90°</Text>
          </TouchableOpacity>
        </View>

        {/* Rodapé com Ações */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={onClose}
            disabled={isProcessing}
            activeOpacity={0.8}
          >
            <Text style={styles.cancelBtnText}>Cancelar</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.saveBtn, isProcessing && styles.saveBtnDisabled]}
            onPress={handleConfirmCrop}
            disabled={isProcessing}
            activeOpacity={0.85}
          >
            {isProcessing ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <CheckIcon size={16} color="#FFFFFF" />
                <Text style={styles.saveBtnText}>Definir Foto de Perfil</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9F2',
    justifyContent: 'space-between',
    paddingTop: 48,
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 3,
    borderBottomColor: '#0C0A09',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0C0A09',
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#787878',
  },
  resetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
  },
  resetBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  cropViewportContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  cropBox: {
    width: CROP_BOX_SIZE,
    height: CROP_BOX_SIZE,
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: '#0C0A09',
    backgroundColor: '#1C1917',
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  cropImage: {
    width: CROP_BOX_SIZE,
    height: CROP_BOX_SIZE,
  },
  circularMaskOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circularGuideRing: {
    width: CROP_BOX_SIZE - 20,
    height: CROP_BOX_SIZE - 20,
    borderRadius: (CROP_BOX_SIZE - 20) / 2,
    borderWidth: 2.5,
    borderColor: '#FED74C',
    borderStyle: 'dashed',
  },
  cropHintText: {
    marginTop: 14,
    fontSize: 12,
    fontWeight: '700',
    color: '#787878',
  },
  controlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 20,
  },
  toolBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  toolBtnDisabled: {
    opacity: 0.4,
  },
  toolBtnSymbol: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0C0A09',
    lineHeight: 24,
  },
  zoomBadge: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FED74C',
    borderRadius: 14,
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    minWidth: 70,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  zoomBadgeText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0C0A09',
  },
  rotateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#BFDBFE',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  rotateBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 2,
    borderTopColor: '#E5E0D8',
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#E5E0D8',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
  },
  saveBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#F57820',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
});
