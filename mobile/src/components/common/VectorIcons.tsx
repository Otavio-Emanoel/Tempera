import React from 'react';
import { View, StyleSheet } from 'react-native';

interface IconProps {
  size?: number;
  color?: string;
}

// 1. Ícone de Leite (Lactose)
export const MilkIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.65,
        height: size * 0.75,
        borderWidth: 2,
        borderColor: color,
        borderTopLeftRadius: 4,
        borderTopRightRadius: 4,
        borderBottomLeftRadius: 3,
        borderBottomRightRadius: 3,
        justifyContent: 'flex-start',
        alignItems: 'center',
        paddingTop: 2,
      }}
    >
      <View style={{ width: size * 0.35, height: 2, backgroundColor: color, marginBottom: 2 }} />
      <View style={{ width: size * 0.45, height: 1.5, backgroundColor: color }} />
    </View>
  </View>
);

// 2. Ícone de Trigo/Grão (Glúten / Celíaco)
export const WheatIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: 2, height: size * 0.8, backgroundColor: color }} />
    <View
      style={{
        position: 'absolute',
        top: 3,
        width: 10,
        height: 6,
        borderWidth: 2,
        borderColor: color,
        borderRadius: 4,
      }}
    />
    <View
      style={{
        position: 'absolute',
        top: 8,
        width: 12,
        height: 6,
        borderWidth: 2,
        borderColor: color,
        borderRadius: 4,
      }}
    />
  </View>
);

// 3. Ícone de Folha (Vegano / Vegetariano)
export const LeafIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.65,
        height: size * 0.75,
        borderWidth: 2,
        borderColor: color,
        borderTopLeftRadius: size * 0.6,
        borderBottomRightRadius: size * 0.6,
        transform: [{ rotate: '-15deg' }],
      }}
    >
      <View
        style={{
          width: 1.5,
          height: size * 0.5,
          backgroundColor: color,
          position: 'absolute',
          bottom: 2,
          left: 4,
        }}
      />
    </View>
  </View>
);

// 4. Ícone de Gota de Glicose (Diabetes)
export const DropIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.6,
        height: size * 0.7,
        borderWidth: 2,
        borderColor: color,
        borderTopLeftRadius: 0,
        borderTopRightRadius: size * 0.4,
        borderBottomLeftRadius: size * 0.4,
        borderBottomRightRadius: size * 0.4,
        transform: [{ rotate: '-45deg' }],
      }}
    />
  </View>
);

// 5. Ícone de Pulso Cardíaco (Hipertensão)
export const HeartPulseIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.75,
        height: size * 0.6,
        borderWidth: 2,
        borderColor: color,
        borderRadius: size * 0.3,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <View style={{ width: size * 0.4, height: 2, backgroundColor: color }} />
    </View>
  </View>
);

// 6. Ícone de Alerta / Escudo (Alergias)
export const ShieldAlertIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.65,
        height: size * 0.75,
        borderWidth: 2,
        borderColor: color,
        borderTopLeftRadius: 4,
        borderTopRightRadius: 4,
        borderBottomLeftRadius: size * 0.3,
        borderBottomRightRadius: size * 0.3,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ width: 2, height: 6, backgroundColor: color, marginBottom: 1 }} />
      <View style={{ width: 2, height: 2, backgroundColor: color, borderRadius: 1 }} />
    </View>
  </View>
);

// 7. Ícone de Crocante (Textura Crocante / Crunch)
export const CrunchIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.55,
        height: size * 0.55,
        borderWidth: 2,
        borderColor: color,
        transform: [{ rotate: '45deg' }],
      }}
    />
  </View>
);

// 8. Ícone de Tigela e Colher (Textura Pastosa / Purê)
export const BowlIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.7,
        height: size * 0.4,
        borderWidth: 2,
        borderColor: color,
        borderBottomLeftRadius: size * 0.35,
        borderBottomRightRadius: size * 0.35,
      }}
    />
  </View>
);

// 9. Ícone de Onda Líquida (Textura Líquida / Suave)
export const WaveIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: size * 0.7, height: 2.5, backgroundColor: color, borderRadius: 1, marginBottom: 3 }} />
    <View style={{ width: size * 0.5, height: 2.5, backgroundColor: color, borderRadius: 1 }} />
  </View>
);

// 10. Ícone Proibido
export const BanIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.7,
        height: size * 0.7,
        borderRadius: size * 0.35,
        borderWidth: 2,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: size * 0.6,
          height: 2,
          backgroundColor: color,
          transform: [{ rotate: '-45deg' }],
        }}
      />
    </View>
  </View>
);

// 11. Ícone Checkmark
export const CheckIcon: React.FC<IconProps> = ({ size = 16, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: 10,
        height: 6,
        borderLeftWidth: 2.5,
        borderBottomWidth: 2.5,
        borderColor: color,
        transform: [{ rotate: '-45deg' }],
        marginTop: -2,
      }}
    />
  </View>
);

