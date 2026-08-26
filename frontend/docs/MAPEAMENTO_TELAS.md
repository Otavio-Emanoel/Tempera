# 🌐 Mapeamento e Plano de Telas do Frontend Web — Tempera

Este documento apresenta o diagnóstico completo entre o **Backend (API)** e o **Frontend Web (Next.js 16 + React 19 + Tailwind CSS v4)** do **Tempera**, detalhando todas as telas existentes, as novas telas a serem criadas, a arquitetura de rotas do Next.js App Router e o roadmap de implementação.

---

## 🎯 1. Visão Geral e Alinhamento

O frontend web do Tempera foi concebido para oferecer uma experiência gastronômica inclusiva, acessível e visualmente impressionante no navegador (Desktop, Tablet e Mobile Web), aplicando a identidade visual **Neo-Brutalism Acessível** com o mascote **Nano**.

---

## 🔍 2. Diagnóstico do Estado Atual do Frontend Web

### 🟢 2.1 O que temos implementado hoje:
1. **Entrada Interativa & Onboarding (`src/app/page.tsx`)**:
   - 🎬 **`SplashScreen`**: Abertura com animação do Mascote Nano.
   - 🔑 **`AuthChoiceScreen`**: Seleção entre Login, Cadastro e Modo Visitante.
   - 🚪 **`LoginScreen`**: Formulário de login com e-mail/senha.
   - 📝 **`RegisterScreen`**: Formulário de cadastro com nome, e-mail e senha.
   - 🍲 **`FeedScreen`**:
     - Aba Início: Banner da "Receita do Dia" (IA), carrossel de 8 categorias gastronômicas estilo iFood, lista rápida de receitas mockadas.
     - Aba Busca: Histórico de pesquisas recentes e tags de filtro.
     - Aba Geladeira IA: Entrada de ingredientes e gerador simulado.
     - Aba Hands-Free: Tutorial ilustrado de comandos de gestos e voz.
     - Aba Perfil: Avatar, tags de restrições salvas, estatísticas e logout.
     - Modal de Receita: Detalhes, ingredientes e modo básico de preparo.
2. **Landing Page Demonstrativa (`src/app/goal/page.tsx`)**:
   - Página interativa de apresentação do projeto com simulador de IA, interações do Mascote Nano e demonstração dos pilares de acessibilidade.

---

## 🆕 3. Mapeamento Completo de Telas Web a Criar

Para integrar e refletir os **15 módulos de negócio da API**, mapeamos as **13 páginas e fluxos web** detalhados a seguir:

---

### 🗓️ 3.1 Planejador Semanal de Refeições Web (`app/meal-planner/page.tsx`)
* **Módulo na API**: `GET/PUT /api/meal-planner`, `POST /api/meal-planner/generate-ai-plan`
* **Rota Web**: `/meal-planner`
* **Elementos Visuais e Funcionalidades**:
  * **Calendário Semanal em Grade (Desktop/Tablet)**: Visualização dos 7 dias da semana (Segunda a Domingo) dispostos lado a lado.
  * **4 Slots de Refeição por Dia**: 🌅 *Café da Manhã*, ☀️ *Almoço*, ☕ *Lanche*, 🌙 *Jantar*.
  * **Botão Mágico com IA**: *"✨ Gerar Cardápio Semanal com IA"* (calcula automaticamente as 28 refeições respeitando alérgenos e aversões de textura cadastradas no perfil).
  * **Ação Rápida de Exportação**: *"🛒 Exportar Tudo para a Lista de Compras (1-Clique)"* (consolida e soma todos os ingredientes da semana).
  * Cards arrastáveis ou substituíveis para cada refeição.

---

### 🛒 3.2 Lista de Compras Inteligente Web (`app/shopping-list/page.tsx`)
* **Módulo na API**: `/api/shopping-list`
* **Rota Web**: `/shopping-list`
* **Elementos Visuais e Funcionalidades**:
  * **Organização por Corredores de Supermercado**:
    - 🥦 *Hortifrúti* (Legumes, verduras e frutas frescas)
    - 🥩 *Carnes & Proteínas* (Aves, peixes e cortes)
    - 🥫 *Mercearia & Grãos* (Arroz, azeite, farinhas especiais sem glúten)
    - 🧀 *Laticínios & Derivados* (Queijos zero lactose, leites vegetais)
    - 🌿 *Temperos & Especiarias*
  * Checkboxes interativos com efeito tachado/riscado no item comprado.
  * **Barra de Progresso**: Percentual de compras concluídas no carrinho.
  * Input de adição rápida de novos itens e botão *"Limpar Comprados"*.

---

### 📸 3.3 Histórico de Preparos & Galeria "Meus Pratos" (`app/history/page.tsx`)
* **Módulo na API**: `GET/POST /api/history`, `GET /api/history/monthly-stats`
* **Rota Web**: `/history`
* **Elementos Visuais e Funcionalidades**:
  * **Mosaico Visual "Meus Pratos"**: Galeria de fotos reais em alta resolução tiradas pelo usuário ao concluir suas receitas.
  * **Card de Estatísticas Mensais**:
    - Total de pratos cozinhados no mês.
    - Índice de Conformidade Inclusiva (ex: *"100% de pratos sem glúten em Agosto"*).
    - Tags culinárias mais consumidas.
  * **Linha do Tempo Culinária**: Registro com notas pessoais, tempo gasto e badge de uso do modo *Hands-Free*.

