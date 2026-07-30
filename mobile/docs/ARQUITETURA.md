# Arquitetura e Estruturação do Aplicativo Mobile - Tempera

Este documento descreve a arquitetura, organização de código, padrões de projeto e diretrizes de desenvolvimento para o aplicativo mobile **Tempera** (TCC).

---

## 📍 Visão Geral do Projeto

O **Tempera** é uma plataforma culinária assistida por Inteligência Artificial focada em acessibilidade, personalização e usabilidade prática na cozinha.

### Diferenciais Principais
1. **Controle Hands-Free (Voz & Gestos)**: Navegação por gestos de mãos (MediaPipe) e comandos de voz para que o usuário interaja sem sujar a tela do dispositivo.
2. **Recomendações Inteligentes por IA**: Geração e personalização de receitas com base em restrições alimentares, nível de habilidade e no que o usuário possui na geladeira.
3. **Design Acessível**: Modos de alto contraste, tamanhos adaptativos de fonte, leitura de tela otimizada e navegação simplificada.

---

## 🏗️ Padrão Arquitetural

O projeto adota a **Clean Architecture** combinada com uma organização **Modular / Feature-First** no React Native (Expo).

```text
                                  ┌───────────────────────────┐
                                  │      UI Layer (Views)     │
                                  │ (Screens, Components)     │
                                  └─────────────┬─────────────┘
                                                │
                                  ┌─────────────▼─────────────┐
                                  │   State & Navigation      │
                                  │ (Contexts, Hooks, Nav)    │
                                  └─────────────┬─────────────┘
                                                │
                                  ┌─────────────▼─────────────┐
                                  │   Domain & Core Services  │
                                  │ (API, MediaPipe, Voice)   │
                                  └───────────────────────────┘
```

### Princípios Norteadores
- **Baixo Acoplamento**: Telas e componentes não devem depender diretamente das APIs de infraestrutura.
- **Divisão por Features**: Cada grande módulo do aplicativo (Autenticação, Triagem, Feed, Modo Cozinha, Admin) possui sua estrutura encapsulada.
- **Reusabilidade no Design System**: Cores, botões, cards e tipografias são centralizados em `src/constants/theme.ts` e `src/components/`.

---

## 🎨 Design System e Identidade Visual Oficial (Mascote Pintinho)

### Paleta de Cores Oficial
- 🟡 **Amarelo Tempera (Cor Primária / Corpo do Pintinho)**: `#FED74C` (RGB: 254, 215, 76)
  - *Uso*: Cor de destaque da marca, botões de ação principal (CTA), cards em evidência e headers.
- 🟧 **Laranja Vivo (Cor Secundária / Fundo e Bico)**: `#F57820` (RGB: 245, 120, 32)
  - *Uso*: Fundo de telas de transição (Splash), botões secundários, badges de notificação e alertas.
- ⚪ **Branco Chef (Chapéu do Cozinheiro)**: `#FFFFFF` (RGB: 255, 255, 255)
  - *Uso*: Fundo de cards, áreas de leitura de receitas (para legibilidade ideal), texto em botões escuros.
- 🖤 **Preto Contorno (Traços e Olhos)**: `#0C0A09` / `#000000` (RGB: 0, 0, 0)
  - *Uso*: Textos principais, títulos, bordas e sombras marcantes estilo **Neo-Brutalism**.

### Estilo Visual (Neo-Brutalism Acessível)
- Bordas pretas espessas (`borderWidth: 2` a `3`).
- Sombras sólidas destacadas (`shadowOffset: { width: 4, height: 4 }`, `shadowOpacity: 1`).
- Alto contraste nativo facilitando a leitura de pessoas com baixa visão.

---

## 📂 Estrutura de Diretórios (`/mobile`)