// 12. Ícone de Câmera
export const CameraIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.75,
        height: size * 0.55,
        borderWidth: 2,
        borderColor: color,
        borderRadius: 4,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: size * 0.28,
          height: size * 0.28,
          borderRadius: size * 0.14,
          borderWidth: 1.5,
          borderColor: color,
        }}
      />
    </View>
    <View
      style={{
        position: 'absolute',
        top: 2,
        width: size * 0.25,
        height: 3,
        backgroundColor: color,
        borderTopLeftRadius: 2,
        borderTopRightRadius: 2,
      }}
    />
  </View>
);

// 13. Ícone de Microfone
export const MicrophoneIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.35,
        height: size * 0.5,
        borderWidth: 2,
        borderColor: color,
        borderRadius: size * 0.18,
        backgroundColor: 'transparent',
      }}
    />
    <View
      style={{
        position: 'absolute',
        bottom: 3,
        width: size * 0.5,
        height: size * 0.3,
        borderBottomWidth: 2,
        borderLeftWidth: 2,
        borderRightWidth: 2,
        borderColor: color,
        borderBottomLeftRadius: size * 0.25,
        borderBottomRightRadius: size * 0.25,
      }}
    />
    <View
      style={{
        position: 'absolute',
        bottom: 0,
        width: 2,
        height: 4,
        backgroundColor: color,
      }}
    />
  </View>
);

// 14. Ícone de Mão / Gesto
export const HandGestureIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.6,
        height: size * 0.7,
        borderWidth: 2,
        borderColor: color,
        borderRadius: size * 0.25,
        alignItems: 'center',
        justifyContent: 'flex-end',
        paddingBottom: 2,
      }}
    >
      <View style={{ width: size * 0.3, height: 2, backgroundColor: color }} />
    </View>
  </View>
);

// 15. Ícone Casa (Home)
export const HomeIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => {
  const roofWidth = Math.round(size * 0.82);
  const wallWidth = Math.round(size * 0.58);
  const wallHeight = Math.round(size * 0.42);
  const stroke = 1.8;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Telhado triangular */}
      <View
        style={{
          width: 0,
          height: 0,
          borderLeftWidth: roofWidth / 2,
          borderRightWidth: roofWidth / 2,
          borderBottomWidth: Math.round(size * 0.36),
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderBottomColor: color,
        }}
      />
      {/* Paredes da casa com abertura da porta */}
      <View
        style={{
          width: wallWidth,
          height: wallHeight,
          borderWidth: stroke,
          borderTopWidth: 0,
          borderColor: color,
          borderBottomLeftRadius: 2,
          borderBottomRightRadius: 2,
          alignItems: 'center',
          justifyContent: 'flex-end',
        }}
      >
        <View
          style={{
            width: Math.round(wallWidth * 0.38),
            height: Math.round(wallHeight * 0.62),
            borderWidth: stroke,
            borderBottomWidth: 0,
            borderColor: color,
            borderTopLeftRadius: 2,
            borderTopRightRadius: 2,
          }}
        />
      </View>
    </View>
  );
};

// 16. Ícone Brilho / IA (Sparkles)
export const SparklesIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => {
  const mainSize = Math.round(size * 0.68);
  const smallSize = Math.round(size * 0.34);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Estrela principal radiante */}
      <View style={{ width: mainSize, height: mainSize, alignItems: 'center', justifyContent: 'center' }}>
        <View
          style={{
            position: 'absolute',
            width: mainSize * 0.5,
            height: mainSize * 0.5,
            backgroundColor: color,
            transform: [{ rotate: '45deg' }],
            borderRadius: 2,
          }}
        />
        <View
          style={{
            position: 'absolute',
            width: mainSize * 0.88,
            height: 2,
            backgroundColor: color,
            borderRadius: 1,
          }}
        />
        <View
          style={{
            position: 'absolute',
            height: mainSize * 0.88,
            width: 2,
            backgroundColor: color,
            borderRadius: 1,
          }}
        />
      </View>

      {/* Brilho auxiliar superior direito */}
      <View
        style={{
          position: 'absolute',
          top: 1,
          right: 1,
          width: smallSize,
          height: smallSize,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            position: 'absolute',
            width: smallSize * 0.45,
            height: smallSize * 0.45,
            backgroundColor: color,
            transform: [{ rotate: '45deg' }],
            borderRadius: 1,
          }}
        />
        <View style={{ position: 'absolute', width: smallSize * 0.8, height: 1.5, backgroundColor: color, borderRadius: 1 }} />
        <View style={{ position: 'absolute', height: smallSize * 0.8, width: 1.5, backgroundColor: color, borderRadius: 1 }} />
      </View>
    </View>
  );
};

// 17. Ícone Usuário (Perfil)
export const UserIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => {
  const stroke = 1.8;
  const headSize = Math.round(size * 0.38);
  const bodyWidth = Math.round(size * 0.66);
  const bodyHeight = Math.round(size * 0.32);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: headSize,
          height: headSize,
          borderRadius: headSize / 2,
          borderWidth: stroke,
          borderColor: color,
          marginBottom: 2,
        }}
      />
      <View
        style={{
          width: bodyWidth,
          height: bodyHeight,
          borderWidth: stroke,
          borderBottomWidth: 0,
          borderColor: color,
          borderTopLeftRadius: bodyWidth * 0.45,
          borderTopRightRadius: bodyWidth * 0.45,
        }}
      />
    </View>
  );
};