---

### 🤖 3.4 Geladeira Inteligente com IA Dedicada (`app/ai-fridge/page.tsx`)
* **Módulo na API**: `/api/ai/smart-fridge`, `/api/ai/quota-status`, `/api/ai/rewarded-ad-bonus`
* **Rota Web**: `/ai-fridge`
* **Elementos Visuais e Funcionalidades**:
  * **Bancada Visual de Ingredientes**: Adição de chips de ingredientes disponíveis na despensa/geladeira.
  * **Controle de Cota Diária**: Indicador visual de receitas com IA disponíveis hoje (3 gratuitas/dia ou ilimitadas para assinantes).
  * **Botão de Anúncio Premiado**: *"Assistir vídeo curto (+1 receita bônus hoje)"*.
  * **Card da Receita Gerada pela IA**: Exibição estruturada com tempo, dificuldade, lista de substituições seguras e botão *"Cozinhar Agora"*.

---

### 🍳 3.5 Página de Detalhes da Receita (`app/recipes/[id]/page.tsx`)
* **Módulo na API**: `GET /api/recipes/:id`
* **Rota Web**: `/recipes/[id]`
* **Elementos Visuais e Funcionalidades**:
  * Hero com imagem de capa em alta definição, selo de receita oficial e badge do `matchScore` do ForYou.
  * **Tabela Nutricional Completa**: Calorias, carboidratos, proteínas, gorduras e fibras.
  * **Lista de Ingredientes com Ajuste de Porções**: Seletor de porções (+ / -) que recalcula automaticamente as quantidades dos ingredientes.
  * Botão de destaque CTA: **"👨‍🍳 Iniciar Modo Cozinha Hands-Free"**.
  * Seção de avaliações da comunidade e destaques inclusivos.

---

### 🖐️ 3.6 Modo Cozinha em Tela Cheia (*Fullscreen Cooking Mode*) (`app/recipes/[id]/cook/page.tsx`)
* **Módulo na API**: `GET /api/recipes/:id/next-step`
* **Rota Web**: `/recipes/[id]/cook`
* **Elementos Visuais e Funcionalidades**:
  * **Interface Imersiva Distrações-Zero**: Fundo claro com tipografia gigante em alto contraste para leitura à distância na bancada da pia.
  * **Cronômetro Integrado com Alarme**: Timer em tempo real para etapas com tempo determinado.
  * **Leitura em Voz Alta (Web Speech API)**: Botão de sintetizador de voz que lê a instrução atual em áudio.
  * Navegação por teclado/gestos (Seta Direita $\to$ Próximo Passo).
  * Botão final: **"Concluir Receita"** (salva no histórico e abre o modal de avaliação e troféus).

---

### ⭐ 3.7 Modal / Seção de Avaliação Inclusiva (`RecipeReviewModal.tsx`)
* **Módulo na API**: `POST /api/recipes/:id/reviews`
* **Elementos Visuais e Funcionalidades**:
  * Classificação de 1 a 5 estrelas.
  * **Seleção de Tags Inclusivas Sensoriais**:
    - 🌿 *Apta sem Lactose* | 🌾 *Apta sem Glúten* | 🥄 *Textura Suave/Macia* | 🥨 *Textura Crocante*
    - 👶 *Fácil para Iniciantes* | 🧂 *Baixo Sódio* | 🖐️ *Acessibilidade Motora*
  * Upload da foto do prato final e campo de depoimento.

---

### 🏆 3.8 Central de Conquistas & Gamificação do Nano (`app/achievements/page.tsx`)
* **Módulo na API**: `GET /api/gamification/achievements`
* **Rota Web**: `/achievements`
* **Elementos Visuais e Funcionalidades**:
  * Vitrine de troféus organizados por categoria (*Marcos, Acessibilidade, Nutrição, Agilidade*).
  * Troféus conquistados com animações brilhantes e data de desbloqueio; troféus bloqueados com efeito fosco.
  * Painel de nível do usuário (ex: *"Nível 3: Mestre Culinário"*) com barra de progresso e mensagens motivacionais do mascote Nano.

---

### ➕ 3.9 Estúdio de Criação de Receitas da Comunidade (`app/recipes/create/page.tsx`)
* **Módulo na API**: `POST /api/recipes`, `POST /api/media/upload`
* **Rota Web**: `/recipes/create`
* **Elementos Visuais e Funcionalidades**:
  * Formulário passo a passo para publicação de receitas.
  * Cadastro de ingredientes com unidade de medida.
  * Cadastro das instruções de preparo com tempo estimado por passo.
  * Seleção de alérgenos e tags sensoriais de textura.
  * Upload de foto com prévia instantânea e conversão automática para WebP.

---

