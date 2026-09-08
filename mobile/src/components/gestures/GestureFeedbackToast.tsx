import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import type { GestureType } from '../../services/mediapipe/types';
import {
  HandGestureIcon,
  ArrowRightIcon,
  PlayIcon,
} from '../common/VectorIcons';

interface GestureFeedbackToastProps {
  gesture: GestureType | null;
  timestamp: number;
}

export const GestureFeedbackToast: React.FC<GestureFeedbackToastProps> = ({
  gesture,
  timestamp,
}) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-30)).current;
  const scale = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    if (!gesture || timestamp === 0) return;

    // Resetar valores
    opacity.setValue(0);
    translateY.setValue(-30);
    scale.setValue(0.9);

    // Animação de entrada fluida
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        friction: 5,
        tension: 100,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 5,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();

    // Fade out após 1.4s
    const timeout = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }, 1400);

    return () => clearTimeout(timeout);
  }, [gesture, timestamp]);

  if (!gesture || timestamp === 0) {
    return null;
  }

  let label = '';
  let subLabel = '';
  let bgColor = '#FED74C';
  let IconComponent: React.ReactNode = null;

  if (gesture === 'THUMBS_UP' || gesture === 'SWIPE_RIGHT') {
    label = 'Avançando Passo';
    subLabel = 'Gesto: Joinha (Thumbs Up) 👍';
    bgColor = '#86EFAC'; // Verde vibrante
    IconComponent = <ArrowRightIcon size={20} color="#0C0A09" />;
  } else if (gesture === 'THUMBS_DOWN' || gesture === 'SWIPE_LEFT') {
    label = 'Voltando Passo';
    subLabel = 'Gesto: Deslike (Thumbs Down) 👎';
    bgColor = '#FED74C'; // Amarelo vibrante
    IconComponent = (
      <View style={{ transform: [{ rotate: '180deg' }] }}>
        <ArrowRightIcon size={20} color="#0C0A09" />
      </View>
    );
  } else if (gesture === 'OPEN_PALM') {
    label = 'Timer Alternado';
    subLabel = 'Gesto: Palma Aberta ✋';
    bgColor = '#FDBA74'; // Laranja claro
    IconComponent = <HandGestureIcon size={20} color="#0C0A09" />;
  }

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.container,
        {
          opacity,
          transform: [{ translateY }, { scale }],
        },
      ]}
    >
      <View style={[styles.card, { backgroundColor: bgColor }]}>
        <View style={styles.iconCircle}>{IconComponent}</View>
        <View style={styles.textContainer}>
          <Text style={styles.titleText}>{label}</Text>
          <Text style={styles.subText}>{subLabel}</Text>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 70,
    left: 20,
    right: 20,
    zIndex: 9999,
    alignItems: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
    gap: 12,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flexShrink: 1,
  },
  titleText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0C0A09',
    letterSpacing: -0.2,
  },
  subText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1C1917',
    marginTop: 1,
  },
});

export default GestureFeedbackToast;
