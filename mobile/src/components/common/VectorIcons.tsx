import React from 'react';
import Svg, {
  Path,
  Circle,
  Rect,
  Line,
  Polygon,
  Polyline,
} from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

const DEFAULT_COLOR = '#0C0A09';

// Helper para manter traço nítido mesmo em tamanhos pequenos (ex: 11px-14px)
function strokeFor(size: number, base = 2): number {
  return size <= 14 ? 2.2 : base;
}

// 1. Ícone de Leite (Lactose)
export const MilkIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M8 2h8"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M9 2v2.789a4 4 0 0 1-.672 2.219l-.656.984A4 4 0 0 0 7 10.212V20a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-9.789a4 4 0 0 0-.672-2.219l-.656-.984A4 4 0 0 1 15 4.788V2"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M7 15a6.472 6.472 0 0 1 5 0 6.47 6.47 0 0 0 5 0"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 2. Ícone de Trigo/Grão (Glúten / Celíaco)
export const WheatIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M2 22 16 8"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4Z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L5 19l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M15.47 13.47 17 15l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L9 15l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M19.47 9.47 21 11l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L13 11l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 3. Ícone de Folha (Vegano / Vegetariano)
export const LeafIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 4. Ícone de Gota de Glicose (Diabetes)
export const DropIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7Z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 5. Ícone de Pulso Cardíaco (Hipertensão)
export const HeartPulseIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"
      stroke={color}
      strokeWidth={strokeFor(size, 1.8)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 6. Ícone de Alerta / Escudo (Alergias / Rede)
export const ShieldAlertIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Line x1="12" y1="8" x2="12" y2="12" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
    <Line x1="12" y1="16" x2="12.01" y2="16" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
  </Svg>
);

// 7. Ícone de Crocante (Textura Crocante / Crunch)
export const CrunchIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M8.5 8.5v.01" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
    <Path d="M16 15.5v.01" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
    <Path d="M12 12v.01" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
    <Path d="M11 17v.01" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
    <Path d="M7 14v.01" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
  </Svg>
);

// 8. Ícone de Tigela (Textura Pastosa / Purê / FODMAP)
export const BowlIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 11h18a9 9 0 0 1-18 0Z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M7 20h10"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
    />
    <Path
      d="M15.5 7 19 3.5"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
    />
  </Svg>
);

// 9. Ícone de Onda Líquida (Peixes / Textura Líquida / Suave)
export const WaveIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 10. Ícone Proibido
export const BanIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={strokeFor(size)} />
    <Path d="m5.64 5.64 12.72 12.72" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
  </Svg>
);