### 💳 3.10 Assinaturas & Checkout PIX (`app/subscription/page.tsx`)
* **Módulo na API**: `GET/POST /api/payments/*`
* **Rota Web**: `/subscription`
* **Elementos Visuais e Funcionalidades**:
  * Tabela comparativa dos planos: **Gratuito** vs **Tempera Chef Ilimitado**.
  * Seleção de plano Mensal (R$ 14,90) ou Anual (R$ 119,90 com 33% de desconto).
  * Modal de pagamento com **QR Code dinâmico do PIX**, código Copia-e-Cola e cronômetro de expiração de 30 minutos.
  * Botão de teste Sandbox para simulação do TCC.

---

### 👑 3.11 Painel Administrativo & Telemetria Web (`app/admin/page.tsx`)
* **Módulo na API**: `GET /api/admin/metrics`, `GET /api/admin/users`, `PATCH /api/admin/users/:uid/role`
* **Rota Web**: `/admin`
* **Elementos Visuais e Funcionalidades**:
  * **Visão de Torre de Controle**:
    - Gráfico de percentis de latência HTTP ($p50$, $p95$, $p99$).
    - Contador de ataques e anomalias bloqueados pelo Security Shield.
    - Monitoramento de chamadas e latência da IA (Ollama / Gemini).
    - Uso de memória Heap e RSS do servidor.
  * **Gestão de Usuários**: Tabela com busca, status de assinatura e botão para promover/rebaixar para `ADMIN`.

---

### ⚙️ 3.12 Configurações de Perfil, Restrições & Acessibilidade (`app/profile/page.tsx`)
* **Módulo na API**: `GET/PATCH /api/auth/profile`
* **Rota Web**: `/profile`
* **Elementos Visuais e Funcionalidades**:
  * Edição de alérgenos, intolerâncias e condições crônicas.
  * **Matriz de Aversões a Texturas Sensoriais** (Crocante, Pastoso, Viscoso, etc.).
  * Ajustes de acessibilidade: modo de alto contraste e preferências de tamanho de fonte.

---

## 🗺️ 4. Arquitetura de Rotas Proposta (Next.js App Router)

```text
src/app/
├── layout.tsx                    # Shell global (Header, Footer, ToastProvider)
├── page.tsx                      # Landing / SPA Entrypoint (Feed & Onboarding)
├── (auth)/
│   ├── login/page.tsx            # Página de Login dedicada
│   └── register/page.tsx         # Página de Cadastro dedicada
├── feed/page.tsx                 # Feed principal com algoritmo ForYou e categorias
├── meal-planner/page.tsx         # Planejador semanal de refeições
├── shopping-list/page.tsx        # Lista de compras inteligente
├── history/page.tsx              # Histórico e galeria "Meus Pratos"
├── ai-fridge/page.tsx            # Geladeira inteligente com IA
├── achievements/page.tsx         # Central de conquistas e gamificação
├── subscription/page.tsx         # Planos de assinatura e checkout PIX
├── profile/page.tsx              # Perfil, restrições e acessibilidade
├── admin/page.tsx                # Painel de controle e telemetria
└── recipes/
    ├── [id]/
    │   ├── page.tsx              # Detalhes da receita
    │   └── cook/page.tsx         # Modo cozinha em tela cheia (Hands-Free)
    └── create/page.tsx           # Criação e envio de nova receita
```

---

## 📋 5. Roadmap de Implementação Recomendado para o Frontend Web

### 📍 Fase 1: Estruturação das Rotas & Navegação Global
1. Criar a barra de navegação superior (**Navbar**) e o rodapé (**Footer**) compartilhados em `src/components/layout/`.
2. Estruturar as rotas no Next.js App Router (`/feed`, `/meal-planner`, `/shopping-list`, `/ai-fridge`, `/history`, `/profile`).

### 📍 Fase 2: Telas de Organização e Rotina
1. Construir a página do **Planejador Semanal (`/meal-planner`)** com grade de 7 dias e botão de IA.
2. Construir a página da **Lista de Compras (`/shopping-list`)** com divisão por corredores e sincronização com o planejador.

### 📍 Fase 3: Experiência Culinária & Modo Hands-Free
1. Construir a página de **Detalhes da Receita (`/recipes/[id]`)** com tabela nutricional.
2. Construir o **Modo Cozinha em Tela Cheia (`/recipes/[id]/cook`)** com letras grandes, timer e sintetizador de voz (Web Speech API).
3. Construir o **Modal de Avaliações Inclusivas** com tags sensoriais.

### 📍 Fase 4: IA, Comunidade e Gamificação
1. Construir a página da **Geladeira Inteligente com IA (`/ai-fridge`)** com cota e anúncio premiado.
2. Construir a galeria **"Meus Pratos" e Histórico (`/history`)**.
3. Construir a página de **Conquistas (`/achievements`)** e o estúdio de **Criação de Receitas (`/recipes/create`)**.

### 📍 Fase 5: Monetização, Governança & Conexão com a API
1. Construir a página de **Assinaturas & Checkout PIX (`/subscription`)**.
2. Construir o **Painel Administrativo & Telemetria (`/admin`)**.
3. Conectar todas as telas aos 15 módulos da API backend via `src/services/api.ts`.
