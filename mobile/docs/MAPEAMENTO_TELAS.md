# 📱 Mapeamento e Plano de Telas do Aplicativo Mobile — Tempera

Este documento apresenta o diagnóstico comparativo entre o **Backend (API)** e o **Aplicativo Mobile (React Native / Expo)** do **Tempera**, detalhando todas as telas existentes, as novas telas a serem criadas, a arquitetura de navegação recomendada e o roadmap de implementação.

---

## 🎯 1. Visão Geral e Alinhamento

O objetivo do aplicativo mobile é oferecer uma experiência culinária inclusiva, acessível e visualmente marcante (**Neo-Brutalism Acessível** com o mascote **Nano**), integrando os recursos inteligentes da API (seletividade alimentar, algoritmo ForYou, IA híbrida, planejador de refeições, avaliações inclusivas e gamificação).

---

## 🔍 2. Diagnóstico do Estado Atual do Mobile

### 🟢 2.1 Telas Prontas (Onboarding & Triagem Inclusiva)
Localizadas em `src/features/auth/` e `src/features/onboarding/`:

| Tela | Arquivo | Status | Descrição |
| :--- | :--- | :---: | :--- |
| **SplashScreen** | `SplashScreen.tsx` | ✅ Pronta | Abertura com animação do Mascote Nano e carregamento inicial. |
| **Escolha de Acesso** | `AuthChoiceScreen.tsx` | ✅ Pronta | Seleção entre Login, Cadastro ou Navegação como Visitante. |
| **Login** | `LoginScreen.tsx` | ✅ Pronta | Formulário de login com e-mail/senha. |
| **Cadastro** | `RegisterScreen.tsx` | ✅ Pronta | Formulário de criação de nova conta. |
| **Oferta de Triagem** | `GuestSurveyOfferScreen.tsx` | ✅ Pronta | Convite acolhedor para responder ao questionário de saúde. |
| **Etapa 1: Restrições** | `StepRestricoesScreen.tsx` | ✅ Pronta | Alérgenos, intolerâncias e **aversões sensoriais a texturas**. |
| **Etapa 2: Habilidade** | `StepHabilidadeScreen.tsx` | ✅ Pronta | Nível culinário (*Iniciante, Intermediário, Avançado*). |
| **Etapa 3: Preferências** | `StepPreferenciasScreen.tsx` | ✅ Pronta | Tempo disponível, porções habituais e ingredientes favoritos. |
| **Etapa 4: Acessibilidade** | `StepAcessibilidadeScreen.tsx` | ✅ Pronta | Permissões para câmera (MediaPipe) e microfone (voz). |
| **Celebração** | `OnboardingSuccessModal.tsx` | ✅ Pronta | Modal comemorativo do Nano com resumo do perfil configurado. |

---

### 🟡 2.2 Dashboard Atual (`HomeScreen.tsx` — Monolítico de 2.265 linhas)
Atualmente, as seguintes abas e modais estão condensados em um único arquivo:
* **Aba Início (`home`)**: Receita do dia gerada por IA, categorias e lista rápida de receitas mockadas.
* **Aba Busca (`search`)**: Barra de pesquisa, histórico de buscas recentes e tags.
* **Aba Geladeira IA (`aiFridge`)**: Chips de ingredientes e botão de geração de receita com IA.
* **Aba Hands-Free (`handsFree`)**: Tutorial explicativo de gestos MediaPipe e comandos de voz.
* **Aba Perfil (`profile`)**: Dados do usuário, nível gastronômico, badges de restrições e botão de logout.
* **Modal de Detalhes da Receita**: Exibição dos passos, ingredientes e modo básico de cozinha.
* **Modal de Categorias**: Listagem de pratos por categoria selecionada.

---

## 🆕 3. Novas Telas a Serem Criadas

Para cobrir 100% dos recursos desenvolvidos na API do Tempera, mapeamos as **8 novas telas e fluxos** necessários:

---

### 🗓️ 3.1 Tela do Planejador Semanal (`MealPlannerScreen`)
* **Módulo na API**: `GET/PUT /api/meal-planner`, `POST /api/meal-planner/generate-ai-plan`
* **Localização Recomendada**: `src/features/meal-planner/screens/MealPlannerScreen.tsx`
* **Elementos Visuais e Funcionalidades**:
  * Carrossel horizontal de seleção dos 7 dias da semana (Segunda a Domingo).
  * 4 cartões de refeição por dia: 🌅 *Café da Manhã*, ☀️ *Almoço*, ☕ *Lanche*, 🌙 *Jantar*.
  * Botão de IA em destaque: **"✨ Preencher Semana com IA Inteligente"** (gera plano balanceado respeitando alérgenos e texturas).
  * Botão de ação rápida: **"🛒 Exportar para Lista de Compras"** (converte todos os ingredientes da semana em 1 clique).
  * Opção de trocar ou remover receitas de cada slot individual.