// 18. Ícone Busca (Lupa)
export const SearchIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.55,
        height: size * 0.55,
        borderRadius: size * 0.275,
        borderWidth: 2,
        borderColor: color,
      }}
    />
    <View
      style={{
        position: 'absolute',
        bottom: 2,
        right: 2,
        width: size * 0.3,
        height: 2.5,
        backgroundColor: color,
        transform: [{ rotate: '45deg' }],
      }}
    />
  </View>
);

// 19. Ícone Estrela (Avaliação)
export const StarIcon: React.FC<IconProps> = ({ size = 20, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.5,
        height: size * 0.5,
        backgroundColor: color,
        transform: [{ rotate: '45deg' }],
      }}
    />
  </View>
);

// 20. Ícone Relógio (Tempo)
export const ClockIcon: React.FC<IconProps> = ({ size = 20, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.75,
        height: size * 0.75,
        borderRadius: size * 0.375,
        borderWidth: 2,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ width: 1.5, height: size * 0.25, backgroundColor: color, position: 'absolute', top: 3 }} />
      <View style={{ width: size * 0.2, height: 1.5, backgroundColor: color, position: 'absolute', right: 3 }} />
    </View>
  </View>
);

// 21. Ícone Fogo (Anti-inflamatório / Quente)
export const FlameIcon: React.FC<IconProps> = ({ size = 20, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.5,
        height: size * 0.65,
        borderWidth: 2,
        borderColor: color,
        borderTopLeftRadius: size * 0.4,
        borderTopRightRadius: size * 0.1,
        borderBottomLeftRadius: size * 0.3,
        borderBottomRightRadius: size * 0.3,
      }}
    />
  </View>
);

// 22. Ícone Fechar (Close X)
export const CloseIcon: React.FC<IconProps> = ({ size = 18, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: size * 0.7, height: 2, backgroundColor: color, transform: [{ rotate: '45deg' }], position: 'absolute' }} />
    <View style={{ width: size * 0.7, height: 2, backgroundColor: color, transform: [{ rotate: '-45deg' }], position: 'absolute' }} />
  </View>
);

// 23. Ícone Seta Direita
export const ArrowRightIcon: React.FC<IconProps> = ({ size = 18, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: size * 0.6, height: 2, backgroundColor: color }} />
    <View style={{ width: 6, height: 6, borderTopWidth: 2, borderRightWidth: 2, borderColor: color, transform: [{ rotate: '45deg' }], position: 'absolute', right: 2 }} />
  </View>
);

// 24. Ícone Chapéu de Chef (Cozinheiro)
export const ChefHatIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: size * 0.7, height: size * 0.35, borderWidth: 2, borderColor: color, borderTopLeftRadius: 8, borderTopRightRadius: 8 }} />
    <View style={{ width: size * 0.55, height: size * 0.2, borderWidth: 2, borderTopWidth: 0, borderColor: color }} />
  </View>
);

// 25. Ícone Troféu (Conquistas)
export const TrophyIcon: React.FC<IconProps> = ({ size = 20, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: size * 0.6, height: size * 0.45, borderWidth: 2, borderColor: color, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 }} />
    <View style={{ width: size * 0.2, height: size * 0.2, borderWidth: 2, borderTopWidth: 0, borderColor: color }} />
    <View style={{ width: size * 0.5, height: 2.5, backgroundColor: color }} />
  </View>
);

// 26. Ícone Cadeado (Lock)
export const LockIcon: React.FC<IconProps> = ({ size = 18, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: size * 0.4, height: size * 0.3, borderWidth: 1.8, borderColor: color, borderTopLeftRadius: 6, borderTopRightRadius: 6, marginBottom: -2 }} />
    <View style={{ width: size * 0.65, height: size * 0.45, borderWidth: 2, borderColor: color, borderRadius: 4 }} />
  </View>
);

// 27. Ícone Sair (Logout)
export const LogOutIcon: React.FC<IconProps> = ({ size = 18, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: size * 0.45, height: size * 0.65, borderWidth: 2, borderRightWidth: 0, borderColor: color, position: 'absolute', left: 2 }} />
    <View style={{ width: size * 0.5, height: 2, backgroundColor: color, position: 'absolute', right: 2 }} />
  </View>
);

// 28. Ícone Play (Vídeo)
export const PlayIcon: React.FC<IconProps> = ({ size = 20, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: 0,
        height: 0,
        borderTopWidth: size * 0.35,
        borderBottomWidth: size * 0.35,
        borderLeftWidth: size * 0.55,
        borderTopColor: 'transparent',
        borderBottomColor: 'transparent',
        borderLeftColor: color,
        marginLeft: 3,
      }}
    />
  </View>
);

// 28b. Ícone Pause (Vídeo)
export const PauseIcon: React.FC<IconProps> = ({ size = 20, color = '#0C0A09' }) => {
  const barWidth = Math.max(2.5, size * 0.2);
  const barHeight = size * 0.62;
  const gap = Math.max(2.5, size * 0.16);
  return (
    <View
      style={{
        width: size,
        height: size,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap,
      }}
    >
      <View
        style={{
          width: barWidth,
          height: barHeight,
          borderRadius: 1.5,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          width: barWidth,
          height: barHeight,
          borderRadius: 1.5,
          backgroundColor: color,
        }}
      />
    </View>
  );
};

