# Projeto Tempera — Modelagem Lógica e Física de Dados

Este documento apresenta a especificação arquitetural completa da modelagem de dados da plataforma Tempera. A análise contempla tanto a perspectiva lógica (independente de implementação física, estruturada sob a forma de Entidades e Relacionamentos) quanto a perspectiva física (topologia no-SQL de documentos e subcoleções sobre o Google Cloud Firestore, índices compostos e padrões de desnormalização).

---

## 1. Visão Geral da Arquitetura de Dados

O Tempera é um ecossistema culinário projetado para promover acessibilidade motora, cognitiva e sensorial na cozinha. Suas funcionalidades centrais incluem instrução adaptativa conforme o nível de letramento culinário do usuário, navegação hands-free (comandos por voz e gestos), planejamento nutricional semanal, geração e substituição inteligente de ingredientes via Inteligência Artificial e rede colaborativa de receitas e avaliações sensoriais.

### 1.1 Paradigma Adotado: NoSQL Hierárquico Orientado a Documentos

A camada de persistência física utiliza o **Google Cloud Firestore**, um banco de dados NoSQL distribuído e fortemente consistente. As características determinantes para esta escolha no escopo do projeto incluem:

- **Isolamento e Segurança Baseada em Contexto:** Subcoleções aninhadas sob o identificador do usuário (`/users/{uid}/*`) garantem particionamento natural de dados privados e aplicação declarativa de regras de acesso (Firestore Security Rules).
- **Leituras Atômicas e Baixa Latência:** A incorporação de ingredientes e etapas de instrução diretamente no documento da receita elimina operações de junção (JOINs) no momento crítico do preparo culinário.
- **Sincronização em Tempo Real:** Capacidade nativa de escuta em tempo real para controle de estado de listas de compras e sessões culinárias hands-free.

---

## 2. Modelo Lógico de Dados

O Modelo Lógico de Dados descreve os conceitos de negócio, suas propriedades estruturais, restrições de integridade e cardinalidades, operando de forma agnóstica ao mecanismo físico de armazenamento.

### 2.1 Diagrama Entidade-Relacionamento Lógico

Abaixo é apresentado o diagrama lógico estruturado em conformidade com o padrão clássico de modelagem de dados, representando as entidades do domínio Tempera, suas chaves primárias (PK), chaves estrangeiras (FK), atributos atômicos, atributos multivalorados e cardinalidades.

[DIAGRAMA_MODELO_LOGICO]

### 2.2 Dicionário de Entidades Lógicas

#### 2.2.1 USUARIO
Representa o perfil central do cozinheiro ou administrador da plataforma.
- **id_usuario (PK):** Identificador universal do usuário (gerado pelo Firebase Authentication).
- **email (UK):** Endereço eletrônico único para autenticação e comunicação.
- **nome_exibicao:** Nome de identificação pública no sistema.
- **url_foto:** Endereço da foto de perfil ou avatar do Mascote Nano.
- **data_nascimento:** Data de nascimento do usuário no padrão ISO (YYYY-MM-DD).
- **papel_acesso:** Classificação de autorização ('USER' ou 'ADMIN').
- **nivel_letramento:** Grau de familiaridade culinária ('BEGINNER', 'INTERMEDIATE', 'ADVANCED').
- **doencas_cronicas:** Lista de comorbidades alimentares (ex: diabetes, hipertensão).
- **dietas:** Lista de regimes seguidos (ex: vegano, vegetariano, low-carb).
- **restricoes_alimentares:** Alérgenos críticos a serem evitados (ex: glúten, lactose, amendoim).
- **aversoes_textura:** Perfis sensoriais rejeitados (ex: pastoso, viscoso).
- **ingredientes_favoritos:** Itens de alta aceitação pessoal.
- **tempo_cozinha_preferido:** Faixa temporal padrão para preparo diário.
- **porcoes_padrao:** Quantidade padrão de porções por receita.
- **receitas_concluidas_qtd:** Total acumulado de pratos finalizados pelo usuário.
- **plano_assinatura:** Categoria da conta ('FREE' ou 'PREMIUM').
- **assinatura_ativa:** Estado de vigência do plano.
- **assinatura_expira_em:** Data limite de validade do plano assinado.
- **cota_ia_limite_diario:** Quantidade máxima diária de requisições de IA.
- **cota_ia_usada_hoje:** Quantidade de interações de IA consumidas no dia vigente.
- **acessibilidade_voz:** Habilitação do motor de comando por voz.
- **acessibilidade_gestos:** Habilitação da câmera para detecção de gestos no ar.
- **alto_contraste:** Configuração visual de acessibilidade para baixa visão.
- **fonte_ampliada:** Tipografia aumentada para melhor legibilidade.
- **criado_em / atualizado_em:** Marcas temporais de auditoria.

