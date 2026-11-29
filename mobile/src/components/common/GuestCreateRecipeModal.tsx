import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Modal,
  TouchableWithoutFeedback,
  PanResponder,
} from 'react-native';
import { theme } from '../../constants/theme';
import {
  CloseIcon,
  ArrowRightIcon,
  ChefHatIcon,
  CheckIcon,
} from './VectorIcons';

export interface GuestCreateRecipeModalProps {
  visible: boolean;
  onClose: () => void;
  onCreateAccount: () => void;
  onLogin: () => void;
}

export const GuestCreateRecipeModal: React.FC<GuestCreateRecipeModalProps> = ({
  visible,
  onClose,
  onCreateAccount,
  onLogin,
}) => {
  // Animações de Entrada/Saída do Modal
  const backdropFade = useRef(new Animated.Value(0)).current;
  const modalScale = useRef(new Animated.Value(0.75)).current;
  const modalTranslateY = useRef(new Animated.Value(40)).current;

  // Animações do Nano Chef
  const nanoNodAnim = useRef(new Animated.Value(0)).current;
  const nanoTapScale = useRef(new Animated.Value(1)).current;
  const nanoTapRotate = useRef(new Animated.Value(0)).current;
  const nanoEyeScaleY = useRef(new Animated.Value(1)).current;
  const nanoBeakScale = useRef(new Animated.Value(1)).current;
  const spoonRotateAnim = useRef(new Animated.Value(0)).current;

  // Pan Responder do Card
  const cardPan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const cardPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dx) > 10 || Math.abs(gestureState.dy) > 10,
      onPanResponderMove: (evt, gestureState) => {
        cardPan.setValue({
          x: gestureState.dx * 0.18,
          y: gestureState.dy * 0.18,
        });
      },
      onPanResponderRelease: () => {
        Animated.spring(cardPan, {
          toValue: { x: 0, y: 0 },
          friction: 5,
          tension: 90,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(cardPan, {
          toValue: { x: 0, y: 0 },
          friction: 5,
          tension: 90,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  // Reação ao Tocar no Nano
  const handleNanoTap = () => {
    Animated.parallel([
      Animated.sequence([
        Animated.timing(nanoTapScale, { toValue: 1.25, duration: 110, useNativeDriver: true }),
        Animated.timing(nanoTapScale, { toValue: 0.94, duration: 90, useNativeDriver: true }),
        Animated.spring(nanoTapScale, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(nanoTapRotate, { toValue: 1, duration: 80, useNativeDriver: true }),
        Animated.timing(nanoTapRotate, { toValue: -1, duration: 90, useNativeDriver: true }),
        Animated.spring(nanoTapRotate, { toValue: 0, friction: 4, tension: 100, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(nanoEyeScaleY, { toValue: 0.1, duration: 70, useNativeDriver: true }),
        Animated.spring(nanoEyeScaleY, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(nanoBeakScale, { toValue: 1.35, duration: 90, useNativeDriver: true }),
        Animated.spring(nanoBeakScale, { toValue: 1, friction: 4, tension: 100, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.timing(spoonRotateAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
        Animated.timing(spoonRotateAnim, { toValue: -1, duration: 110, useNativeDriver: true }),
        Animated.spring(spoonRotateAnim, { toValue: 0, friction: 4, tension: 90, useNativeDriver: true }),
      ]),
    ]).start();
  };

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(backdropFade, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.spring(modalScale, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
        Animated.spring(modalTranslateY, { toValue: 0, friction: 6, tension: 80, useNativeDriver: true }),
      ]).start();

      // Loop do Nano balançando o chapéu de chef
      const nodLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(nanoNodAnim, { toValue: 1, duration: 1300, useNativeDriver: true }),
          Animated.timing(nanoNodAnim, { toValue: -1, duration: 1300, useNativeDriver: true }),
        ])
      );
      nodLoop.start();

      return () => nodLoop.stop();
    } else {
      Animated.parallel([
        Animated.timing(backdropFade, { toValue: 0, duration: 180, useNativeDriver: true }),
        Animated.timing(modalScale, { toValue: 0.8, duration: 180, useNativeDriver: true }),
        Animated.timing(modalTranslateY, { toValue: 40, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  const nanoNodRotate = nanoNodAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-6deg', '0deg', '6deg'],
  });

  const nanoTapRotateDeg = nanoTapRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-12deg', '0deg', '12deg'],
  });

  const spoonRotateDeg = spoonRotateAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-20deg', '15deg', '35deg'],
  });

  const cardRotate = cardPan.x.interpolate({
    inputRange: [-100, 0, 100],
    outputRange: ['-4deg', '0deg', '4deg'],
  });

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.backdrop, { opacity: backdropFade }]}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <Animated.View
              testID="guest-create-modal"
              {...cardPanResponder.panHandlers}
              style={[
                styles.modalCard,
                {
                  transform: [
                    { scale: modalScale },
                    { translateY: Animated.add(modalTranslateY, cardPan.y) },
                    { translateX: cardPan.x },
                    { rotate: cardRotate },
                  ],
                },
              ]}
            >
              {/* Botão Fechar no Topo Direito */}
              <TouchableOpacity
                testID="guest-create-close"
                style={styles.closeBtn}
                onPress={onClose}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Fechar aviso"
              >
                <CloseIcon size={16} color="#78716C" />
              </TouchableOpacity>

              {/* MASCOTE NANO CHEF PERSONALIZADO COM TOQUE INTERATIVO */}
              <TouchableWithoutFeedback onPress={handleNanoTap}>
                <Animated.View
                  style={[
                    styles.nanoContainer,
                    {
                      transform: [
                        { scale: nanoTapScale },
                        { rotate: nanoTapRotateDeg },
                      ],
                    },
                  ]}
                >
                  <Animated.View
                    style={{
                      transform: [{ rotate: nanoNodRotate }],
                      alignItems: 'center',
                    }}
                  >
                    {/* Chapéu de Chef Alto do Nano */}
                    <View style={styles.chefHatWrapper}>
                      <View style={styles.chefHatPleats}>
                        <View style={styles.chefHatDomeLeft} />
                        <View style={styles.chefHatDomeCenter} />
                        <View style={styles.chefHatDomeRight} />
                      </View>
                      <View style={styles.chefHatBand} />
                    </View>

                    {/* Rosto Redondo do Nano */}
                    <View style={styles.nanoFace}>
                      {/* Olhos com Brilho */}
                      <View style={styles.eyesRow}>
                        <View style={styles.eye}>
                          <Animated.View
                            style={[styles.eyeGlint, { transform: [{ scaleY: nanoEyeScaleY }] }]}
                          />
                        </View>
                        <View style={styles.eye}>
                          <Animated.View
                            style={[styles.eyeGlint, { transform: [{ scaleY: nanoEyeScaleY }] }]}
                          />
                        </View>
                      </View>

                      {/* Bico Triangular Dourado */}
                      <Animated.View
                        style={[
                          styles.beak,
                          { transform: [{ rotate: '45deg' }, { scale: nanoBeakScale }] },
                        ]}
                      />

                      {/* Bochechas Rosadas */}
                      <View style={styles.cheeksRow}>
                        <View style={styles.cheek} />
                        <View style={styles.cheek} />
                      </View>
                    </View>
                  </Animated.View>

                  {/* Colherzinha de Chef Animada */}
                  <Animated.View
                    style={[
                      styles.spoonWrapper,
                      { transform: [{ rotate: spoonRotateDeg }] },
                    ]}
                  >
                    <View style={styles.spoonHead} />
                    <View style={styles.spoonHandle} />
                  </Animated.View>
                </Animated.View>
              </TouchableWithoutFeedback>

              {/* Badge da Comunidade */}
              <View style={styles.badgePill}>
                <ChefHatIcon size={13} color="#EA580C" />
                <Text style={styles.badgePillText}>COMUNIDADE TEMPERA</Text>
              </View>

              {/* Título & Mensagem */}
              <Text style={styles.title}>Crie Suas Próprias Receitas!</Text>
              <Text style={styles.message}>
                O Nano Chef adoraria ver suas criações inclusivas no aplicativo! Para publicar pratos e receber avaliações, crie sua conta gratuita.
              </Text>

              {/* Destaques de Vantagens */}
              <View style={styles.benefitsBox}>
                <View style={styles.benefitRow}>
                  <View style={styles.checkCircle}>
                    <CheckIcon size={11} color="#EA580C" />
                  </View>
                  <Text style={styles.benefitText}>
                    Compartilhe versões sem glúten, sem lactose e seguras
                  </Text>
                </View>

                <View style={styles.benefitRow}>
                  <View style={styles.checkCircle}>
                    <CheckIcon size={11} color="#EA580C" />
                  </View>
                  <Text style={styles.benefitText}>
                    Caderno de receitas salvo na nuvem em qualquer aparelho
                  </Text>
                </View>
              </View>

              {/* Botões de Ação */}
              <View style={styles.actionsContainer}>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={onCreateAccount}
                  activeOpacity={0.85}
                >
                  <Text style={styles.primaryBtnText}>Criar Conta Gratuita</Text>
                  <ArrowRightIcon size={16} color="#FFFFFF" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.secondaryBtn}
                  onPress={onLogin}
                  activeOpacity={0.7}
                >
                  <Text style={styles.secondaryBtnText}>Já tenho conta / Fazer Login</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.dismissBtn}
                  onPress={onClose}
                  activeOpacity={0.6}
                >
                  <Text style={styles.dismissBtnText}>Continuar explorando como visitante</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 12, 10, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  modalCard: {
    width: '100%',
    maxWidth: 348,
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    borderWidth: 2,
    borderColor: '#FED7AA',
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 10,
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F5F5F4',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
  },

  /* MASCOTE NANO CHEF PERSONALIZADO */
  nanoContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    marginBottom: 14,
    height: 108,
  },
  chefHatWrapper: {
    alignItems: 'center',
    zIndex: 20,
    marginBottom: -4,
  },
  chefHatPleats: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  chefHatDomeLeft: {
    width: 22,
    height: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1C1917',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 10,
    marginRight: -6,
  },
  chefHatDomeCenter: {
    width: 28,
    height: 30,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1C1917',
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    zIndex: 5,
  },
  chefHatDomeRight: {
    width: 22,
    height: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1C1917',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 12,
    marginLeft: -6,
  },
  chefHatBand: {
    width: 44,
    height: 9,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1C1917',
    borderRadius: 3,
    marginTop: -2,
    zIndex: 10,
  },
  nanoFace: {
    width: 68,
    height: 54,
    backgroundColor: '#FED74C', // Amarelo caloroso do Nano
    borderRadius: 27,
    borderWidth: 2.2,
    borderColor: '#1C1917',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  eyesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 30,
    marginTop: 2,
    marginBottom: 3,
  },
  eye: {
    width: 11,
    height: 12,
    backgroundColor: '#1C1917',
    borderRadius: 6,
    paddingTop: 1,
    paddingRight: 1,
    alignItems: 'flex-end',
  },
  eyeGlint: {
    width: 4,
    height: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  beak: {
    width: 9,
    height: 9,
    backgroundColor: '#EA580C', // Bico Laranja Vibrante
    borderWidth: 1.5,
    borderColor: '#1C1917',
  },
  cheeksRow: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 52,
    bottom: 12,
  },
  cheek: {
    width: 7,
    height: 4,
    backgroundColor: 'rgba(234, 88, 12, 0.35)',
    borderRadius: 3,
  },

  /* COLHER DO CHEF */
  spoonWrapper: {
    position: 'absolute',
    right: -24,
    bottom: 10,
    alignItems: 'center',
  },
  spoonHead: {
    width: 14,
    height: 18,
    backgroundColor: '#D97706',
    borderWidth: 1.8,
    borderColor: '#1C1917',
    borderRadius: 7,
    marginBottom: -2,
  },
  spoonHandle: {
    width: 5,
    height: 22,
    backgroundColor: '#B45309',
    borderWidth: 1.5,
    borderColor: '#1C1917',
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },

  /* CONTEÚDO DO CARD */
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    borderWidth: 1.2,
    borderColor: '#FDBA74',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
    marginBottom: 10,
  },
  badgePillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#EA580C',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1C1917',
    textAlign: 'center',
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  message: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#57534E',
    textAlign: 'center',
    marginBottom: 16,
  },

  benefitsBox: {
    width: '100%',
    backgroundColor: '#FBF9F5',
    borderRadius: 14,
    padding: 12,
    gap: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#F5F5F4',
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#44403C',
    flex: 1,
  },

  actionsContainer: {
    width: '100%',
    gap: 8,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EA580C',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 8,
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#D6D3D1',
    paddingVertical: 12,
    borderRadius: 16,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#44403C',
  },
  dismissBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    marginTop: 2,
  },
  dismissBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A8A29E',
  },
});