// 29. Ícone de Colher de Cozinha / Receita (Cooking Spoon)
export const CookingSpoonIcon: React.FC<IconProps> = ({ size = 24, color = '#0C0A09' }) => (
  <View
    style={{
      width: size,
      height: size,
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    {/* Concha da Colher (Oval de topo) */}
    <View
      style={{
        width: size * 0.44,
        height: size * 0.48,
        borderWidth: 2,
        borderColor: color,
        borderRadius: size * 0.22,
        backgroundColor: '#F59E0B',
        marginBottom: -size * 0.08,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2,
      }}
    >
      <View
        style={{
          width: size * 0.18,
          height: size * 0.24,
          borderRightWidth: 1.8,
          borderColor: color,
          borderRadius: size * 0.09,
          opacity: 0.5,
        }}
      />
    </View>

    {/* Cabo da Colher de Madeira */}
    <View
      style={{
        width: size * 0.15,
        height: size * 0.52,
        backgroundColor: '#D97706',
        borderWidth: 2,
        borderColor: color,
        borderTopWidth: 0,
        borderBottomLeftRadius: 3,
        borderBottomRightRadius: 3,
        zIndex: 1,
      }}
    />
  </View>
);

export const DiabetesStickerIcon: React.FC<IconProps> = ({ size = 36, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.6,
        height: size * 0.7,
        backgroundColor: '#FF6B6B',
        borderWidth: 2.5,
        borderColor: color,
        borderTopLeftRadius: 0,
        borderTopRightRadius: size * 0.35,
        borderBottomLeftRadius: size * 0.35,
        borderBottomRightRadius: size * 0.35,
        transform: [{ rotate: '-45deg' }],
        position: 'absolute',
      }}
    />
    <View
      style={{
        position: 'absolute',
        bottom: 2,
        right: 2,
        width: size * 0.38,
        height: size * 0.38,
        backgroundColor: '#FFFFFF',
        borderWidth: 2,
        borderColor: color,
        borderRadius: 4,
        transform: [{ rotate: '12deg' }],
      }}
    />
  </View>
);

export const FodmapStickerIcon: React.FC<IconProps> = ({ size = 36, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.75,
        height: size * 0.6,
        backgroundColor: '#E0F2FE',
        borderWidth: 2.5,
        borderColor: color,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ width: size * 0.45, height: 3, backgroundColor: '#0284C7', borderRadius: 2, marginBottom: 3 }} />
      <View style={{ width: size * 0.35, height: 3, backgroundColor: '#0284C7', borderRadius: 2 }} />
    </View>
  </View>
);

export const AntiInflammatoryStickerIcon: React.FC<IconProps> = ({ size = 36, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.6,
        height: size * 0.75,
        backgroundColor: '#FF8A00',
        borderWidth: 2.5,
        borderColor: color,
        borderTopLeftRadius: size * 0.5,
        borderTopRightRadius: size * 0.1,
        borderBottomLeftRadius: size * 0.4,
        borderBottomRightRadius: size * 0.4,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: size * 0.3,
          height: size * 0.4,
          backgroundColor: '#FFD600',
          borderWidth: 1.5,
          borderColor: color,
          borderTopLeftRadius: size * 0.3,
          borderTopRightRadius: size * 0.1,
          borderBottomLeftRadius: size * 0.2,
          borderBottomRightRadius: size * 0.2,
          marginTop: 4,
        }}
      />
    </View>
  </View>
);

export const MindBrainStickerIcon: React.FC<IconProps> = ({ size = 36, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.75,
        height: size * 0.7,
        backgroundColor: '#FFE566',
        borderWidth: 2.5,
        borderColor: color,
        borderRadius: size * 0.35,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ width: size * 0.4, height: size * 0.3, borderWidth: 1.5, borderColor: color, borderRadius: 6 }} />
    </View>
  </View>
);

export const DashHeartStickerIcon: React.FC<IconProps> = ({ size = 36, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.7,
        height: size * 0.7,
        backgroundColor: '#E8D5FF',
        borderWidth: 2.5,
        borderColor: color,
        borderRadius: size * 0.35,
        transform: [{ rotate: '-45deg' }],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ width: size * 0.35, height: 3, backgroundColor: '#9333EA', transform: [{ rotate: '45deg' }] }} />
    </View>
  </View>
);

export const OkHandStickerIcon: React.FC<IconProps> = ({ size = 36, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.7,
        height: size * 0.75,
        backgroundColor: '#BBF7D0',
        borderWidth: 2.5,
        borderColor: color,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ width: size * 0.3, height: 4, backgroundColor: color, borderRadius: 2, marginBottom: 2 }} />
      <View style={{ width: size * 0.2, height: 4, backgroundColor: color, borderRadius: 2 }} />
    </View>
  </View>
);

export const InfoCircleIcon: React.FC<IconProps> = ({ size = 18, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1.8, borderColor: color, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: 2, height: size * 0.35, backgroundColor: color, marginTop: 1 }} />
    <View style={{ width: 2.5, height: 2.5, borderRadius: 1.25, backgroundColor: color, position: 'absolute', top: 2 }} />
  </View>
);