#### 2.2.2 RECEITA
Entidade principal de conteúdo gastronômico da plataforma.
- **id_receita (PK):** Identificador exclusivo da receita.
- **id_autor (FK):** Referência ao usuário criador da receita.
- **titulo / titulo_normalizado:** Nome do prato e versão normalizada em minúsculas e sem acentuação para indexação de busca.
- **descricao:** Texto contextualizador e histórico da receita.
- **nivel_dificuldade:** Nível exigido para execução ('BEGINNER', 'INTERMEDIATE', 'ADVANCED').
- **tempo_estimado_minutos:** Duração média de execução do preparo.
- **rendimento_porcoes:** Número de porções geradas.
- **url_imagem_capa / url_video_geral:** Mídias demonstrativas de alta resolução.
- **tags_categorias:** Marcadores temáticos (ex: 'rapido', 'sobremesa', 'economico').
- **alergenos:** Alérgenos confirmados na composição do prato.
- **tags_textura:** Características sensoriais perceptíveis (ex: 'crocante', 'suave').
- **calorias / carboidratos / proteinas / gorduras / fibras:** Tabela de valor nutricional estimado.
- **avaliacao_media / total_avaliacoes:** Métricas agregadas de satisfação da comunidade.
- **destaques_inclusivos:** Tags de acessibilidade sensorial mais endossadas nas avaliações.
- **eh_oficial:** Indicador de validação e curadoria da equipe técnica Tempera.
- **nome_autor:** Nome público do criador denormalizado para leitura ágil.

#### 2.2.3 INGREDIENTE_RECEITA & PASSO_INSTRUCAO
Entidades fracas associadas à Receita, detalhando a lista quantitativa de insumos e a sequência pedagógica de passos.
- **INGREDIENTE_RECEITA:** Composto por id_receita (PK, FK), nome_ingrediente (PK) e quantidade.
- **PASSO_INSTRUCAO:** Composto por id_receita (PK, FK), ordem_passo (PK), instrucao textual, tempo estimado do passo e URL de vídeo de demonstração específico da técnica.

#### 2.2.4 AVALIACAO_RECEITA
Registro de feedback da comunidade sobre a receita concluída.
- **id_receita (PK, FK) & id_usuario (PK, FK):** Chave composta que garante a regra de negócio de uma avaliação por usuário em cada receita.
- **nota:** Escala de 1 a 5 estrelas.
- **comentario:** Relato descritivo da experiência culinária.
- **tags_inclusivas:** Classificadores sensoriais e de clareza ('CLEAR_FOR_BEGINNERS', 'SOFT_EASY_TEXTURE', 'CRISPY_TEXTURE', 'LACTOSE_FREE_FRIENDLY', 'GLUTEN_FREE_FRIENDLY', 'LOW_SODIUM', 'MOTOR_ACCESSIBLE', 'QUICK_AND_EASY').
- **url_foto_prato:** Imagem enviada pelo usuário comprovando o preparo real.

#### 2.2.5 FAVORITO & HISTORICO_CULINARIO
- **FAVORITO:** Associação N:M entre Usuário e Receita para acesso rápido.
- **HISTORICO_CULINARIO:** Sessão de cocção concluída. Armazena id_historico (PK), usuário, receita, se utilizou navegação hands-free por voz e gestos, tempo gasto real, anotações de adaptações e foto final.

