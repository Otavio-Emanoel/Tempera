/**
 * Sistema de Design Tokens do Tempera Mobile
 * Baseado na Identidade Visual Oficial do Tempera (Mascote Pintinho Cozinheiro)
 * e suporte a Acessibilidade / Estilo Neo-Brutalism.
 */

export const colors = {
  // Amarelo Tempera (Cor Primária / Corpo do Pintinho)
  primary: '#FED74C',         // HEX: #FED74C (RGB: 254, 215, 76)
  primaryDark: '#E5C038',     // Tom mais escuro para estados de pressionado
  primaryLight: '#FFEE8B',    // Tom claro para destaques e seleções

  // Laranja Vivo (Cor Secundária / Fundo e Bico)
  secondary: '#F57820',       // HEX: #F57820 (RGB: 245, 120, 32)
  secondaryDark: '#D8620D',   // Laranja escuro para bordas/hover
  secondaryLight: '#FFA361',  // Laranja suave

  // Branco Chef (Chapéu do Cozinheiro e Brilho dos Olhos)
  whiteChef: '#FFFFFF',       // HEX: #FFFFFF (Fundo de cards, áreas de leitura)
  background: '#FFF9F2',      // Creme levemente aquecido ou Branco Chef para a aplicação
  surface: '#FFFFFF',         // Superfícies e cards
  surfaceVariant: '#FEEFC3',  // Fundo de destaque amarelo suave

  // Preto Contorno (Traços e Olhos)
  blackContour: '#0C0A09',    // HEX: #000000 / #0C0A09 (Textos principais, títulos e contornos)
  border: '#0C0A09',          // Bordas vivas estilo Neo-Brutalism
  textPrimary: '#0C0A09',     // Texto principal
  textSecondary: '#4A4A4A',   // Texto secundário legível
  textMuted: '#787878',       // Texto discreto
  textOnPrimary: '#0C0A09',   // Texto escuro em cima do amarelo para alto contraste
  textOnSecondary: '#FFFFFF', // Texto branco em cima do laranja

  // Status e Feedbacks
  success: '#2E7D32',
  warning: '#F57820',
  error: '#D32F2F',
  info: '#0288D1',

  // Modo Alto Contraste (Acessibilidade - WCAG AAA)
  highContrast: {
    background: '#09090B',
    surface: '#141418',
    primary: '#FED74C',       // Amarelo Tempera Acessível (CTAs e destaques)
    secondary: '#B43403',     // Laranja Queimado Acessível
    textPrimary: '#FFFFFF',
    border: '#E4E4E7',        // Contorno neutro nítido
  },
};

export const typography = {
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    display: 34,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    black: '900' as const,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderRadius = {
  sm: 8,
  md: 16,
  lg: 24,
  pill: 999,
};

export const borders = {
  thin: 1,
  medium: 2,
  thick: 3,
  contour: 3, // Borda espessa para estilo gráfico Neo-Brutalism / Mascote
};

export const shadows = {
  neoBrutalism: {
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },
  soft: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
};

export const theme = {
  colors,
  typography,
  spacing,
  borderRadius,
  borders,
  shadows,
};

export default theme;