// 36. Ícone de Calendário (Planejador Semanal)
export const CalendarIcon: React.FC<IconProps> = ({ size = 20, color = '#0C0A09' }) => {
  const width = Math.round(size * 0.84);
  const height = Math.round(size * 0.78);
  const stroke = 1.8;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Pinos superiores */}
      <View
        style={{
          width: width * 0.65,
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: -3,
          zIndex: 2,
        }}
      >
        <View style={{ width: stroke, height: 4, backgroundColor: color, borderRadius: 1 }} />
        <View style={{ width: stroke, height: 4, backgroundColor: color, borderRadius: 1 }} />
      </View>

      {/* Calendário */}
      <View
        style={{
          width,
          height,
          borderWidth: stroke,
          borderColor: color,
          borderRadius: 4,
          overflow: 'hidden',
          paddingTop: 3,
          alignItems: 'center',
        }}
      >
        <View style={{ width: '100%', height: stroke, backgroundColor: color, marginBottom: 2.5 }} />
        <View style={{ flexDirection: 'row', gap: 2.5, marginTop: 1 }}>
          <View style={{ width: 2.5, height: 2.5, backgroundColor: color, borderRadius: 1 }} />
          <View style={{ width: 2.5, height: 2.5, backgroundColor: color, borderRadius: 1 }} />
          <View style={{ width: 2.5, height: 2.5, backgroundColor: color, borderRadius: 1 }} />
        </View>
      </View>
    </View>
  );
};

// 37. Ícone de Carrinho de Compras (Lista de Compras)
export const ShoppingCartIcon: React.FC<IconProps> = ({ size = 20, color = '#0C0A09' }) => {
  const stroke = 1.8;
  const wheelSize = Math.max(3.5, Math.round(size * 0.16));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size * 0.9, height: size * 0.78, position: 'relative' }}>
        {/* Pega / Manípulo superior esquerdo */}
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: Math.round(size * 0.2),
            height: stroke,
            backgroundColor: color,
            borderRadius: 1,
          }}
        />

        {/* Haste inclinada conectando o puxador ao chassi */}
        <View
          style={{
            position: 'absolute',
            top: 1,
            left: Math.round(size * 0.14),
            width: stroke,
            height: Math.round(size * 0.44),
            backgroundColor: color,
            borderRadius: 1,
            transform: [{ rotate: '-24deg' }],
          }}
        />

        {/* Cesto principal de compras */}
        <View
          style={{
            position: 'absolute',
            top: 2,
            left: Math.round(size * 0.22),
            width: Math.round(size * 0.65),
            height: Math.round(size * 0.44),
            borderWidth: stroke,
            borderColor: color,
            borderBottomLeftRadius: 4,
            borderBottomRightRadius: 3,
            borderTopRightRadius: 2,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          {/* Grade interna do cesto */}
          <View
            style={{
              width: '100%',
              height: 1,
              backgroundColor: color,
              opacity: 0.45,
            }}
          />
        </View>

        {/* Chassi inferior horizontal de sustentação */}
        <View
          style={{
            position: 'absolute',
            bottom: wheelSize + 1,
            left: Math.round(size * 0.2),
            width: Math.round(size * 0.65),
            height: stroke,
            backgroundColor: color,
            borderRadius: 1,
          }}
        />

        {/* Rodas do carrinho */}
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: Math.round(size * 0.3),
            width: wheelSize,
            height: wheelSize,
            borderRadius: wheelSize / 2,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            right: Math.round(size * 0.06),
            width: wheelSize,
            height: wheelSize,
            borderRadius: wheelSize / 2,
            backgroundColor: color,
          }}
        />
      </View>
    </View>
  );
};

// 38. Ícone de Mais / Adicionar
export const PlusIcon: React.FC<IconProps> = ({ size = 18, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: size * 0.75, height: 2.5, backgroundColor: color, borderRadius: 1 }} />
    <View style={{ position: 'absolute', width: 2.5, height: size * 0.75, backgroundColor: color, borderRadius: 1 }} />
  </View>
);

// 39. Ícone de Lixeira / Excluir
export const TrashIcon: React.FC<IconProps> = ({ size = 18, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: size * 0.8, height: 2, backgroundColor: color, marginBottom: 2 }} />
    <View
      style={{
        width: size * 0.6,
        height: size * 0.6,
        borderWidth: 1.8,
        borderColor: color,
        borderTopWidth: 0,
        borderBottomLeftRadius: 3,
        borderBottomRightRadius: 3,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ width: 1.5, height: size * 0.35, backgroundColor: color }} />
    </View>
  </View>
);

// 40. Ícone de Coroa (Assinatura / Chef)
export const CrownIcon: React.FC<IconProps> = ({ size = 20, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.85,
        height: size * 0.55,
        borderWidth: 2,
        borderColor: color,
        borderBottomLeftRadius: 3,
        borderBottomRightRadius: 3,
        backgroundColor: '#FED74C',
      }}
    />
  </View>
);

// 41. Ícone de Atualizar / Recarregar
export const RefreshIcon: React.FC<IconProps> = ({ size = 18, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: color, borderTopColor: 'transparent', alignItems: 'center', justifyContent: 'center' }} />
);