#### 2.2.6 ITEM_LISTA_COMPRAS
Insumos agregados para aquisição em supermercado.
- **id_item (PK):** Identificador único do item.
- **id_usuario (FK):** Usuário proprietário da lista.
- **id_receita_origem (FK, opcional):** Receita que motivou a inclusão automática.
- **nome_item / quantidade:** Especificação do produto e volume.
- **categoria_mercado:** Setor de compras ('produce', 'butchery', 'dairy', 'pantry', 'spices', 'bakery', 'other').
- **item_comprado:** Status booleano do checkbox de aquisição.

#### 2.2.7 PLANO_REFEICAO_SEMANAL
Grade de planejamento alimentar do usuário.
- **Chave Composta Lógica:** (id_usuario, dia_semana, slot_refeicao).
- **dia_semana:** Segunda-feira a Domingo.
- **slot_refeicao:** Café da manhã, Almoço, Lanche ou Jantar.
- **id_receita (FK, opcional) / titulo_refeicao:** Associação a uma receita cadastrada ou item personalizado livre.

#### 2.2.8 RECEITA_GERADA_IA
Receitas formuladas dinamicamente pelo assistente inteligente com base nos ingredientes informados da despensa do usuário.
- **id_receita_ia (PK):** Identificador da receita gerada.
- **id_usuario (FK):** Usuário solicitante.
- **titulo, descricao, ingredientes, passos, tempo, dificuldade e tags:** Estrutura gerada pela IA.
- **dica_mascote_nano:** Orientação educativa contextualizada pelo mascote da aplicação.
- **ingredientes_despensa_busca:** Lista dos ingredientes informados pelo usuário na consulta original.

#### 2.2.9 PAGAMENTO_ASSINATURA, CATEGORIA, CONQUISTA E JOB
- **PAGAMENTO_ASSINATURA:** Registros de transações financeiras PIX, identificador de plano, status ('pending', 'approved', 'expired'), códigos copia-e-cola e QR code.
- **CATEGORIA_EXPLORACAO:** Classificadores de navegação na tela inicial (nome, slug, descrição, cor e ícone).
- **CONQUISTA_GAMIFICACAO / USUARIO_CONQUISTA:** Badges e marcos desbloqueados pelo cozinheiro (categoria, critérios e ícones).
- **JOB_ASSINCRONO:** Fila de tarefas pesadas em background (otimização de mídia, relatórios de nutrição, pré-computação do feed For You).

### 2.3 Matriz de Relacionamentos e Cardinalidades

| Entidade Origem | Entidade Destino | Cardinalidade | Descrição do Relacionamento |
| :--- | :--- | :---: | :--- |
| USUARIO | RECEITA | 1 : N | Usuário cria e publica receitas comunitárias |
| RECEITA | INGREDIENTE_RECEITA | 1 : N | Receita é composta por múltiplos ingredientes |
| RECEITA | PASSO_INSTRUCAO | 1 : N | Receita é detalhada em etapas sequenciais |
| USUARIO | AVALIACAO_RECEITA | 1 : N | Usuário escreve avaliações |
| RECEITA | AVALIACAO_RECEITA | 1 : N | Receita recebe avaliações de múltiplos usuários |
| USUARIO | FAVORITO | 1 : N | Usuário adiciona receitas aos favoritos |
| RECEITA | FAVORITO | 1 : N | Receita é favoritada por diversos usuários |
| USUARIO | HISTORICO_CULINARIO | 1 : N | Usuário registra sessões culinárias executadas |
| RECEITA | HISTORICO_CULINARIO | 1 : N | Receita é preparada em múltiplas sessões |
| USUARIO | ITEM_LISTA_COMPRAS | 1 : N | Usuário gerencia seus itens de compras |
| RECEITA | ITEM_LISTA_COMPRAS | 0..1 : N | Receita pode originar itens na lista de compras |
| USUARIO | PLANO_REFEICAO_SEMANAL | 1 : N | Usuário planeja os slots semanais de refeições |
| RECEITA | PLANO_REFEICAO_SEMANAL | 0..1 : N | Receita pode preencher slots planejados |
| USUARIO | RECEITA_GERADA_IA | 1 : N | Usuário gera receitas sob medida com IA |
| USUARIO | PAGAMENTO_ASSINATURA | 1 : N | Usuário emite ordens de pagamento PIX |
| USUARIO | CONQUISTA_GAMIFICACAO | N : M | Usuários desbloqueiam conquistas do catálogo |
| USUARIO | JOB_ASSINCRONO | 1 : N | Usuário dispara tarefas assíncronas no sistema |