---

### 🛒 3.2 Tela da Lista de Compras Inteligente (`ShoppingListScreen`)
* **Módulo na API**: `/api/shopping-list`
* **Localização Recomendada**: `src/features/shopping-list/screens/ShoppingListScreen.tsx`
* **Elementos Visuais e Funcionalidades**:
  * Itens categorizados por corredores de supermercado (*Hortifrúti, Mercearia, Carnes, Laticínios, Temperos*).
  * Checkbox interativo com animação de item riscado/concluído.
  * Barra de progresso visual de compras (ex: *"8 de 14 itens comprados (57%)"*).
  * Campo de inserção rápida para adicionar novos itens manuais.
  * Botão de ação: **"Limpar Itens Comprados"**.

---

### 📸 3.3 Tela de Histórico & Galeria "Meus Pratos" (`CookingHistoryScreen`)
* **Módulo na API**: `GET/POST /api/history`, `GET /api/history/monthly-stats`
* **Localização Recomendada**: `src/features/history/screens/CookingHistoryScreen.tsx`
* **Elementos Visuais e Funcionalidades**:
  * **Galeria Visual de Fotos**: Grade com fotos reais dos pratos preparados pelo usuário.
  * **Card de Métricas Mensais**: Total de pratos cozinhados no mês e índice de conformidade inclusiva (ex: *"100% de pratos sem glúten em Agosto"*).
  * Linha do tempo dos preparos com data, tempo gasto, notas pessoais e badge se usou *Hands-Free*.

---

### ⭐ 3.4 Modal / Tela de Avaliação Inclusiva (`RecipeReviewModal`)
* **Módulo na API**: `POST/GET /api/recipes/:id/reviews`
* **Localização Recomendada**: `src/features/reviews/components/RecipeReviewModal.tsx`
* **Elementos Visuais e Funcionalidades**:
  * Seletor de estrelas interativo (1 a 5 estrelas).
  * **Chips de Tags Inclusivas Selecionáveis**:
    - 🌿 *Apta sem Lactose*
    - 🌾 *Apta sem Glúten*
    - 🥄 *Textura Suave/Macia*
    - 🥨 *Textura Crocante*
    - 👶 *Fácil para Iniciantes*
    - 🧂 *Baixo Sódio*
    - 🖐️ *Acessibilidade Motora*
  * Upload da foto do prato pronto e campo para comentário/depoimento.

---

### 🏆 3.5 Tela de Conquistas & Gamificação do Nano (`AchievementsScreen`)
* **Módulo na API**: `GET /api/gamification/achievements`
* **Localização Recomendada**: `src/features/gamification/screens/AchievementsScreen.tsx`
* **Elementos Visuais e Funcionalidades**:
  * Vitrine de troféus categorizados (*Marcos, Acessibilidade, Nutrição, Agilidade*):
    - 🍳 *Primeiro Prato*
    - 🖐️ *Mestre dos Gestos*
    - 🌿 *Chef Inclusivo*
    - ⚡ *Cozinheiro Ágil*
    - 👑 *Mestre da Cozinha*
  * Troféus desbloqueados com cores vibrantes e data de conquista; troféus bloqueados com efeito fosco/cadeado.
  * Card comemorativo do Mascote Nano com dicas para a próxima conquista.

---

### 💳 3.6 Tela de Assinaturas & Pagamento PIX (`SubscriptionScreen` & `PixModal`)
* **Módulo na API**: `GET/POST /api/payments/*`, `/api/ai/rewarded-ad-bonus`
* **Localização Recomendada**: `src/features/payments/screens/SubscriptionScreen.tsx`
* **Elementos Visuais e Funcionalidades**:
  * Tabela comparativa: **Plano Gratuito** vs **Tempera Chef Ilimitado**.
  * Seleção de periodicidade: Mensal (R$ 14,90) ou Anual (R$ 119,90 com 33% de desconto).
  * Modal de cobrança PIX com **QR Code dinâmico**, código Copia-e-Cola e temporizador de validade.
  * Botão de engajamento: **"Assistir vídeo de 15s (+1 receita de IA grátis hoje)"**.

---

### 🍳 3.7 Telas Dedicadas de Receita & Modo Cozinha (`RecipeDetailScreen` & `CookingModeScreen`)
* **Módulo na API**: `GET /api/recipes/:id`, `GET /api/recipes/:id/next-step`
* **Localização Recomendada**: `src/features/recipes/screens/`
* **Elementos Visuais e Funcionalidades**:
  * **`RecipeDetailScreen.tsx`**:
    - Imagem do prato com badge de selo oficial Tempera e match score do ForYou.
    - Abas alternáveis: *Ingredientes* e *Informações Nutricionais* (Calorias, Carbos, Proteínas, Fibras).
    - Botão CTA: **"Iniciar Modo Cozinha Hands-Free"**.
  * **`CookingModeScreen.tsx` (Tela Cheia Imersiva)**:
    - Tipografia extragrande em alto contraste para leitura à distância na bancada da pia.
    - Cronômetro/timer integrado para passos com tempo estimado.
    - Feedback visual de detecção de gestos MediaPipe (Acenar para a Direita $\to$ Próximo Passo).
    - Botão de sintetizador de voz (leitura do passo em áudio).