// 42. Ícone de Geladeira (AiFridgeTab / Geladeira Inteligente)
export const FridgeIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => {
  const width = Math.round(size * 0.65);
  const height = Math.round(size * 0.84);
  const stroke = 1.9;
  const dividerTop = Math.round(height * 0.32);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Gabinete principal da geladeira */}
      <View
        style={{
          width,
          height,
          borderWidth: stroke,
          borderColor: color,
          borderRadius: 4,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Divisória entre freezer e refrigerador */}
        <View
          style={{
            position: 'absolute',
            top: dividerTop,
            left: 0,
            right: 0,
            height: stroke,
            backgroundColor: color,
          }}
        />

        {/* Puxador da porta superior (congelador) */}
        <View
          style={{
            position: 'absolute',
            top: Math.round(dividerTop * 0.28),
            left: 2.5,
            width: stroke,
            height: Math.round(dividerTop * 0.45),
            backgroundColor: color,
            borderRadius: 1,
          }}
        />

        {/* Puxador da porta inferior (refrigerador) */}
        <View
          style={{
            position: 'absolute',
            top: dividerTop + stroke + 3,
            left: 2.5,
            width: stroke,
            height: Math.round((height - dividerTop) * 0.42),
            backgroundColor: color,
            borderRadius: 1,
          }}
        />
      </View>

      {/* Pés da geladeira */}
      <View
        style={{
          width: width - 3,
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginTop: -0.5,
        }}
      >
        <View
          style={{
            width: 2.5,
            height: 2,
            backgroundColor: color,
            borderBottomLeftRadius: 1,
            borderBottomRightRadius: 1,
          }}
        />
        <View
          style={{
            width: 2.5,
            height: 2,
            backgroundColor: color,
            borderBottomLeftRadius: 1,
            borderBottomRightRadius: 1,
          }}
        />
      </View>
    </View>
  );
};

// 39. Ícone de Microfone Silenciado (MicrophoneOff)
export const MicrophoneOffIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    {/* Corpo do microfone */}
    <View
      style={{
        width: size * 0.38,
        height: size * 0.52,
        borderWidth: 2,
        borderColor: color,
        borderRadius: size * 0.2,
      }}
    />
    {/* Suporte em U */}
    <View
      style={{
        position: 'absolute',
        top: size * 0.2,
        width: size * 0.62,
        height: size * 0.45,
        borderBottomWidth: 2,
        borderLeftWidth: 2,
        borderRightWidth: 2,
        borderColor: color,
        borderBottomLeftRadius: size * 0.3,
        borderBottomRightRadius: size * 0.3,
      }}
    />
    {/* Haste inferior */}
    <View
      style={{
        position: 'absolute',
        bottom: 2,
        width: 2,
        height: size * 0.25,
        backgroundColor: color,
      }}
    />
    {/* Traço de mudo diagonal */}
    <View
      style={{
        position: 'absolute',
        width: size * 0.85,
        height: 2,
        backgroundColor: '#EF4444',
        transform: [{ rotate: '-45deg' }],
      }}
    />
  </View>
);

// 40. Ícone de Volume Alto / Alto-Falante com 3 Ondas Sonoras (VolumeUp)
export const VolumeUpIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' }}>
    {/* Base retangular do alto-falante */}
    <View
      style={{
        width: size * 0.18,
        height: size * 0.32,
        backgroundColor: color,
        borderTopLeftRadius: 1.5,
        borderBottomLeftRadius: 1.5,
      }}
    />
    {/* Cone triangular do alto-falante */}
    <View
      style={{
        width: 0,
        height: 0,
        borderTopWidth: size * 0.28,
        borderTopColor: 'transparent',
        borderBottomWidth: size * 0.28,
        borderBottomColor: 'transparent',
        borderRightWidth: size * 0.26,
        borderRightColor: color,
        marginLeft: -1,
      }}
    />
    {/* Onda Sonora 1 (Pequena) */}
    <View
      style={{
        width: size * 0.1,
        height: size * 0.36,
        borderRightWidth: 1.8,
        borderColor: color,
        borderRadius: size * 0.18,
        marginLeft: size * 0.08,
      }}
    />
    {/* Onda Sonora 2 (Média) */}
    <View
      style={{
        width: size * 0.11,
        height: size * 0.56,
        borderRightWidth: 1.8,
        borderColor: color,
        borderRadius: size * 0.28,
        marginLeft: size * 0.04,
      }}
    />
    {/* Onda Sonora 3 (Grande) */}
    <View
      style={{
        width: size * 0.12,
        height: size * 0.76,
        borderRightWidth: 1.8,
        borderColor: color,
        borderRadius: size * 0.38,
        marginLeft: size * 0.04,
      }}
    />
  </View>
);

// 41. Ícone de Volume Mudo (VolumeMute)
export const VolumeMuteIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View
        style={{
          width: size * 0.28,
          height: size * 0.38,
          backgroundColor: color,
          borderRadius: 2,
        }}
      />
      <View
        style={{
          width: 0,
          height: 0,
          borderTopWidth: size * 0.28,
          borderTopColor: 'transparent',
          borderBottomWidth: size * 0.28,
          borderBottomColor: 'transparent',
          borderRightWidth: size * 0.28,
          borderRightColor: color,
          marginLeft: -1,
        }}
      />
      <View style={{ marginLeft: 3, width: 8, height: 8, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 8, height: 1.5, backgroundColor: color, transform: [{ rotate: '45deg' }] }} />
        <View style={{ width: 8, height: 1.5, backgroundColor: color, transform: [{ rotate: '-45deg' }], position: 'absolute' }} />
      </View>
    </View>
  </View>
);