---

## 3. Modelo Físico de Dados (Google Cloud Firestore)

O Modelo Físico reflete a estrutura exata de armazenamento no Google Cloud Firestore, traduzindo o modelo conceitual para coleções raiz, subcoleções hierárquicas, mapas e vetores embutidos, tipagens primitivas e índices compostos.

### 3.1 Diagrama Físico de Coleções e Subcoleções

O diagrama a seguir exibe a organização física do banco NoSQL, evidenciando as coleções raiz (em azul), subcoleções (em amarelo) e os índices compostos de alta performance (em lilás).

[DIAGRAMA_MODELO_FISICO]

### 3.2 Estrutura Física das Coleções e Documentos

#### 3.2.1 Coleção Raiz: users (`/users/{uid}`)
Armazena os documentos principais de perfil. O ID do documento corresponde diretamente ao UID emitido pelo Firebase Auth.
- **Campos Primitivos:** `uid` (string), `email` (string), `displayName` (string), `photoURL` (string), `birthDate` (string YYYY-MM-DD), `role` ('USER' | 'ADMIN'), `culinaryLiteracyLevel` ('BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'), `preferredCookingTime` (string), `defaultPortions` (number), `completedRecipesCount` (number), `createdAt` (timestamp), `updatedAt` (timestamp).
- **Arrays Primitivos:** `diseases` (array<string>), `diets` (array<string>), `dietaryRestrictions` (array<string>), `textureAversions` (array<string>), `favoriteIngredients` (array<string>), `achievements` (array<string>).
- **Mapas Embutidos:**
  - `accessibilitySettings`: `{ voiceControlEnabled: boolean, gestureControlEnabled: boolean, highContrastMode: boolean, largeFont: boolean }`.
  - `subscription`: `{ tier: 'FREE' | 'PREMIUM', active: boolean, planId?: string, expiresAt: string | null, startedAt?: string, aiQuota: { dailyLimit: number, usedToday: number, lastResetDate: string, rewardedAdBonusToday: number } }`.
  - `lgpdConsent`: `{ privacyPolicyAccepted: boolean, termsOfUseAccepted: boolean, sensitiveHealthDataConsent: boolean, aiPersonalizationConsent: boolean, termsVersion: string, acceptedAt: string, updatedAt: string, revokedAt: string | null }`.

#### 3.2.2 Subcoleções de Usuário (`/users/{uid}/*`)
Para evitar estouro do limite físico de 1 MB por documento e otimizar queries concorrentes, os dados transacionais de usuário são particionados em subcoleções:
- **/users/{uid}/favorites/{recipeId}:** Documento contendo `recipeId` (string), `recipeTitle` (string desnormalizada) e `favoritedAt` (timestamp).
- **/users/{uid}/history/{historyId}:** Documento contendo `id` (UUID), `recipeId` (string), `recipeTitle` (string desnormalizada), `recipeImageUrl` (string desnormalizada), `cookedImageUrl` (string), `usedHandsFree` (boolean), `notes` (string), `timeSpentMinutes` (number), `tags` (array<string>), `cookedAt` (timestamp), `createdAt` (timestamp).
- **/users/{uid}/shopping_list/{itemId}:** Documento contendo `id` (UUID), `name` (string), `quantity` (string), `category` (enum de setor), `checked` (boolean), `sourceRecipeId` (string), `sourceRecipeTitle` (string), `createdAt` (timestamp), `updatedAt` (timestamp).
- **/users/{uid}/meal_planner/current_week:** Documento singleton com mapas dos sete dias da semana (`monday` .. `sunday`), cada qual mapeando slots (`breakfast`, `lunch`, `snack`, `dinner`) para objetos `{ recipeId, recipeTitle, recipeImageUrl, estimatedTimeMinutes, isCustom, notes, updatedAt }`.
- **/users/{uid}/ai_recipes/{recipeId}:** Documento de receita privada contendo `id` (UUID), `title` (string), `description` (string), `ingredients` (array<map>), `steps` (array<map>), `estimatedTimeMinutes` (number), `difficultyLevel` (string), `tags` (array<string>), `nanoTip` (string), `promptIngredients` (array<string>), `mealType` (string), `createdBy` (string), `createdAt` (timestamp), `updatedAt` (timestamp).

