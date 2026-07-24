# 🏛️ Arquitetura do Backend - Projeto Tempera

Este documento descreve a padronização e estruturação arquitetural adotada no backend do projeto **Tempera** (Fastify + TypeScript).

---

## 🎯 Modelo Arquitetural: Monólito Modular por Domínio

Para atender aos prazos do TCC e garantir alta legibilidade, manutenibilidade e separação de responsabilidades sem a complexidade excessiva de uma Arquitetura Hexagonal pura ou microsserviços, adotamos o padrão de **Monólito Modular baseado em Domínios/Funcionalidades (Feature-based Modular Architecture)**.

---

## 📂 Estrutura de Diretórios (`backend/src/`)

```text
src/
├── @types/            # Extensões de tipos globais do TypeScript (Fastify, Firebase, etc.)
├── config/            # Configurações globais e validação de ambiente (env.ts, firebase.ts)
├── plugins/           # Plugins globais do Fastify (cors.ts, swagger.ts, auth.ts)
├── middlewares/       # Middlewares globais (autenticação, tratamento de erros)
├── modules/           # 📦 MÓDULOS DE NEGÓCIO (Cada funcionalidade/domínio em sua pasta)
│   ├── auth/          # Módulo de Autenticação e Usuários
│   ├── recipes/       # Módulo de Receitas, Filtros & Seletividade Alimentar
│   ├── ai/            # Módulo de Integração com IA (Gemini API + LangChain.js)
│   └── voice/         # Módulo de apoio para comandos de voz
├── routes/            # Rotas globais
│   ├── index.ts       # Indexador das rotas globais
├── services/          # Serviços compartilhados / integrações globais de terceiros
├── utils/             # Funções utilitárias e helpers reutilizáveis
├── app.ts             # Fábrica e configuração do servidor Fastify
└── server.ts          # Ponto de entrada (inicialização do servidor HTTP)
```

---

## 🧩 Anatomia de um Módulo (`src/modules/<nome_modulo>/`)

Cada módulo encapsula todas as partes necessárias para o funcionamento de uma funcionalidade:

- **`*.routes.ts`**: Declaração das rotas HTTP e associação com os controllers.
- **`*.controller.ts`**: Camada de transporte HTTP (recebe a requisição, aciona o service e envia a resposta).
- **`*.service.ts`**: **Lógica de negócio pura** (regras da aplicação, cálculo de filtros, consultas ao banco/APIs externas).
- **`*.schema.ts`**: Schemas Zod de validação das requisições (body, params, query) e definições do Swagger/OpenAPI.

---

## 📝 Descrição dos Módulos Principais

### 1. `modules/recipes/` (Receitas & Seletividade)
- **Responsabilidade**: Gerenciamento de receitas, cálculo de substituições de ingredientes, aplicação de filtros para restrições alimentares (alergias, intolerâncias, preferências e aversões a texturas).

### 2. `modules/ai/` (Assistente com IA)
- **Responsabilidade**: Integração com Gemini API e LangChain.js. Processa perguntas sobre receitas, adaptação de cardápios inclusivos e sugestões personalizadas de refeições.

### 3. `modules/auth/` (Autenticação)
- **Responsabilidade**: Validação de tokens de autenticação via Firebase Auth e gerenciamento de perfis de usuários com suas restrições cadastradas.

---

## 💡 Diretrizes de Integração com Frontend/Mobile

1. **Navegação por Gestos (MediaPipe) e Voz (Web Speech API)**:
   - O processamento de imagem/visão computacional e síntese/reconhecimento de voz ocorrem **diretamente no cliente** (Web/Mobile) para evitar sobrecarga de rede e alta latência no servidor.
   - O backend recebe apenas as requisições normais de API resultantes dessas interações (ex: requisição `GET /api/recipes/next-step`).

2. **Documentação**:
   - Todas as rotas devem possuir schemas configurados para que a documentação seja gerada automaticamente pelo Swagger em `/docs`.