// 42. Ícone de Ajuda / Interrogação (HelpCircle)
export const HelpCircleIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => (
  <View
    style={{
      width: size,
      height: size,
      borderRadius: size / 2,
      borderWidth: 2,
      borderColor: color,
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <View style={{ width: 2, height: size * 0.25, backgroundColor: color, borderRadius: 1 }} />
    <View style={{ width: 2.5, height: 2.5, backgroundColor: color, borderRadius: 1.5, marginTop: 2 }} />
  </View>
);

// 43. Ícone de Seta para Esquerda (ArrowLeft)
export const ArrowLeftIcon: React.FC<IconProps> = ({ size = 18, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: size * 0.65, height: 2, backgroundColor: color }} />
    <View
      style={{
        position: 'absolute',
        left: size * 0.15,
        width: size * 0.35,
        height: size * 0.35,
        borderTopWidth: 2,
        borderLeftWidth: 2,
        borderColor: color,
        transform: [{ rotate: '-45deg' }],
      }}
    />
  </View>
);

// 44. Ícone de Repetir / Girar (RotateCcw)
export const RotateCcwIcon: React.FC<IconProps> = ({ size = 18, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.65,
        height: size * 0.65,
        borderRadius: (size * 0.65) / 2,
        borderWidth: 2,
        borderColor: color,
        borderTopColor: 'transparent',
      }}
    />
    <View
      style={{
        position: 'absolute',
        top: 2,
        left: size * 0.2,
        width: 0,
        height: 0,
        borderLeftWidth: 3,
        borderRightWidth: 3,
        borderBottomWidth: 5,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderBottomColor: color,
        transform: [{ rotate: '-45deg' }],
      }}
    />
  </View>
);

// 45. Ícone de Sacola / Ingredientes (ShoppingBag)
export const ShoppingBagIcon: React.FC<IconProps> = ({ size = 20, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.65,
        height: size * 0.55,
        borderWidth: 2,
        borderColor: color,
        borderRadius: 4,
        marginTop: size * 0.15,
      }}
    />
    <View
      style={{
        position: 'absolute',
        top: size * 0.08,
        width: size * 0.35,
        height: size * 0.3,
        borderWidth: 2,
        borderBottomWidth: 0,
        borderColor: color,
        borderTopLeftRadius: size * 0.2,
        borderTopRightRadius: size * 0.2,
      }}
    />
  </View>
);

// 47. Ícone de Olho / Visualizar (Eye)
export const EyeIcon: React.FC<IconProps> = ({ size = 20, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.85,
        height: size * 0.55,
        borderRadius: size * 0.3,
        borderWidth: 2,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: size * 0.26,
          height: size * 0.26,
          borderRadius: size * 0.13,
          backgroundColor: color,
        }}
      />
    </View>
  </View>
);

