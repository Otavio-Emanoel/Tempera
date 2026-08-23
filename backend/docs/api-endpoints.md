# 🌐 Referência Completa de Endpoints da API — Tempera

A API do **Tempera** é estruturada seguindo o padrão RESTful sobre **Fastify + TypeScript**, com schemas estritos do **Zod** e especificação **OpenAPI 3.0 / Swagger** acessível em `/documentation`.

---

## 🔒 Cabeçalhos Globais & Autenticação

### 1. Autenticação Bearer Token
A maioria dos endpoints protegidos requer o cabeçalho HTTP padrão:
```http
Authorization: Bearer <FIREBASE_ID_TOKEN>
```

### 2. Cabeçalhos de Segurança & Rastreamento
* `X-Request-Id`: Identificador UUID único gerado para cada requisição para rastreamento forense.
* `X-Timestamp`: (Opcional) Timestamp ISO para validação contra Replay Attacks dentro de uma janela de $\pm 120\text{ segundos}$.

---

## 📑 Sumário de Módulos da API

1. [🟢 Saúde e Métricas (`/api/health`, `/metrics`)](#1-saúde-e-métricas)
2. [👤 Autenticação e Perfis (`/api/auth`)](#2-autenticação-e-perfis)
3. [👑 Administração e Governança (`/api/admin`)](#3-administração-e-governança)
4. [🍲 Catálogo de Receitas & ForYou (`/api/recipes`)](#4-catálogo-de-receitas--foryou)
5. [🏷️ Categorias Gastronômicas (`/api/categories`)](#5-categorias-gastronômicas)
6. [⭐ Avaliações Inclusivas (`/api/recipes/:id/reviews`)](#6-avaliações-inclusivas)
7. [❤️ Favoritos (`/api/recipes/favorites`)](#7-favoritos)
8. [🗓️ Planejador Semanal (`/api/meal-planner`)](#8-planejador-semanal)
9. [🍳 Histórico & "Meus Pratos" (`/api/history`)](#9-histórico--meus-pratos)
10. [🛒 Lista de Compras (`/api/shopping-list`)](#10-lista-de-compras)
11. [🏆 Gamificação e Conquistas (`/api/gamification`)](#11-gamificação-e-conquistas)
12. [🤖 Assistente com IA (`/api/ai`)](#12-assistente-com-ia)
13. [📸 Upload & Mídia (`/api/media`)](#13-upload--mídia)
14. [💳 Pagamentos & Assinaturas (`/api/payments`)](#14-pagamentos--assinaturas)
15. [📬 Fila de Tarefas Assíncronas (`/api/jobs`)](#15-fila-de-tarefas-assíncronas)

---

## 1. Saúde e Métricas

### `GET /api/health`
Retorna o status operacional do servidor, uptime e timestamp.
* **Autenticação**: Pública (Sem Auth).
* **Resposta `200 OK`**:
```json
{
  "status": "ok",
  "timestamp": "2026-08-23T04:20:00.000Z",
  "uptime": 1420.5
}
```

### `GET /metrics`
Exporta métricas de telemetria no formato padrão Prometheus / OpenMetrics.
* **Autenticação**: Pública (Para agentes de scraping do Prometheus).
* **Resposta `200 OK`**: Texto plano formatado para Prometheus.

---

## 2. Autenticação e Perfis (`/api/auth`)

### `POST /api/auth/register`
Cadastra um novo usuário e perfil com suas restrições e alérgenos.
* **Autenticação**: Pública.
* **Body**:
```json
{
  "email": "maria@tempera.com.br",
  "password": "SenhaSegura123!",
  "displayName": "Maria Silva",
  "allergens": ["Glúten", "Lactose"],
  "chronicConditions": ["Doença Celíaca"],
  "textureAversions": ["Viscoso/Gelatinoso"],
  "skillLevel": "INTERMEDIATE"
}
```
* **Resposta `201 Created`**: Retorna o perfil cadastrado e token de sessão.

### `GET /api/auth/profile`
Obtém o perfil completo do usuário autenticado.
* **Autenticação**: 🔒 Requer Auth.
* **Resposta `200 OK`**: Dados do perfil, restrições, conquistas e assinatura.

### `PATCH /api/auth/profile`
Atualiza preferências, restrições ou dados cadastrais do usuário logado.
* **Autenticação**: 🔒 Requer Auth.
* **Resposta `200 OK`**: Perfil atualizado.

---

## 3. Administração e Governança (`/api/admin`)

### `GET /api/admin/users`
Lista todos os usuários registrados no sistema.
* **Autenticação**: 👑 Apenas Administrador (`role: ADMIN`).
* **Resposta `200 OK`**: `{ "total": 150, "users": [...] }`.

### `PATCH /api/admin/users/:uid/role`
Promove ou rebaixa o cargo de um usuário (`USER` ou `ADMIN`).
* **Autenticação**: 👑 Apenas Administrador.
* **Body**: `{ "role": "ADMIN" }`.
* **Resposta `200 OK`**.

### `GET /api/admin/metrics`
Painel telemetria consolidado com percentis de latência ($p50$, $p95$, $p99$), estatísticas de IA, eventos de segurança bloqueados e uso de memória.
* **Autenticação**: 👑 Apenas Administrador.
* **Resposta `200 OK`**.

---

## 4. Catálogo de Receitas & ForYou (`/api/recipes`)

### `GET /api/recipes`
Busca e lista receitas do catálogo filtradas automaticamente pelas restrições do usuário.
* **Autenticação**: 🔒 Requer Auth.
* **Query Params**:
  - `search`: Texto de busca por título.
  - `tags`: Tags separadas por vírgula (`vegano,rapido`).
  - `limit`: Quantidade por página (padrão 20).
  - `cursor`: Cursor para paginação eficiente.
* **Resposta `200 OK`**: `{ "items": [...], "nextCursor": "abc123" }`.

### `GET /api/recipes/for-you`
Retorna o feed inteligente personalizado com base no horário local e preferências.
* **Autenticação**: 🔒 Requer Auth.
* **Query Params**: `clientHour` (0 a 23).
* **Resposta `200 OK`**:
```json
{
  "timePeriod": "LUNCH",
  "timeLabel": "Hora do Almoço",
  "items": [
    {
      "id": "rec-123",
      "title": "Salmão com Crosta de Ervas",
      "matchScore": 95,
      "recommendationReason": "Perfeito para seu almoço e sem glúten"
    }
  ]
}
```

### `GET /api/recipes/:id`
Retorna detalhes completos de uma receita por ID.
* **Autenticação**: 🔒 Requer Auth.

### `GET /api/recipes/:id/next-step`
Apoio para navegação por voz ou gestos passo a passo.
* **Autenticação**: 🔒 Requer Auth.
* **Query Params**: `currentStep` (número).
* **Resposta `200 OK`**: Retorna a instrução do próximo passo e tempo estimado.

### `POST /api/recipes`
Publica uma nova receita na comunidade (ou com selo oficial se for Admin).
* **Autenticação**: 🔒 Requer Auth.
* **Resposta `201 Created`**.

### `PATCH /api/recipes/:id` & `DELETE /api/recipes/:id`
Edita ou remove uma receita existente (autorizado apenas para o autor ou administradores).

---

## 5. Categorias Gastronômicas (`/api/categories`)

### `GET /api/categories`
Lista as categorias gastronômicas com cores e ícones.
* **Autenticação**: Pública.

---

## 6. Avaliações Inclusivas (`/api/recipes/:id/reviews`)

### `GET /api/recipes/:id/reviews`
Retorna o sumário de avaliações, distribuição de estrelas e as 3 principais tags inclusivas votadas.
* **Autenticação**: Pública / Usuário.

### `POST /api/recipes/:id/reviews`
Cria ou atualiza a avaliação do usuário autenticado para a receita.
* **Autenticação**: 🔒 Requer Auth.
* **Body**:
```json
{
  "rating": 5,
  "comment": "Muito saboroso e realmente não causou nenhum desconforto!",
  "inclusiveTags": ["APTA_SEM_LACTOSE", "TEXTURA_SUAVE_MACIA"],
  "photoUrl": "https://storage.googleapis.com/..."
}
```

### `DELETE /api/recipes/:id/reviews`
Exclui a avaliação (permitido ao autor ou Administrador).

---

## 7. Favoritos (`/api/recipes/favorites`)

### `GET /api/recipes/favorites`
Lista todas as receitas favoritadas pelo usuário logado.

### `POST /api/recipes/favorites/:id`
Alterna status de favorito (adiciona se não favoritada, remove se já estiver favoritada).

### `GET /api/recipes/favorites/:id/status`
Verifica se uma receita específica está nos favoritos do usuário.

---

## 8. Planejador Semanal (`/api/meal-planner`)

### `GET /api/meal-planner`
Obtém o plano semanal de refeições atual do usuário (Segunda a Domingo, 4 slots/dia).

### `PUT /api/meal-planner`
Salva ou atualiza manualmente o planejamento semanal.

### `POST /api/meal-planner/generate-ai-plan`
Preenche automaticamente os 7 dias com receitas seguras baseadas nas restrições do usuário.

### `POST /api/meal-planner/to-shopping-list`
Exporta todos os ingredientes do cardápio semanal para a Lista de Compras em lote com 1 clique.

---

## 9. Histórico & "Meus Pratos" (`/api/history`)

### `GET /api/history`
Lista o histórico cronológico de preparos e pratos cozinhados pelo usuário.

### `POST /api/history`
Registra a conclusão de um prato com foto, nota pessoal e flag de uso Hands-Free.

### `GET /api/history/monthly-stats`
Retorna estatísticas nutricionais e índice de conformidade inclusiva do mês.

---

## 10. Lista de Compras (`/api/shopping-list`)

### `GET /api/shopping-list`
Obtém os itens da lista de compras agrupados por categoria de supermercado (Hortifrúti, Mercearia, Carnes, etc.).

### `POST /api/shopping-list/items`
Adiciona um novo item à lista.

### `PATCH /api/shopping-list/items/:id/toggle`
Marca ou desmarca um item como comprado no supermercado.

### `DELETE /api/shopping-list/items/:id` & `DELETE /api/shopping-list/clear-checked`
Remove um item ou limpa todos os itens já comprados.

---

## 11. Gamificação e Conquistas (`/api/gamification`)

### `GET /api/gamification/achievements`
Lista o catálogo de troféus e quais foram desbloqueados pelo usuário.

### `POST /api/gamification/complete-recipe/:id`
Registra o preparo da receita, calcula os critérios de desbloqueio e retorna a mensagem comemorativa do mascote Nano.

---

## 12. Assistente com IA (`/api/ai`)

### `POST /api/ai/smart-fridge`
Gera receita com base nos ingredientes que o usuário tem na geladeira, respeitando restrições alimentares e cota diária.
* **Autenticação**: 🔒 Requer Auth.
* **Body**:
```json
{
  "ingredients": ["ovos", "tomate", "queijo sem lactose", "orégano"],
  "skillLevel": "BEGINNER"
}
```

### `POST /api/ai/adapt-recipe`
Adapta uma receita existente para substituir ingredientes alérgenos por equivalentes seguros.

### `POST /api/ai/quota-status`
Consulta a quantidade de receitas com IA disponíveis hoje e se é assinante Premium.

### `POST /api/ai/rewarded-ad-bonus`
Ganha +1 receita bônus na cota diária ao concluir um anúncio em vídeo de 15 segundos.

---

## 13. Upload & Mídia (`/api/media`)

### `POST /api/media/upload`
Faz upload seguro de fotos e vídeos para o Firebase Storage com validação de Magic Bytes e conversão WebP.
* **Autenticação**: 🔒 Requer Auth.
* **Content-Type**: `multipart/form-data`.
* **Campo**: `file` (arquivo binário).
* **Query/Body**: `folder` (`recipes`, `dishes`, `avatars`).

---

## 14. Pagamentos & Assinaturas (`/api/payments`)

### `GET /api/payments/plans`
Lista os planos disponíveis (`tempera-chef-monthly` e `tempera-chef-yearly`).

### `POST /api/payments/create-pix`
Gera uma cobrança PIX com QR Code dinâmico e código Copia-e-Cola.

### `GET /api/payments/subscription-status`
Consulta o status da assinatura do usuário.

### `POST /api/payments/mock-approve`
(Ambiente Sandbox) Aprova instantaneamente uma cobrança de teste para simulação do TCC.

---

## 15. Fila de Tarefas Assíncronas (`/api/jobs`)

### `POST /api/jobs`
Enfileira uma tarefa assíncrona em segundo plano vinculada ao usuário logado.
* **Autenticação**: 🔒 Requer Auth.
* **Body**:
```json
{
  "type": "OPTIMIZE_RECIPE_MEDIA",
  "payload": { "fileCount": 3 },
  "maxAttempts": 3
}
```
* **Resposta `202 Accepted`**:
```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "userId": "user_123",
  "type": "OPTIMIZE_RECIPE_MEDIA",
  "status": "PENDING",
  "createdAt": "2026-08-23T04:22:00.000Z"
}
```

### `GET /api/jobs/:id`
Consulta o status, tentativas e resultado consolidado de um job.
* **Autenticação**: 🔒 Requer Auth.
* **Segurança Anti-BOLA**: Apenas o autor ou Administradores podem consultar. Acesso de terceiros retorna `403 Forbidden`.

### `GET /api/jobs`
Lista os jobs recentes (Usuários comuns veem apenas os seus; Administradores veem a fila global).