```text
mobile/
├── docs/                     # Documentação técnica do app mobile
│   └── ARQUITETURA.md
├── assets/                   # Imagens estáticas, fontes e ícones da aplicação
├── src/
│   ├── assets/               # Assets específicos do código fonte
│   ├── components/           # Componentes de UI reutilizáveis (Design System)
│   │   ├── common/           # Botões, Inputs, Cards, Badges, Modais
│   │   ├── layout/           # Headers, Container, SafeScreen
│   │   └── accessibility/    # Componentes com suporte especial para acessibilidade
│   ├── constants/            # Tokens de design (Cores, Tipografia, Espaçamentos)
│   │   └── theme.ts          # Tema oficial (Amarelo Tempera, Laranja Vivo, Branco Chef, Preto Contorno)
│   ├── contexts/             # Provedores de estado global (Auth, Acessibilidade, Geladeira)
│   │   ├── AuthContext.tsx
│   │   └── AccessibilityContext.tsx
│   ├── features/             # Módulos organizados por funcionalidade/domínio
│   │   ├── auth/             # SplashScreen, Onboarding Slider, Login, Cadastro
│   │   │   └── screens/
│   │   │       ├── SplashScreen.tsx
│   │   │       ├── WelcomeSliderScreen.tsx
│   │   │       └── LoginScreen.tsx
│   │   ├── triage/           # Fluxo de Questionário Inicial
│   │   │   └── screens/
│   │   │       ├── StepRestricoesScreen.tsx
│   │   │       ├── StepHabilidadeScreen.tsx
│   │   │       ├── StepObjetivosScreen.tsx
│   │   │       └── StepAcessibilidadeScreen.tsx
│   │   ├── main/             # Navegação principal por Abas (Tabs)
│   │   │   └── screens/
│   │   │       ├── HomeScreen.tsx           # Feed & Receita do Dia por IA
│   │   │       ├── ExploreScreen.tsx        # "O que tem na minha geladeira?"
│   │   │       ├── SavedRecipesScreen.tsx   # Minhas Receitas / Salvas / Histórico
│   │   │       └── ProfileScreen.tsx        # Perfil & Ajustes de Acessibilidade
│   │   ├── recipe/           # Telas de Receita e Modo Hands-Free
│   │   │   └── screens/
│   │   │       ├── RecipeDetailScreen.tsx
│   │   │       ├── CookingModeScreen.tsx     # Modo Voz & Gestos (MediaPipe)
│   │   │       └── CreateRecipeScreen.tsx    # Criar/Sugerir Receita
│   │   └── admin/            # Painel Administrativo
│   │       └── screens/
│   │           └── AdminDashboardScreen.tsx
│   ├── hooks/                # Custom Hooks (useAuth, useVoiceControl, useGestureControl)
│   ├── navigation/           # Configuração de Rotas (React Navigation)
│   │   ├── AppNavigator.tsx
│   │   ├── AuthStack.tsx
│   │   ├── MainTabNavigator.tsx
│   │   └── types.ts          # Tipagem das rotas e parâmetros
│   ├── services/             # Integração com Backend, IA e Sensores
│   │   ├── api.ts            # Cliente HTTP (Axios / Fetch)
│   │   ├── aiService.ts      # Integração de sugestões/receitas por IA
│   │   ├── voiceService.ts   # Reconhecimento e sintese de voz
│   │   └── gestureService.ts # Processamento visual de gestos (MediaPipe)
│   ├── types/                # Interfaces TypeScript alinhadas ao Backend
│   │   ├── index.ts
│   │   ├── user.ts           # UserProfile, UserRole, CulinaryLiteracyLevel
│   │   ├── auth.ts           # LoginDTO, RegisterDTO, AuthState
│   │   └── recipe.ts         # Recipe, RecipeIngredient, RecipeStep, DTOs
│   └── utils/                # Funções utilitárias (Formatadores de tempo, validadores)
├── App.tsx                   # Ponto de entrada do React Native
├── app.json                  # Configuração do Expo
└── package.json              # Dependências e scripts do projeto
```

---

## 🗺️ Mapa de Telas e Fluxo do Usuário

### 1. Onboarding & Autenticação
1. **SplashScreen** (`src/features/auth/screens/SplashScreen.tsx`):
   - Tela de carregamento com o Mascote Pintinho Cozinheiro em estilo Neo-Brutalism enquanto inicializa assets e tokens.
2. **Boas-vindas / Slider do App** (`WelcomeSliderScreen.tsx`):
   - 2 a 3 telas rápidas demonstrando: Navegação por gestos, controle por voz e receitas acessíveis.
3. **Login / Cadastro** (`LoginScreen.tsx`):
   - Entrar com E-mail/Senha ou Google.
   - Botão para **"Entrar sem conta"** (modo visitante com funcionalidades limitadas).

### 2. Triagem e Perfil Inicial (Questionário de Boas-Vindas)
- **Passo 1 (Restrições Alimentares)**: Chips/Cards para lactose, celíaco, vegano, diabetes, hipertensão, alergias.
- **Passo 2 (Nível de Habilidade)**: Seleção visual alinhada a `CulinaryLiteracyLevel` (BEGINNER, INTERMEDIATE, ADVANCED).
- **Passo 3 (Preferências & Objetivos)**: Tempo médio disponível, porções habituais, ingredientes preferidos.
- **Passo 4 (Acessibilidade & Controles)**: Permissão de câmera (MediaPipe gestos), microfone (voz) e calibração rápida.

### 3. Navegação Principal (Abas / Bottom Bar)
- **🏠 Home / Feed Personalizado**: Carrossel "Receita do Dia" (IA), filtros rápidos por tempo/dificuldade, atalho para Modo Cozinha.
- **🔍 Explorar / Busca Inteligente**: "O que tem na minha geladeira?" (digitar ou falar ingredientes para a IA gerar sugestões).
- **❤️ Minhas Receitas / Favoritos**: Receitas salvas, histórico de preparos e modificações personalizadas salvas.
- **👤 Perfil & Ajustes**: Configurações de acessibilidade (fonte maior, alto contraste, ajuste de calibração), edição do perfil nutricional e dados da conta.

---

## 🔄 Fluxo de Estado e Navegação

```text
[SplashScreen] ──► Autenticado? ──┬─► SIM ──► Já fez Triagem? ──┬─► SIM ──► [MainTabs (Home)]
                                   │                              └─► NÃO ──► [Questionário Triagem]
                                   └─► NÃO ──► [WelcomeSlider] ────► [Login / Visitante]
```
