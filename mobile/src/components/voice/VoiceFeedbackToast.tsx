import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import type { VoiceCommandMatch } from '../../services/voice/types';
import {
  MicrophoneIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
  RotateCcwIcon,
  PlayIcon,
  ShoppingBagIcon,
  CheckIcon,
  HelpCircleIcon,
} from '../common/VectorIcons';

interface VoiceFeedbackToastProps {
  command: VoiceCommandMatch | null;
  timestamp: number;
}

export const VoiceFeedbackToast: React.FC<VoiceFeedbackToastProps> = ({
  command,
  timestamp,
}) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-30)).current;
  const scale = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    if (!command || timestamp === 0 || command.type === 'UNKNOWN') return;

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

    // Fade out após 1.6s
    const timeout = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }, 1600);

    return () => clearTimeout(timeout);
  }, [command, timestamp, opacity, translateY, scale]);

  if (!command || command.type === 'UNKNOWN') {
    return null;
  }

  let title = 'Comando Reconhecido';
  let desc = `"${command.transcript}"`;
  let bgColor = '#FED74C';
  let IconComponent = <MicrophoneIcon size={20} color="#0C0A09" />;

  switch (command.type) {
    case 'NEXT_STEP':
      title = 'Avançando Passo';
      desc = `Voz: "${command.transcript}"`;
      bgColor = '#86EFAC';
      IconComponent = <ArrowRightIcon size={20} color="#0C0A09" />;
      break;
    case 'PREV_STEP':
      title = 'Voltando Passo';
      desc = `Voz: "${command.transcript}"`;
      bgColor = '#FED74C';
      IconComponent = <ArrowLeftIcon size={20} color="#0C0A09" />;
      break;
    case 'REPEAT_STEP':
      title = 'Lendo Instrução Novamente';
      desc = `Voz: "${command.transcript}"`;
      bgColor = '#93C5FD';
      IconComponent = <RotateCcwIcon size={20} color="#0C0A09" />;
      break;
    case 'TOGGLE_TIMER':
    case 'START_TIMER':
    case 'PAUSE_TIMER':
      title = 'Timer de Cozimento';
      desc = `Voz: "${command.transcript}"`;
      bgColor = '#FDBA74';
      IconComponent = <PlayIcon size={20} color="#0C0A09" />;
      break;
    case 'READ_INGREDIENTS':
      title = 'Ingredientes da Receita';
      desc = `Voz: "${command.transcript}"`;
      bgColor = '#E9D5FF';
      IconComponent = <ShoppingBagIcon size={20} color="#0C0A09" />;
      break;
    case 'FINISH_RECIPE':
      title = 'Finalizando Preparo!';
      desc = `Voz: "${command.transcript}"`;
      bgColor = '#86EFAC';
      IconComponent = <CheckIcon size={20} color="#0C0A09" />;
      break;
    case 'HELP':
      title = 'Comandos de Voz';
      desc = `Voz: "${command.transcript}"`;
      bgColor = '#FED74C';
      IconComponent = <HelpCircleIcon size={20} color="#0C0A09" />;
      break;
  }

  return (
    <Animated.View
      style={[
        styles.toastContainer,
        {
          opacity,
          transform: [{ translateY }, { scale }],
        },
      ]}
      pointerEvents="none"
    >
      <View style={[styles.toastCard, { backgroundColor: bgColor }]}>
        <View style={styles.iconCircle}>{IconComponent}</View>
        <View style={styles.textContainer}>
          <Text style={styles.toastTitle}>{title}</Text>
          <Text style={styles.toastSubtitle} numberOfLines={1}>
            {desc}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
    zIndex: 9999,
    alignItems: 'center',
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
    maxWidth: '92%',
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
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  toastTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0C0A09',
    letterSpacing: 0.2,
  },
  toastSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1C1917',
    marginTop: 1,
  },
});

export default VoiceFeedbackToast;