---

### ➕ 3.8 Tela de Criação / Envio de Receitas (`CreateRecipeScreen`)
* **Módulo na API**: `POST /api/recipes`, `POST /api/media/upload`
* **Localização Recomendada**: `src/features/recipes/screens/CreateRecipeScreen.tsx`
* **Elementos Visuais e Funcionalidades**:
  * Formulário passo a passo para envio de receita da comunidade.
  * Cadastro de ingredientes com quantidade e unidade.
  * Cadastro dos passos de preparo com tempo estimado por etapa.
  * Seleção de alérgenos presentes e tags sensoriais de textura.
  * Upload seguro de foto ou vídeo demonstrativo.

---

## 🗺️ 4. Arquitetura de Navegação Proposta (React Navigation)

Para substituir a troca de telas manual no estado local do `App.tsx`, a navegação oficial será estruturada com **Stack e Bottom Tabs**:

```text
RootNavigator
│
├── AuthStack (Se não autenticado)
│   ├── SplashScreen
│   ├── AuthChoiceScreen
│   ├── LoginScreen
│   ├── RegisterScreen
│   └── OnboardingStack (Triagem)
│       ├── GuestSurveyOfferScreen
│       ├── StepRestricoesScreen
│       ├── StepHabilidadeScreen
│       ├── StepPreferenciasScreen
│       └── StepAcessibilidadeScreen
│
└── MainAppStack (Se autenticado ou Visitante ativo)
    ├── MainTabNavigator (Barra de 5 Abas Inferiores)
    │   ├── 🏠 Aba 1: FeedHomeScreen (Feed ForYou, Categorias, Busca)
    │   ├── 🗓️ Aba 2: MealPlannerScreen (Planejador Semanal)
    │   ├── 🤖 Aba 3: AiFridgeScreen (Geladeira Inteligente IA)
    │   ├── 🛒 Aba 4: ShoppingListScreen (Lista de Compras)
    │   └── 👤 Aba 5: ProfileScreen (Perfil, Conquistas, Configurações)
    │
    └── Modal/Detail Stack (Telas sobrepostas em pilha)
        ├── RecipeDetailScreen
        ├── CookingModeScreen (Hands-Free em Tela Cheia)
        ├── CreateRecipeScreen
        ├── CookingHistoryScreen ("Meus Pratos")
        ├── AchievementsScreen (Troféus)
        ├── SubscriptionScreen (Planos & PIX)
        └── RecipeReviewModal (Avaliações Inclusivas)
```

---

## 📋 5. Roadmap de Implementação Recomendado

### 📍 Fase 1: Fundação de Navegação & Modularização
1. Instalar pacotes oficiais: `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`, `react-native-screens`, `react-native-safe-area-context`.
2. Configurar tipagem unificada de rotas em `src/navigation/types.ts`.
3. Modularizar a `HomeScreen.tsx` dividindo-a em telas dedicadas (`FeedHomeScreen`, `AiFridgeScreen`, `ProfileScreen`).

### 📍 Fase 2: Telas de Organização e Rotina
1. Construir `MealPlannerScreen` (Cardápio semanal com 4 refeições/dia).
2. Construir `ShoppingListScreen` (Itens categorizados por corredor de supermercado).
3. Implementar a integração direta de 1 clique entre Planejador $\to$ Lista de Compras.

### 📍 Fase 3: Experiência Culinária Imersiva
1. Construir `RecipeDetailScreen` desacoplada.
2. Construir `CookingModeScreen` em tela cheia com tipografia gigante, timer e suporte a gestos/voz.
3. Construir `RecipeReviewModal` com coleta de tags sensoriais inclusivas.

### 📍 Fase 4: Histórico, Comunidade e Gamificação
1. Construir `CookingHistoryScreen` com galeria de fotos "Meus Pratos" e estatísticas mensais.
2. Construir `AchievementsScreen` com vitrine de conquistas do Mascote Nano.
3. Construir `CreateRecipeScreen` para publicação de receitas da comunidade.

### 📍 Fase 5: Monetização e Integração com a API
1. Construir `SubscriptionScreen` com planos e modal de pagamento PIX.
2. Configurar o cliente HTTP (`src/services/api.ts`) conectando todas as telas aos 15 módulos da API.
