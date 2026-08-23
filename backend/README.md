# 🍳 Tempera API — Backend

[![TypeScript](https://img.shields.io/badge/TypeScript-5.5+-blue.svg)](https://www.typescriptlang.org/)
[![Fastify](https://img.shields.io/badge/Fastify-4.28+-black.svg)](https://fastify.dev/)
[![Vitest](https://img.shields.io/badge/Tests-149%20Passing-brightgreen.svg)](https://vitest.dev/)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](https://opensource.org/licenses/ISC)

> **Backend modular de alta performance e segurança em camadas para o ecossistema Tempera — O Guia Gastronômico Inclusivo e Acessível.**

---

## 📖 Documentações Detalhadas

* 📋 **[Manual de Regras de Negócio e Algoritmos](file:///home/otavioemanoel/Imagens/tcc/Dev/Tempera/backend/docs/regras-de-negocio.md)** — Detalhamento das fórmulas de scoring do ForYou, motor inclusivo, cota de IA, gamificação e segurança.
* 🌐 **[Referência Completa de Endpoints da API](file:///home/otavioemanoel/Imagens/tcc/Dev/Tempera/backend/docs/api-endpoints.md)** — Documentação de todos os 15 módulos REST, schemas de entrada/saída, parâmetros e códigos HTTP.
* 🏛️ **[Arquitetura e Padrões](file:///home/otavioemanoel/Imagens/tcc/Dev/Tempera/backend/docs/architecture.md)** — Padrão de Monólito Modular por Domínio.

---

## ✨ Principais Funcionalidades

- 🥗 **Motor de Inclusão Alimentar**: Filtro automático por 8 alérgenos universais, doenças crônicas (Diabetes, Hipertensão, Celíacos) e aversões sensoriais a texturas.
- 🎯 **Algoritmo de Feed Personalizado (*ForYou*)**: Ranqueamento contextual inteligente por horário do dia (Café, Almoço, Lanche, Jantar) e afinidade de tags.
- 🤖 **Geladeira Inteligente com IA Híbrida ($0 Custo)**:
  - **Local & Offline**: Suporte nativo ao **Ollama (`qwen2.5:1.5b`)** para execução offline com custo zero.
  - **Nuvem Fallback**: Integração transparente com a **Gemini 1.5 Flash API**.
- 🗓️ **Planejador Semanal de Refeições (*Meal Planner*)**: Agenda semanal de 7 dias com 4 refeições/dia, geração automática via IA e exportação em 1 clique para a Lista de Compras.
- 📸 **Histórico & "Meus Pratos"**: Galeria de fotos de pratos preparados, controle de notas pessoais e estatísticas mensais de conformidade nutricional.
- ⭐ **Avaliações Inclusivas**: Avaliação com feedback sensorial (textura suave, apta sem lactose, fácil para iniciantes) e recálculo automático em tempo real.
- 🏆 **Gamificação & Mascote Nano**: Desbloqueio automático de conquistas e mensagens de incentivo.
- 📬 **Fila de Tarefas Assíncronas (*Job Queue*)**: Processamento em segundo plano non-blocking com retentativas automáticas, backoff exponencial e isolamento seguro de tenant (Anti-BOLA/IDOR).
- 🖼️ **Pipeline de Mídia Seguro**: Validação de Magic Bytes, remoção de GPS/EXIF e conversão para WebP.
- 💳 **Sistema de Assinaturas & PIX**: Gestão de planos com QR Code dinâmico e modo Sandbox para testes no TCC.
- 🛡️ **Zero-Trust Security Shield**:
  - Escudo Anti-Prompt Injection.
  - Bloqueio Anti-Prototype Pollution e profundidade máxima de JSON $\le 6$.
  - Rate Limiting em duas camadas (`account:UID` e `device:IP`).
  - Proteção contra Replay Attacks com janela de $\pm 120\text{s}$ e rastreamento `X-Request-Id`.
- 📊 **Observabilidade Total**:
  - Exportador universal **Prometheus / OpenMetrics** em `GET /metrics`.
  - Painel de telemetria com percentis de latência ($p50$, $p95$, $p99$) em `GET /api/admin/metrics`.

---

## 🛠️ Tecnologias & Ferramentas

| Componente | Tecnologia |
| :--- | :--- |
| **Runtime & Servidor** | Node.js (ESM) + Fastify v4 |
| **Linguagem** | TypeScript 5.5+ |
| **Validação de Dados** | Zod 3.23+ |
| **Banco de Dados & Auth** | Google Cloud Firestore & Firebase Auth |
| **Processamento de Imagens** | Sharp (Conversão WebP e remoção de EXIF) |
| **Inteligência Artificial** | Ollama (Local qwen2.5) / Google Gemini API via Vercel AI SDK |
| **Testes Automatizados** | Vitest (149 testes unitários) |
| **Documentação Interativa** | Swagger / OpenAPI 3.0 via `@fastify/swagger-ui` |

---

## 🚀 Como Executar Localmente

### 1. Pré-requisitos
* Node.js 20+ instalado
* NPM ou PNPM
* (Opcional para IA local): [Ollama](https://ollama.ai) instalado

### 2. Instalação
```bash
cd backend
npm install
```

### 3. Configuração de Variáveis de Ambiente
Copie o arquivo de exemplo:
```bash
cp .env.example .env
```

### 4. Executando a API em Modo Desenvolvimento
```bash
npm run dev
```
A API estará rodando em: `http://localhost:3000`
A documentação interativa Swagger estará acessível em: `http://localhost:3000/documentation`

---

## 🤖 Executando a IA Localmente ($0 Custo com Ollama)

Para utilizar a **Geladeira Inteligente** 100% offline e sem custos de API durante o desenvolvimento ou apresentação do TCC:

```bash
# 1. Baixar o modelo ultraleve qwen2.5:1.5b
npm run ai:pull

# 2. Iniciar o serviço do Ollama
npm run ai:serve

# 3. Testar a IA local via script CLI
npm run ai:test
```

---

## 🧪 Executando os Testes Automatizados

A API possui **149 testes unitários** cobrindo todos os módulos de negócio, plugins e escudos de segurança:

```bash
# Executar todos os testes
npm run test

# Executar testes em modo observação (watch)
npm run test:watch
```

---

## 🏛️ Estrutura de Diretórios

```text
backend/
├── docs/                     # Documentações complementares de regras e endpoints
│   ├── regras-de-negocio.md  # Manual completo de regras de negócio
│   ├── api-endpoints.md      # Catálogo e guia de endpoints REST
│   └── architecture.md       # Diretrizes de arquitetura
├── src/
│   ├── config/               # Configuração do ambiente (env.ts, firebase.ts)
│   ├── errors/               # Padronização de erros (AppError.ts, errorCodes.ts)
│   ├── modules/              # Módulos de domínio da aplicação
│   │   ├── admin/            # Métricas e governança
│   │   ├── ai/               # Geladeira inteligente e sanitização de prompts
│   │   ├── auth/             # Autenticação, perfis e restrições
│   │   ├── categories/       # Categorias gastronômicas
│   │   ├── favorites/        # Favoritos
│   │   ├── gamification/     # Conquistas e pontuação
│   │   ├── health/           # Healthcheck
│   │   ├── history/          # Histórico de preparos e "Meus Pratos"
│   │   ├── jobs/             # Fila de tarefas assíncronas
│   │   ├── meal-planner/     # Planejador semanal de refeições
│   │   ├── media/            # Upload seguro e conversão de mídias
│   │   ├── metrics/          # Coletor de telemetria e Prometheus
│   │   ├── payments/         # Assinaturas e PIX
│   │   ├── recipes/          # Catálogo de receitas e ForYou
│   │   ├── reviews/          # Avaliações inclusivas
│   │   └── shopping-list/    # Lista de compras inteligente
│   ├── plugins/              # Plugins do Fastify (auth, cors, rate-limit, security-shield, metrics)
│   ├── routes/               # Indexador de rotas da aplicação
│   ├── app.ts                # Fábrica e configuração do servidor Fastify
│   └── server.ts             # Ponto de entrada (Entrypoint HTTP)
├── package.json
└── tsconfig.json
```
