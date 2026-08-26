# 🏛️ Arquitetura do Frontend Web — Projeto Tempera

Este documento descreve a arquitetura, padrões de projeto, diretrizes de estilização e organização de código adotados no aplicativo web **Tempera** (Next.js 16 + React 19 + TypeScript + Tailwind CSS v4).

---

## 🎯 1. Visão Geral e Princípios Arquiteturais

O frontend web do **Tempera** foi projetado para ser uma **Single Page / Multi-Route Progressive Web Application (PWA)** acessível, ultra-rápida e inclusiva.

### 📐 Princípios Norteadores
1. **Next.js App Router (Padrão Oficial)**: Utilização de Server Components para renderização estática/otimizada e Client Components (`'use client'`) para interfaces reativas.
2. **Modularização por Domínio (*Feature-First*)**: Separação clara de componentes, hooks e tipos por funcionalidade de negócio.
3. **Design System Neo-Brutalism Acessível**: Alto contraste, bordas sólidas, sombras marcantes e tipografia moderna e legível.
4. **Isolamento de Estado & Camada de Serviços**: Comunicação desacoplada com a API backend via `src/services/api.ts`.

---

## 🎨 2. Design System & Identidade Visual Oficial

O design system do Tempera é centrado na figura acolhedora do mascote **Nano** (o pintinho cozinheiro) e na estética **Neo-Brutalism Acessível**:

### 🎨 Paleta de Cores Oficial
* 🟡 **Amarelo Tempera (Cor Primária / Corpo do Nano)**: `#FED74C` (RGB: 254, 215, 76)
  - *Uso*: Destaque principal, botões de ação (CTA), headers e cards em evidência.
* 🟧 **Laranja Vivo (Cor Secundária / Bico do Nano)**: `#F57820` (RGB: 245, 120, 32)
  - *Uso*: Fundos de transição, badges de alerta, tags de destaque e elementos secundários.
* ⚪ **Branco Chef (Chapéu do Cozinheiro)**: `#FFFFFF` (RGB: 255, 255, 255)
  - *Uso*: Fundo de cards, áreas de leitura de receitas e texto em botões contrastantes.
* 🌾 **Creme Suave (Fundo Geral da Aplicação)**: `#FFF9F2` (RGB: 255, 249, 242)
  - *Uso*: Background principal que reduz o cansaço visual.
* 🖤 **Preto Contorno (Traços e Olhos do Nano)**: `#0C0A09` (RGB: 12, 10, 9)
  - *Uso*: Textos, títulos, bordas espessas (`border-2` a `border-3`) e sombras sólidas.

### 🖼️ Características do Neo-Brutalism no CSS
* **Bordas**: `border-2 border-[#0C0A09]` ou `border-[3px] border-[#0C0A09]`.
* **Sombras**: `shadow-[3px_3px_0px_0px_#0C0A09]` ou `shadow-[5px_5px_0px_0px_#0C0A09]`.
* **Arredondamento**: Cantos amigáveis com `rounded-2xl` a `rounded-3xl`.
* **Micro-Animações**: Transições de escala e elevação no hover (`hover:translate-x-[-2px] hover:translate-y-[-2px]`).

---

## 📂 3. Estrutura de Diretórios (`frontend/src/`)

```text
frontend/
├── docs/                         # Documentações do frontend web
│   ├── ARQUITETURA.md            # Este documento
│   └── MAPEAMENTO_TELAS.md       # Mapeamento completo de telas e rotas
├── public/                       # Arquivos estáticos públicos (logos, ícones, imagens)
├── src/
│   ├── app/                      # Next.js App Router (Rotas e Páginas)
│   │   ├── (auth)/               # Grupo de rotas de autenticação (login, register)
│   │   ├── (dashboard)/          # Grupo de rotas autenticadas da aplicação
│   │   │   ├── feed/             # Feed principal e catálogo
│   │   │   ├── meal-planner/     # Planejador semanal
│   │   │   ├── shopping-list/    # Lista de compras inteligente
│   │   │   ├── history/          # Histórico e galeria "Meus Pratos"
│   │   │   ├── ai-fridge/        # Geladeira inteligente com IA
│   │   │   ├── achievements/     # Troféus e gamificação
│   │   │   ├── subscription/     # Planos e checkout PIX
│   │   │   └── profile/          # Perfil, restrições e acessibilidade
│   │   ├── recipes/              # Rotas públicas/dinâmicas de receitas
│   │   │   ├── [id]/             # Detalhes da receita e modo cozinha
│   │   │   └── create/           # Criação/envio de novas receitas
│   │   ├── admin/                # Painel de controle e telemetria
│   │   ├── goal/                 # Landing page demonstrativa
│   │   ├── globals.css           # Configurações de Tailwind CSS v4 e animações
│   │   ├── layout.tsx            # Layout raiz da aplicação
│   │   └── page.tsx              # Página inicial (SPA entrypoint)
│   ├── components/               # Componentes de interface reutilizáveis
│   │   ├── auth/                 # Componentes de login, registro e escolha
│   │   ├── common/               # Botões, Modais, Inputs, Badges, Headers
│   │   ├── feed/                 # Cards de receitas, filtros, carrossel
│   │   ├── layout/               # Navbar superior, Sidebar, Footer, BottomNav
│   │   ├── mascot/               # Componente interativo do Mascote Nano
│   │   ├── meal-planner/         # Grade de dias e slots de refeição
│   │   ├── recipes/              # Modo cozinha, timer, player de áudio/voz
│   │   └── shopping-list/        # Listagem por corredores de supermercado
│   ├── constants/                # Tokens de tema e configurações
│   │   └── theme.ts              # Paleta de cores e tipografia
│   ├── data/                     # Dados estáticos e mock inicial
│   │   └── mockRecipes.ts        # Catálogo inicial de receitas
│   ├── hooks/                    # Custom Hooks (useAuth, useVoice, useSpeech)
│   ├── services/                 # Integração HTTP com a API Backend
│   │   └── api.ts                # Cliente Axios / Fetch configurado
│   └── types/                    # Definições de tipos TypeScript compartilhadas
├── package.json
├── tsconfig.json
└── postcss.config.mjs
```

---

## ♿ 4. Acessibilidade & Inclusão na Web

1. **Acessibilidade Sensorial**:
   - Suporte a filtros de aversão a texturas alimentares no feed de receitas.
2. **Acessibilidade Motora & Modo Cozinha**:
   - Botões com áreas de clique amplas (mínimo $48\times 48\text{px}$).
   - Modo de preparo em tela cheia com letras grandes para visualização à distância.
   - Integração com a **Web Speech API** nativa do navegador para leitura em voz alta das instruções de preparo.
3. **Acessibilidade Visual**:
   - Alto contraste em conformidade com as diretrizes **WCAG AAA**.
   - Tags semânticas HTML5 (`<main>`, `<nav>`, `<article>`, `<header>`, `<section>`).
   - Todos os inputs com labels visíveis e foco acessível com anel preto de contorno.