// 48. Ícone de Histórico (Clock with counter-clockwise circular notch)
export const HistoryIcon: React.FC<IconProps> = ({ size = 20, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View
      style={{
        width: size * 0.8,
        height: size * 0.8,
        borderRadius: (size * 0.8) / 2,
        borderWidth: 2,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: 2,
          height: size * 0.26,
          backgroundColor: color,
          position: 'absolute',
          top: size * 0.1,
          borderRadius: 1,
        }}
      />
      <View
        style={{
          width: size * 0.22,
          height: 2,
          backgroundColor: color,
          position: 'absolute',
          right: size * 0.12,
          borderRadius: 1,
        }}
      />
    </View>
    <View
      style={{
        position: 'absolute',
        top: 1,
        left: 2,
        width: 0,
        height: 0,
        borderLeftWidth: 3,
        borderRightWidth: 3,
        borderBottomWidth: 4,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderBottomColor: color,
        transform: [{ rotate: '-45deg' }],
      }}
    />
  </View>
);

// 52. Ícone de QR Code (PIX / Pagamentos)
export const QrCodeIcon: React.FC<IconProps> = ({ size = 22, color = '#0C0A09' }) => {
  const stroke = Math.max(1.5, Math.round(size * 0.08));
  return (
    <View style={{ width: size, height: size, padding: stroke, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', height: '42%' }}>
        <View style={{ width: '42%', height: '100%', borderWidth: stroke, borderColor: color, borderRadius: 2 }} />
        <View style={{ width: '42%', height: '100%', borderWidth: stroke, borderColor: color, borderRadius: 2 }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', height: '42%' }}>
        <View style={{ width: '42%', height: '100%', borderWidth: stroke, borderColor: color, borderRadius: 2 }} />
        <View style={{ width: '42%', height: '100%', backgroundColor: color, borderRadius: 1 }} />
      </View>
    </View>
  );
};

// 53. Ícone de Imagem / Galeria (Photo / Image Frame)
export const ImageIcon: React.FC<IconProps> = ({ size = 20, color = '#0C0A09' }) => {
  const stroke = Math.max(1.5, Math.round(size * 0.08));
  return (
    <View
      style={{
        width: size,
        height: size,
        borderWidth: stroke,
        borderColor: color,
        borderRadius: 4,
        overflow: 'hidden',
        position: 'relative',
        justifyContent: 'flex-end',
      }}
    >
      <View
        style={{
          position: 'absolute',
          top: size * 0.18,
          right: size * 0.18,
          width: size * 0.22,
          height: size * 0.22,
          borderRadius: size * 0.11,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          width: 0,
          height: 0,
          borderLeftWidth: size * 0.38,
          borderRightWidth: size * 0.38,
          borderBottomWidth: size * 0.42,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderBottomColor: color,
          marginLeft: -size * 0.05,
          marginBottom: -stroke,
        }}
      />
    </View>
  );
};

// 54. Ícone de Edição / Lápis
export const EditIcon: React.FC<IconProps> = ({ size = 18, color = '#0C0A09' }) => {
  const stroke = Math.max(1.5, Math.round(size * 0.1));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          transform: [{ rotate: '-40deg' }],
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <View
          style={{
            width: 0,
            height: 0,
            borderTopWidth: size * 0.14,
            borderBottomWidth: size * 0.14,
            borderRightWidth: size * 0.22,
            borderTopColor: 'transparent',
            borderBottomColor: 'transparent',
            borderRightColor: color,
          }}
        />
        <View
          style={{
            width: size * 0.56,
            height: size * 0.26,
            borderWidth: stroke,
            borderColor: color,
            borderTopRightRadius: 2,
            borderBottomRightRadius: 2,
          }}
        />
      </View>
    </View>
  );
};



// 55. Ícone de Coração (Salvar / Favoritar Receita)
export const HeartIcon: React.FC<IconProps & { filled?: boolean }> = ({
  size = 18,
  color = '#0C0A09',
  filled = false,
}) => {
  const u = Math.max(8, Math.round(size * 0.5));
  const r = u / 2;
  const s = Math.max(1.8, Math.round(size * 0.12 * 10) / 10);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: u,
          height: u,
          marginTop: Math.round(size * 0.14),
          transform: [{ rotate: '-45deg' }],
        }}
      >
        {filled ? (
          <>
            <View
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: u,
                height: u,
                backgroundColor: color,
              }}
            />
            <View
              style={{
                position: 'absolute',
                left: 0,
                top: -r,
                width: u,
                height: u,
                borderRadius: r,
                backgroundColor: color,
              }}
            />
            <View
              style={{
                position: 'absolute',
                left: r,
                top: 0,
                width: u,
                height: u,
                borderRadius: r,
                backgroundColor: color,
              }}
            />
          </>
        ) : (
          <>
            <View
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: u,
                height: u,
                borderLeftWidth: s,
                borderBottomWidth: s,
                borderColor: color,
              }}
            />
            <View
              style={{
                position: 'absolute',
                left: 0,
                top: -r,
                width: u,
                height: r + s / 2,
                borderTopLeftRadius: r,
                borderTopRightRadius: r,
                borderTopWidth: s,
                borderLeftWidth: s,
                borderRightWidth: s,
                borderBottomWidth: 0,
                borderColor: color,
              }}
            />
            <View
              style={{
                position: 'absolute',
                left: r - s / 2,
                top: 0,
                width: r + s / 2,
                height: u,
                borderTopRightRadius: r,
                borderBottomRightRadius: r,
                borderTopWidth: s,
                borderRightWidth: s,
                borderBottomWidth: s,
                borderLeftWidth: 0,
                borderColor: color,
              }}
            />
          </>
        )}
      </View>
    </View>
  );
};

// 56. Ícone de Talheres / Refeição (Utensils)
export const UtensilsIcon: React.FC<IconProps> = ({ size = 20, color = '#0C0A09' }) => {
  const stroke = 1.8;
  return (
    <View
      style={{
        width: size,
        height: size,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Math.max(3, size * 0.16),
      }}
    >
      {/* Garfo (esquerda) */}
      <View style={{ alignItems: 'center', height: size * 0.82, justifyContent: 'flex-start' }}>
        <View
          style={{
            width: size * 0.24,
            height: size * 0.34,
            borderLeftWidth: stroke,
            borderRightWidth: stroke,
            borderBottomWidth: stroke,
            borderColor: color,
            borderBottomLeftRadius: 3,
            borderBottomRightRadius: 3,
            alignItems: 'center',
          }}
        >
          <View style={{ width: stroke * 0.85, height: size * 0.22, backgroundColor: color }} />
        </View>
        <View style={{ width: stroke, height: size * 0.44, backgroundColor: color, borderRadius: 1 }} />
      </View>

      {/* Faca (direita) */}
      <View style={{ alignItems: 'center', height: size * 0.82, justifyContent: 'flex-start' }}>
        <View
          style={{
            width: size * 0.16,
            height: size * 0.44,
            borderWidth: stroke,
            borderColor: color,
            borderTopRightRadius: size * 0.14,
            borderTopLeftRadius: 2,
            borderBottomLeftRadius: 2,
          }}
        />
        <View style={{ width: stroke, height: size * 0.34, backgroundColor: color, borderRadius: 1 }} />
      </View>
    </View>
  );
};
