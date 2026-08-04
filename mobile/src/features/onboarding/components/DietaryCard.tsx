import React, { useRef } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  Animated,
  View,
} from 'react-native';
import { theme } from '../../../constants/theme';
import { CheckIcon } from '../../../components/common/VectorIcons';

interface DietaryCardProps {
  id: string;
  title: string;
  icon: React.ReactNode;
  selected: boolean;
  onSelect: () => void;
  onLongPressDetail: () => void;
}

export const DietaryCard: React.FC<DietaryCardProps> = ({
  id,
  title,
  icon,
  selected,
  onSelect,
  onLongPressDetail,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const translateYAnim = useRef(new Animated.Value(0)).current;
  const wobbleRotateAnim = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    Animated.parallel([
      Animated.timing(scaleAnim, { toValue: 0.94, duration: 80, useNativeDriver: true }),
      Animated.timing(translateYAnim, { toValue: 3, duration: 80, useNativeDriver: true }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      Animated.spring(translateYAnim, { toValue: 0, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();
  };

  const handleLongPress = () => {
    // Efeito tátil de balanço/arraste ao segurar
    Animated.sequence([
      Animated.timing(wobbleRotateAnim, { toValue: 1, duration: 90, useNativeDriver: true }),
      Animated.timing(wobbleRotateAnim, { toValue: -1, duration: 90, useNativeDriver: true }),
      Animated.timing(wobbleRotateAnim, { toValue: 1, duration: 90, useNativeDriver: true }),
      Animated.spring(wobbleRotateAnim, { toValue: 0, friction: 4, tension: 120, useNativeDriver: true }),
    ]).start();

    onLongPressDetail();
  };

  const cardRotate = wobbleRotateAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-6deg', '0deg', '6deg'],
  });

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onSelect}
      onLongPress={handleLongPress}
      delayLongPress={350}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.cardWrapper}
    >
      <Animated.View
        style={[
          styles.cardBody,
          selected ? styles.cardSelected : styles.cardUnselected,
          {
            transform: [
              { scale: scaleAnim },
              { translateY: translateYAnim },
              { rotate: cardRotate },
            ],
          },
        ]}
      >
        {/* CHECKMARK BADGE FIXO NO CANTO SUPERIOR DIREITO QUANDO SELECIONADO */}
        {selected && (
          <View style={styles.checkBadge}>
            <CheckIcon size={12} color={theme.colors.whiteChef} />
          </View>
        )}

        {/* TÍTULO DA DIETA/RESTRIÇÃO */}
        <Text
          style={[
            styles.cardTitle,
            selected ? styles.cardTitleSelected : styles.cardTitleUnselected,
          ]}
        >
          {title}
        </Text>

        {/* ADESIVO DE ÍCONE VETORIAL NO CANTO INFERIOR DIREITO (ESTILO REFERÊNCIA) */}
        <View style={styles.stickerIconContainer}>
          {icon}
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  cardWrapper: {
    width: '48%',
    marginBottom: theme.spacing.sm,
  },
  cardBody: {
    height: 104,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2.5,
    borderColor: theme.colors.blackContour,
    padding: theme.spacing.sm,
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
  },
  cardUnselected: {
    backgroundColor: theme.colors.whiteChef,
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  cardSelected: {
    backgroundColor: theme.colors.primary, // Amarelo Vivo Neo-Brutalism
    shadowColor: theme.colors.blackContour,
    shadowOffset: { width: 4.5, height: 4.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },

  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: theme.colors.blackContour,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },

  cardTitle: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.black,
    lineHeight: 18,
    maxWidth: '85%',
  },
  cardTitleUnselected: {
    color: theme.colors.blackContour,
  },
  cardTitleSelected: {
    color: theme.colors.blackContour,
  },

  stickerIconContainer: {
    alignSelf: 'flex-end',
    marginBottom: -2,
    marginRight: -2,
  },
});

export default DietaryCard;
