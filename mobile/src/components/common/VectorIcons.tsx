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
    {/* Haste Central */}
    <View style={{ width: 2, height: size * 0.8, backgroundColor: color }} />
    {/* Grãos ao redor */}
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

// 10. Ícone Proibido (Evita Pegajoso / Viscoso)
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

// 11. Ícone Checkmark para estado Selecionado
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

// 12. Ícone de Câmera (Gestos MediaPipe 🖐️)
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

// 13. Ícone de Microfone (Comandos de Voz 🎙️)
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

// 14. Ícone de Mão / Gesto (Navegação sem as Mãos 🖐️)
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

// 15. Ícone Adesivo Diabetes (Gota de Sangue + Cubo de Açúcar) 🩸
export const DiabetesStickerIcon: React.FC<IconProps> = ({ size = 36, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    {/* Gota de Sangue Vermelho/Rosa */}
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
    {/* Cubinho de Açúcar */}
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

// 16. Ícone Adesivo Baixo FODMAP (Intestino / Digestivo) 🫁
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
      {/* Ondas Digestivas */}
      <View style={{ width: size * 0.45, height: 3, backgroundColor: '#0284C7', borderRadius: 2, marginBottom: 3 }} />
      <View style={{ width: size * 0.35, height: 3, backgroundColor: '#0284C7', borderRadius: 2 }} />
    </View>
  </View>
);

// 17. Ícone Adesivo Anti-Inflamatório (Chama / Fogo) 🔥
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

// 18. Ícone Adesivo MIND (Cérebro + Pensamento) 🧠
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

// 19. Ícone Adesivo DASH (Coração Cardíaco) 🫀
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

// 20. Ícone Adesivo Sem Restrições (Mão Gestual OK / Vitória) ✌️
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

// 21. Ícone Info / Interrogação
export const InfoCircleIcon: React.FC<IconProps> = ({ size = 18, color = '#0C0A09' }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1.8, borderColor: color, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: 2, height: size * 0.35, backgroundColor: color, marginTop: 1 }} />
    <View style={{ width: 2.5, height: 2.5, borderRadius: 1.25, backgroundColor: color, position: 'absolute', top: 2 }} />
  </View>
);
