/**
 * Sistema de Design Tokens do Tempera Web
 * Baseado na Identidade Visual Oficial do Tempera (Mascote Pintinho Cozinheiro)
 * e suporte a Acessibilidade / Estilo Neo-Brutalism.
 */

export const colors = {
  // 🟡 Amarelo Tempera (Cor Primária / Corpo do Pintinho)
  primary: '#FED74C',         // HEX: #FED74C (RGB: 254, 215, 76)
  primaryDark: '#E5C038',     // Tom mais escuro para estados de pressionado / hover
  primaryLight: '#FFEE8B',    // Tom claro para destaques

  // 🟧 Laranja Vivo (Cor Secundária / Fundo da Splash e Bico)
  secondary: '#F57820',       // HEX: #F57820 (RGB: 245, 120, 32)
  secondaryDark: '#D8620D',   // Laranja escuro para bordas/hover
  secondaryLight: '#FFA361',  // Laranja suave

  // ⚪ Branco Chef (Chapéu do Cozinheiro e Brilho dos Olhos)
  whiteChef: '#FFFFFF',       // HEX: #FFFFFF (Fundo de cards, áreas de leitura)
  background: '#FFF9F2',      // Creme levemente aquecido
  surface: '#FFFFFF',         // Superfícies e cards
  surfaceVariant: '#FEEFC3',  // Fundo de destaque amarelo suave

  // 🖤 Preto Contorno (Traços, Sombras Marcantes e Olhos)
  blackContour: '#0C0A09',    // HEX: #000000 / #0C0A09 (Textos principais e contornos)
  border: '#0C0A09',          // Bordas vivas estilo Neo-Brutalism
  textPrimary: '#0C0A09',     // Texto principal
  textSecondary: '#4A4A4A',   // Texto secundário legível
  textMuted: '#787878',       // Texto discreto
  textOnPrimary: '#0C0A09',   // Texto escuro em cima do amarelo
  textOnSecondary: '#FFFFFF', // Texto branco em cima do laranja

  // Status e Feedbacks
  success: '#2E7D32',
  warning: '#F57820',
  error: '#D32F2F',
  info: '#0288D1',
  sweatDrop: '#38BDF8',
};

export const theme = {
  colors,
};

export default theme;