#### 3.2.3 Coleção Raiz: recipes (`/recipes/{recipeId}`)
Centraliza as receitas do catálogo público e oficial.
- **Campos Primitivos:** `id` (string), `title` (string), `titleLower` (string para busca alfabética e semântica sem diferenciação de caixa), `description` (string), `difficultyLevel` ('BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'), `estimatedTimeMinutes` (number), `servings` (number), `imageUrl` (string), `videoUrl` (string), `averageRating` (number), `totalReviews` (number), `isOfficial` (boolean), `authorName` (string), `createdBy` (string UID), `createdAt` (timestamp), `updatedAt` (timestamp).
- **Vetores e Mapas Embutidos:**
  - `ingredients`: Array de objetos `{ name: string, quantity: string }`.
  - `steps`: Array de objetos `{ order: number, instruction: string, estimatedTimeMinutes?: number, videoUrl?: string | null }`.
  - `tags`, `allergens`, `textureTags`, `inclusiveHighlights`: Arrays de strings.
  - `nutrition`: Objeto opcional `{ calories: string, carbs: string, protein: string, fat: string, fiber: string }`.

#### 3.2.4 Subcoleção de Receita: reviews (`/recipes/{recipeId}/reviews/{uid}`)
Armazena as avaliações públicas deixadas pelos usuários. O ID do documento é o UID do avaliador.
- **Campos:** `id` (string), `recipeId` (string), `userId` (string), `userDisplayName` (string desnormalizada), `userPhotoURL` (string desnormalizada), `rating` (number 1..5), `comment` (string), `inclusiveTags` (array<string>), `photoUrl` (string), `createdAt` (timestamp), `updatedAt` (timestamp).

#### 3.2.5 Coleções Raiz de Suporte: payments, categories, achievements, jobs
- **/payments/{paymentId}:** `paymentId`, `uid` (ou `'ANONYMIZED_LGPD'` após exclusão da conta), `planId`, `amountBrl`, `status`, `provider`, `pixQrCodeBase64`, `pixCopiaECola`, `createdAt`, `expiresAt`, `approvedAt`, `anonymizedAt`.
- **/categories/{id}:** `id`, `name`, `tag` (slug único), `description`, `color` (hexadecimal), `img` (URL).
- **/achievements/{id}:** `id`, `title`, `description`, `icon`, `category`.
- **/jobs/{id}:** `id` (UUID), `userId`, `type`, `status` ('PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'), `payload` (map), `result` (map), `error` (string), `attempts` (number), `maxAttempts` (number), `durationMs` (number), `createdAt`, `startedAt`, `completedAt`.

---

## 4. Decisões Arquiteturais e Padrões de Design NoSQL

### 4.1 Document Embedding (Incorporação Atômica)
Ingredientes e passos de instrução foram incorporados diretamente no documento da receita (`ingredients: []` e `steps: []`).
- **Justificativa Técnica:** Em uma aplicação culinária, uma receita nunca é lida sem seus ingredientes ou passos de execução. A incorporação atômica reduz o consumo de cotas de leitura do Firestore de `1 + N + M` operações para exatamente **1 operação de leitura**. Como o tamanho médio de uma receita completa gira em torno de 4 KB a 12 KB, o limite de 1 MB do Firestore suporta essa estrutura com ampla margem de segurança.

### 4.2 Isolamento por Subcoleções (Escalabilidade e Limites Físicos)
Avaliações (`reviews`), histórico culinário (`history`) e itens de lista de compras (`shopping_list`) foram alocados em subcoleções hierárquicas.
- **Justificativa Técnica:** Coleções desse tipo possuem crescimento potencialmente ilimitado ao longo do ciclo de vida da aplicação. Se mantidas em arrays no documento pai, violariam o teto de 1 MB do documento Firestore e incorreriam em contenção de escrita de alta concorrência (limite de 1 escrita por segundo no mesmo documento). O particionamento em subcoleções elimina a contenção de concorrência e permite paginação eficiente baseada em cursores.