// 11. Ícone Checkmark
export const CheckIcon: React.FC<IconProps> = ({ size = 16, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polyline
      points="20 6 9 17 4 12"
      stroke={color}
      strokeWidth={size <= 14 ? 2.8 : 2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 12. Ícone de Câmera
export const CameraIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle
      cx="12"
      cy="13"
      r="3"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 13. Ícone de Microfone
export const MicrophoneIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M19 10v2a7 7 0 0 1-14 0v-2"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Line
      x1="12"
      y1="19"
      x2="12"
      y2="22"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
    />
  </Svg>
);

// 14. Ícone de Mão / Gesto
export const HandGestureIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 15. Ícone Casa (Home)
export const HomeIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Polyline
      points="9 22 9 12 15 12 15 22"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 16. Ícone Brilho / IA (Sparkles)
export const SparklesIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M20 3v4" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
    <Path d="M22 5h-4" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
  </Svg>
);

// 17. Ícone Usuário (Perfil)
export const UserIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle
      cx="12"
      cy="7"
      r="4"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 18. Ícone Busca (Lupa)
export const SearchIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle
      cx="11"
      cy="11"
      r="8"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="m21 21-4.3-4.3"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 19. Ícone Estrela (Avaliação)
export const StarIcon: React.FC<IconProps & { filled?: boolean }> = ({
  size = 20,
  color = DEFAULT_COLOR,
  filled = true,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polygon
      points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 20. Ícone Relógio (Tempo)
export const ClockIcon: React.FC<IconProps> = ({ size = 20, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={strokeFor(size)} />
    <Polyline
      points="12 6 12 12 16 14"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 21. Ícone Fogo (Anti-inflamatório / Calorias)
export const FlameIcon: React.FC<IconProps> = ({ size = 20, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 22. Ícone Fechar (Close X)
export const CloseIcon: React.FC<IconProps> = ({ size = 18, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M18 6 6 18" stroke={color} strokeWidth={strokeFor(size, 2.2)} strokeLinecap="round" />
    <Path d="m6 6 12 12" stroke={color} strokeWidth={strokeFor(size, 2.2)} strokeLinecap="round" />
  </Svg>
);

// 23. Ícone Seta Direita
export const ArrowRightIcon: React.FC<IconProps> = ({ size = 18, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 12h14" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="m12 5 7 7-7 7" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// 24. Ícone Chapéu de Chef (Cozinheiro)
export const ChefHatIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M6 17h12" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
  </Svg>
);

// 25. Ícone Troféu (Conquistas)
export const TrophyIcon: React.FC<IconProps> = ({ size = 20, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M4 22h16" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// 26. Ícone Cadeado (Lock)
export const LockIcon: React.FC<IconProps> = ({ size = 18, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="11" width="18" height="11" rx="2" ry="2" stroke={color} strokeWidth={strokeFor(size)} />
    <Path d="M7 11V7a5 5 0 0 1 10 0v4" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// 27. Ícone Sair (Logout)
export const LogOutIcon: React.FC<IconProps> = ({ size = 18, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Polyline
      points="16 17 21 12 16 7"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Line x1="21" y1="12" x2="9" y2="12" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
  </Svg>
);

// 28. Ícone Play (Vídeo)
export const PlayIcon: React.FC<IconProps> = ({ size = 20, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polygon
      points="6 3 20 12 6 21 6 3"
      fill={color}
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 28b. Ícone Pause (Vídeo)
export const PauseIcon: React.FC<IconProps> = ({ size = 20, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="6" y="4" width="4" height="16" rx="1" fill={color} />
    <Rect x="14" y="4" width="4" height="16" rx="1" fill={color} />
  </Svg>
);

// 29. Ícone de Colher de Cozinha / Receita (Cooking Spoon)
export const CookingSpoonIcon: React.FC<IconProps> = ({ size = 24, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2C9.2 2 7 4.4 7 7.4c0 2.7 1.8 4.9 4 5.3V21a1 1 0 0 0 2 0v-8.3c2.2-.4 4-2.6 4-5.3C17 4.4 14.8 2 12 2Z"
      fill="#F59E0B"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M14 6.5c.3 1-.2 2.2-1 2.7"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
      opacity={0.6}
    />
  </Svg>
);

export const DiabetesStickerIcon: React.FC<IconProps> = ({ size = 36, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 20a6 6 0 0 0 6-6c0-2-1.5-4.5-6-9.5C7.5 9.5 6 12 6 14a6 6 0 0 0 6 6Z"
      fill="#FF6B6B"
      stroke={color}
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <Rect x="14" y="14" width="7" height="7" rx="2" fill="#FFFFFF" stroke={color} strokeWidth={1.8} />
  </Svg>
);

export const FodmapStickerIcon: React.FC<IconProps> = ({ size = 36, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="6" width="18" height="12" rx="6" fill="#E0F2FE" stroke={color} strokeWidth={2} />
    <Path d="M7.5 11c1.5-1 3 1 4.5 0s3 1 4.5 0" stroke="#0284C7" strokeWidth={2} strokeLinecap="round" />
    <Path d="M8.5 14h7" stroke="#0284C7" strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const AntiInflammatoryStickerIcon: React.FC<IconProps> = ({ size = 36, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 15a2.5 2.5 0 0 0 2.5-2.5c0-1.3-.5-2-1-3-1-2-.2-3.9 2-5.8.5 2.4 2 4.7 4 6.3 1.8 1.5 2.5 3.3 2.5 5a7 7 0 1 1-14 0c0-1.1.4-2.2 1-2.9A2.5 2.5 0 0 0 9 15Z"
      fill="#FF8A00"
      stroke={color}
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <Path
      d="M12 19a3 3 0 0 0 3-3c0-1.2-.8-2.3-2-3.3-.6.9-1 1.7-1 2.3a1 1 0 0 1-2 0c-.6.7-1 1.3-1 2a3 3 0 0 0 3 2Z"
      fill="#FFD600"
      stroke={color}
      strokeWidth={1.4}
      strokeLinejoin="round"
    />
  </Svg>
);

export const MindBrainStickerIcon: React.FC<IconProps> = ({ size = 36, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="4" y="4" width="16" height="15" rx="7.5" fill="#FFE566" stroke={color} strokeWidth={2} />
    <Path d="M12 5v13" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    <Path d="M8.5 9.5a2 2 0 0 0 0 3.5" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    <Path d="M15.5 9.5a2 2 0 0 1 0 3.5" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
  </Svg>
);

export const DashHeartStickerIcon: React.FC<IconProps> = ({ size = 36, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
      fill="#E8D5FF"
      stroke={color}
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <Path d="M4.5 12h4.5l1.2-2.2 2 4.4 1.6-3.2H19.5" stroke="#9333EA" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const OkHandStickerIcon: React.FC<IconProps> = ({ size = 36, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="4" y="4" width="16" height="16" rx="5" fill="#BBF7D0" stroke={color} strokeWidth={2} />
    <Polyline points="8 12.5 11 15.5 16.5 9" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const InfoCircleIcon: React.FC<IconProps> = ({ size = 18, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={strokeFor(size)} />
    <Path d="M12 16v-4" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
    <Path d="M12 8h.01" stroke={color} strokeWidth={strokeFor(size, 2.4)} strokeLinecap="round" />
  </Svg>
);

// 36. Ícone de Calendário (Planejador Semanal)
export const CalendarIcon: React.FC<IconProps> = ({ size = 20, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M8 2v4" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
    <Path d="M16 2v4" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
    <Rect x="3" y="4" width="18" height="18" rx="2" stroke={color} strokeWidth={strokeFor(size)} />
    <Path d="M3 10h18" stroke={color} strokeWidth={strokeFor(size)} />
  </Svg>
);

// 37. Ícone de Carrinho de Compras (Lista de Compras)
export const ShoppingCartIcon: React.FC<IconProps> = ({ size = 20, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="8" cy="21" r="1.2" fill={color} stroke={color} strokeWidth={1} />
    <Circle cx="19" cy="21" r="1.2" fill={color} stroke={color} strokeWidth={1} />
    <Path
      d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 38. Ícone de Mais / Adicionar
export const PlusIcon: React.FC<IconProps> = ({ size = 18, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 12h14" stroke={color} strokeWidth={strokeFor(size, 2.3)} strokeLinecap="round" />
    <Path d="M12 5v14" stroke={color} strokeWidth={strokeFor(size, 2.3)} strokeLinecap="round" />
  </Svg>
);

// 39. Ícone de Lixeira / Excluir
export const TrashIcon: React.FC<IconProps> = ({ size = 18, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 6h18" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
    <Path
      d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Line x1="10" y1="11" x2="10" y2="17" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
    <Line x1="14" y1="11" x2="14" y2="17" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
  </Svg>
);

// 40. Ícone de Coroa (Assinatura / Chef)
export const CrownIcon: React.FC<IconProps> = ({ size = 20, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"
      fill="#FED74C"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M5 21h14" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
  </Svg>
);

// 41. Ícone de Atualizar / Recarregar
export const RefreshIcon: React.FC<IconProps> = ({ size = 18, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M3 3v5h5" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
    <Path
      d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M16 16h5v5" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// 42. Ícone de Geladeira (AiFridgeTab / Geladeira Inteligente)
export const FridgeIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="5" y="2" width="14" height="20" rx="2.5" stroke={color} strokeWidth={strokeFor(size)} />
    <Line x1="5" y1="9" x2="19" y2="9" stroke={color} strokeWidth={strokeFor(size)} />
    <Line x1="8" y1="5" x2="8" y2="7" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
    <Line x1="8" y1="12" x2="8" y2="16" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
  </Svg>
);

// 43. Ícone de Microfone Silenciado (MicrophoneOff)
export const MicrophoneOffIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 9v3a3 3 0 0 0 5.12 2.12" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
    <Path d="M15 9.34V5a3 3 0 0 0-5.68-1.33" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
    <Path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
    <Line x1="12" y1="19" x2="12" y2="22" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
    <Line x1="2" y1="2" x2="22" y2="22" stroke="#EF4444" strokeWidth={strokeFor(size)} strokeLinecap="round" />
  </Svg>
);

// 44. Ícone de Volume Alto (VolumeUp)
export const VolumeUpIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polygon
      points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"
      fill={color}
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinejoin="round"
    />
    <Path d="M15.54 8.46a5 5 0 0 1 0 7.07" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
    <Path d="M19.07 4.93a10 10 0 0 1 0 14.14" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
  </Svg>
);

// 45. Ícone de Volume Mudo (VolumeMute)
export const VolumeMuteIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polygon
      points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"
      fill={color}
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinejoin="round"
    />
    <Line x1="22" y1="9" x2="16" y2="15" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
    <Line x1="16" y1="9" x2="22" y2="15" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
  </Svg>
);

// 46. Ícone de Ajuda / Interrogação (HelpCircle)
export const HelpCircleIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={strokeFor(size)} />
    <Path
      d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M12 17h.01" stroke={color} strokeWidth={strokeFor(size, 2.4)} strokeLinecap="round" />
  </Svg>
);

// 47. Ícone de Seta para Esquerda (ArrowLeft)
export const ArrowLeftIcon: React.FC<IconProps> = ({ size = 18, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="m12 19-7-7 7-7" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M19 12H5" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// 48. Ícone de Repetir / Girar (RotateCcw)
export const RotateCcwIcon: React.FC<IconProps> = ({ size = 18, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M3 3v5h5" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// 49. Ícone de Sacola / Ingredientes (ShoppingBag)
export const ShoppingBagIcon: React.FC<IconProps> = ({ size = 20, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M3 6h18" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" />
    <Path
      d="M16 10a4 4 0 0 1-8 0"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 50. Ícone de Olho / Visualizar (Eye)
export const EyeIcon: React.FC<IconProps> = ({ size = 20, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={strokeFor(size)} />
  </Svg>
);

// 51. Ícone de Histórico (History)
export const HistoryIcon: React.FC<IconProps> = ({ size = 20, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M3 3v5h5" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M12 7v5l4 2" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// 52. Ícone de QR Code (PIX / Pagamentos)
export const QrCodeIcon: React.FC<IconProps> = ({ size = 22, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="7" height="7" rx="1" stroke={color} strokeWidth={strokeFor(size)} />
    <Rect x="14" y="3" width="7" height="7" rx="1" stroke={color} strokeWidth={strokeFor(size)} />
    <Rect x="3" y="14" width="7" height="7" rx="1" stroke={color} strokeWidth={strokeFor(size)} />
    <Rect x="14" y="14" width="3" height="3" fill={color} />
    <Path d="M21 14v3h-3M14 21h3M21 21v.01" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// 53. Ícone de Imagem / Galeria (Photo / Image Frame)
export const ImageIcon: React.FC<IconProps> = ({ size = 20, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="18" height="18" rx="2" ry="2" stroke={color} strokeWidth={strokeFor(size)} />
    <Circle cx="9" cy="9" r="2" fill={color} />
    <Path
      d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 54. Ícone de Edição / Lápis
export const EditIcon: React.FC<IconProps> = ({ size = 18, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 20h9" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
    <Path
      d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 55. Ícone de Coração (Salvar / Favoritar Receita)
export const HeartIcon: React.FC<IconProps & { filled?: boolean }> = ({
  size = 18,
  color = DEFAULT_COLOR,
  filled = false,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth={strokeFor(size)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// 56. Ícone de Talheres / Refeição (Utensils)
export const UtensilsIcon: React.FC<IconProps> = ({ size = 20, color = DEFAULT_COLOR }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M7 2v20" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" stroke={color} strokeWidth={strokeFor(size)} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