### 4.3 Desnormalização Estratégica (Eliminação do Problema N+1)
Atributos como `recipeTitle` e `recipeImageUrl` foram replicados nos documentos de Favoritos e Histórico; similarmente, `userDisplayName` e `userPhotoURL` foram desnormalizados na subcoleção de Avaliações.
- **Justificativa Técnica:** Sem a desnormalização, listar as 20 receitas favoritas de um usuário exigiria 1 leitura na lista de favoritos seguida de 20 leituras individuais em `/recipes/{id}`, resultando em 21 requisições de rede, alta latência no cliente móvel e aumento expressivo de custos operacionais. A desnormalização permite renderizar a tela com uma única leitura de coleção.

### 4.4 Governança de Acesso e Isolamento por Tenant (Multi-Tenancy)
O aninhamento de subcoleções sob `/users/{uid}` viabiliza a imposição estrita de regras de segurança via Firebase Security Rules:
```javascript
match /users/{userId}/{subcollection=**} {
  allow read, write: if request.auth != null && request.auth.uid == userId;
}
```
Isso assegura integridade referencial física e impede vazamento de dados privados entre usuários.

---

## 5. Estratégia de Índices Compostos Provisionados

Conforme implementado no arquivo de provisionamento `firestore.indexes.json`, o Firestore requer índices compostos dedicados para atender a ordenações complexas e filtros que combinam múltiplos campos ou arrays. Abaixo são detalhados os índices criados e suas respectivas finalidades de engenharia:

### Tabela de Índices Compostos

| Coleção / Collection Group | Campos Indexados e Modos | Finalidade no Sistema |
| :--- | :--- | :--- |
| `recipes` | `tags` (ARRAY_CONTAINS) + `titleLower` (ASCENDING) | Permite filtrar receitas por tags culinárias ou dietéticas enquanto mantém o resultado ordenado alfabeticamente por título. |
| `recipes` | `isOfficial` (ASCENDING) + `createdAt` (DESCENDING) | Alimenta o feed de destaques oficiais da equipe Tempera, ordenando os lançamentos cronologicamente do mais recente ao mais antigo. |
| `recipes` | `difficultyLevel` (ASCENDING) + `titleLower` (ASCENDING) | Viabiliza a segmentação de receitas de acordo com o nível de letramento culinário do usuário (iniciante, intermediário ou avançado) com ordenação alfabética. |
| `history` | `cookedAt` (DESCENDING) | Garante a ordenação temporal decrescente das sessões culinárias do usuário na tela de histórico de preparos. |
| `payments` | `uid` (ASCENDING) + `createdAt` (DESCENDING) | Permite consulta auditável de todas as transações PIX e cobranças de assinatura emitidas por determinado usuário em ordem cronológica. |

---

## 6. Integridade e Validação em Tempo de Execução (Zod Schemas)

Embora o Cloud Firestore seja um banco NoSQL sem esquema rígido (schema-less) no motor de armazenamento, a camada de backend do Tempera aplica o padrão de **Contrato Canônico Estrito** utilizando a biblioteca **Zod**.

Todas as inserções e modificações passam por pipelines de validação e higienização:
1. **Prevenção de Injeção de Código (XSS e HTML Injection):** A função de sanitização nativa remove caracteres de controle, tags `<script>`, `<iframe>`, folhas de estilo e manipuladores de eventos em tempo real (`sanitizeText`).
2. **Normalização de Busca:** O campo `titleLower` é gerado automaticamente a partir do título para indexação insensível a maiúsculas/minúsculas.
3. **Conversores Fortemente Tipados (`createFirestoreConverter`):** Garantem que snapshots lidos do Firestore sejam convertidos em interfaces TypeScript estritas em tempo de compilação, eliminando propriedades órfãs ou inesperadas.
4. **Conformidade LGPD (Lei nº 13.709/2018):** Endpoints autenticados garantem portabilidade (`GET /api/auth/me/export`), gestão e revogação granular de consentimento de dados sensíveis de saúde/IA com expurgo automático (`GET/PUT /api/auth/me/consent`) e exclusão em cascata da conta (`DELETE /api/auth/me`) com anonimização fiscal em `/payments/{paymentId}` (`uid: 'ANONYMIZED_LGPD'` e `anonymizedAt`).
