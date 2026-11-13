# 1 MODELAGEM DE DADOS DO SISTEMA

A modelagem de dados do sistema Tempera foi desenvolvida com o objetivo de contemplar os requisitos funcionais, não funcionais e de acessibilidade da aplicação. Em conformidade com as diretrizes do Manual de Trabalho de Conclusão de Curso das Etecs (CENTRO PAULA SOUZA, 2022) e os padrões da Associação Brasileira de Normas Técnicas (ABNT NBR 14724), esta seção divide-se em duas etapas complementares: o **Modelo Lógico de Dados** (conceitual e agnóstico à implementação) e o **Modelo Físico de Dados** (específico para o Sistema Gerenciador de Banco de Dados NoSQL adotado, o Google Cloud Firestore).

---

## 1.1 Modelo Lógico de Dados

O Modelo Lógico de Dados tem como propósito representar a estrutura conceitual do negócio, estabelecendo as entidades, atributos, identificadores e relacionamentos que compõem o ecossistema da aplicação, independentemente de restrições ou peculiaridades físicas de armazenamento.

### 1.1.1 Diagrama Entidade-Relacionamento

A Figura 1 apresenta o Diagrama Entidade-Relacionamento do sistema Tempera. O modelo contempla as entidades de gerenciamento de usuários, personalização dietética e sensorial, catálogo de receitas culinárias, planejamento semanal, controle de estoque de despensa, sessões culinárias assistidas e auditoria financeira.

**Figura 1 – Diagrama Entidade-Relacionamento (Modelo Lógico)**

[IMAGEM_FIGURA_1]

*Fonte: Dos próprios autores (2026).*

### 1.1.2 Dicionário de Entidades Lógicas

A seguir são descritas as entidades lógicas fundamentais do domínio do sistema:

- **USUARIO:** Armazena o perfil cadastral do cozinheiro ou administrador da plataforma, contendo seu identificador universal (`id_usuario`), credenciais (`email`), dados biométricos e de personalização (`nivel_letramento`, `doencas_cronicas`, `dietas`, `restricoes_alimentares`, `aversoes_textura`), preferências operacionais (`tempo_cozinha_preferido`, `porcoes_padrao`), métricas de gamificação (`receitas_concluidas_qtd`), parâmetros de acessibilidade (`acessibilidade_voz`, `acessibilidade_gestos`, `alto_contraste`, `fonte_ampliada`) e limites de cota para requisições de Inteligência Artificial.
- **RECEITA:** Entidade gastronômica central que encapsula metadados descritivos (`titulo`, `descricao`, `nivel_dificuldade`, `tempo_estimado_minutos`, `rendimento_porcoes`), indicadores nutricionais (`calorias`, `carboidratos`, `proteinas`, `gorduras`, `fibras`), atributos sensoriais e inclusivos (`alergenos`, `tags_textura`, `destaques_inclusivos`), recursos de mídia (`url_imagem_capa`, `url_video_geral`) e métricas consolidadas de reputação (`avaliacao_media`, `total_avaliacoes`).
- **INGREDIENTE_RECEITA:** Entidade dependente que discrimina a composição atômica dos insumos requeridos por cada receita (`nome_ingrediente`, `quantidade`).
- **PASSO_INSTRUCAO:** Entidade dependente que define a sequência cronológica e pedagógica de execução da receita (`ordem_passo`, `instrucao`, `tempo_estimado_minutos`, `url_video_demonstrativo`).
- **AVALIACAO_RECEITA:** Registra as opiniões e feedbacks sensoriais dos usuários após o preparo da receita, assegurando a restrição de unicidade por usuário e armazenando a nota (`nota`), comentário (`comentario`), marcadores inclusivos (`tags_inclusivas`) e foto do prato produzido (`url_foto_prato`).
- **FAVORITO:** Associação entre Usuário e Receita que permite salvar itens prediletos para rápido acesso.
- **HISTORICO_CULINARIO:** Sessão prática de execução culinária, armazenando métricas reais de tempo despendido (`tempo_gasto_minutos`), uso de recursos de acessibilidade motora (`usou_maos_livres`), anotações de adaptação de ingredientes e registro fotográfico do resultado.
- **ITEM_LISTA_COMPRAS:** Insumos agrupados para aquisição em supermercado, categorizados setorialmente (`categoria_mercado`), com identificação de compra realizada (`item_comprado`) e rastreabilidade opcional à receita de origem (`id_receita_origem`).
- **PLANO_REFEICAO_SEMANAL:** Organização cronológica do cardápio do usuário distribuída pelos dias da semana e pelos horários das refeições (café da manhã, almoço, lanche e jantar).
- **RECEITA_GERADA_IA:** Pratos sugeridos de forma generativa e sob medida pelo assistente Mascote Nano a partir dos ingredientes disponíveis na despensa do usuário.
- **PAGAMENTO_ASSINATURA:** Registros de transações e ordens financeiras com emissão de cobranças dinâmicas via PIX, controlando status (`pending`, `approved`, `expired`) e ciclos de vigência.
- **CATEGORIA_EXPLORACAO, CONQUISTA_GAMIFICACAO e JOB_ASSINCRONO:** Entidades de suporte para navegação por taxonomia temática, desbloqueio de recompensas de engajamento e gerenciamento de filas assíncronas de processamento em segundo plano.

### 1.1.3 Matriz de Relacionamentos e Cardinalidades

O Quadro 1 sintetiza a matriz de relacionamentos e respectivas cardinalidades entre as entidades do domínio lógico.

**Quadro 1 – Matriz de Cardinalidades e Relacionamentos Lógicos**

| Entidade Origem | Entidade Destino | Cardinalidade | Descrição do Relacionamento |
| :--- | :--- | :---: | :--- |
| USUARIO | RECEITA | 1 : N | Usuário cria e publica receitas comunitárias |
| RECEITA | INGREDIENTE_RECEITA | 1 : N | Receita é composta por múltiplos ingredientes |
| RECEITA | PASSO_INSTRUCAO | 1 : N | Receita é detalhada em etapas sequenciais |
| USUARIO | AVALIACAO_RECEITA | 1 : N | Usuário escreve avaliações |
| RECEITA | AVALIACAO_RECEITA | 1 : N | Receita recebe avaliações de múltiplos usuários |
| USUARIO | FAVORITO | 1 : N | Usuário marca receitas em sua lista de favoritos |
| RECEITA | FAVORITO | 1 : N | Receita pode ser favoritada por múltiplos usuários |
| USUARIO | HISTORICO_CULINARIO | 1 : N | Usuário registra sessões culinárias concluídas |
| RECEITA | HISTORICO_CULINARIO | 1 : N | Receita é executada em diversas sessões |
| USUARIO | ITEM_LISTA_COMPRAS | 1 : N | Usuário gerencia seus insumos de compras |
| RECEITA | ITEM_LISTA_COMPRAS | 0..1 : N | Receita pode originar itens na lista de compras |
| USUARIO | PLANO_REFEICAO_SEMANAL | 1 : N | Usuário organiza seus slots semanais de cardápio |
| RECEITA | PLANO_REFEICAO_SEMANAL | 0..1 : N | Receita pode preencher slots de refeição agendados |
| USUARIO | RECEITA_GERADA_IA | 1 : N | Usuário gera receitas customizadas via IA |
| USUARIO | PAGAMENTO_ASSINATURA | 1 : N | Usuário emite ordens de pagamento e assinaturas |
| USUARIO | CONQUISTA_GAMIFICACAO | N : M | Usuários desbloqueiam conquistas do catálogo |
| USUARIO | JOB_ASSINCRONO | 1 : N | Usuário dispara tarefas assíncronas no sistema |

*Fonte: Dos próprios autores (2026).*

---

## 1.2 Modelo Físico de Dados (NoSQL Cloud Firestore)

O Modelo Físico é a representação concreta da estrutura de dados implementada no Sistema Gerenciador de Banco de Dados (SGBD). Na arquitetura do sistema Tempera, foi adotado o **Google Cloud Firestore**, um banco de dados NoSQL distribuído e orientado a documentos hierárquicos.

### 1.2.1 Adequação do Modelo Físico ao Paradigma NoSQL Firestore

Nos bancos de dados relacionais convencionais (SQL), o modelo físico culmina na redação de scripts DDL (*Data Definition Language*) com instruções `CREATE TABLE`, definições de tipos rígidos de colunas (`VARCHAR`, `INTEGER`) e restrições de integridade referencial (`FOREIGN KEY`) normalizadas até a 3ª Forma Normal (FOWLER; SADALAGE, 2013).

No entanto, no paradigma NoSQL orientado a documentos (como o Google Cloud Firestore):
1. **Inexistência de DDL Relacional:** O Firestore opera sem esquema rígido no motor de banco (*schema-less*), não existindo o comando `CREATE TABLE`. A formalização do modelo físico se dá por meio da definição canônica de **Coleções Raiz**, **Documentos**, **Subcoleções Hierárquicas** e **Contratos de Esquema** validados em tempo de execução na camada de serviço (GOOGLE, 2026).
2. **Modelagem Orientada a Consultas (*Query-Driven Design*):** A estrutura física não busca a normalização extrema, mas sim a otimização das consultas que a interface de usuário executa. Em vez de utilizar junções (*JOINs*), que são computacionalmente custosas em sistemas distribuídos e inexistentes no Firestore, aplicam-se técnicas de **Incorporação de Documentos (*Document Embedding*)** e **Desnormalização Estratégica**.
3. **Respeito ao Limite Físico de 1 MB por Documento:** Estruturas de tamanho finito e atômico (como ingredientes e passos de preparo de uma receita) são embutidas diretamente como vetores de mapas dentro do documento principal. Já coleções com potencial de crescimento ilimitado (como histórico de cozimento, avaliações e favoritos) são estruturadas fisicamente como subcoleções (`/users/{uid}/history`, `/recipes/{id}/reviews`), garantindo escalabilidade horizontal e evitando contenção de escrita de alta concorrência.
4. **Segurança por Isolamento de Contexto (*Tenant Scoping*):** O particionamento em subcoleções sob o identificador do usuário (`/users/{uid}/*`) viabiliza a aplicação direta de regras declarativas de segurança (*Firestore Security Rules*), garantindo que somente o proprietário autenticado acerte leitura e escrita em seus dados privados.

### 1.2.2 Topologia Física de Armazenamento

A Figura 2 ilustra a topologia física de armazenamento no Google Cloud Firestore, destacando as coleções raiz, subcoleções de usuário, subcoleções de receita e os índices compostos de alta performance.

**Figura 2 – Topologia Física do Banco de Dados no Google Cloud Firestore (Modelo Físico)**

[IMAGEM_FIGURA_2]

*Fonte: Dos próprios autores (2026).*

### 1.2.3 Dicionário de Dados Físico das Coleções e Documentos

O Quadro 2 apresenta o Dicionário de Dados Físico, especificando as coleções raiz, subcoleções, padrões de identificadores (chaves físicas), campos, tipos primitivos do Firestore e regras de embutimento.

**Quadro 2 – Dicionário de Dados Físico das Coleções e Documentos**

| Coleção / Subcoleção | Identificador Físico (PK) | Campo | Tipo Físico Firestore | Descrição e Regra de Armazenamento |
| :--- | :--- | :--- | :--- | :--- |
| `users` (Raiz) | `uid` (Firebase Auth UID) | `email` | String | E-mail de acesso e credencial única |
| | | `displayName` | String | Nome de exibição público |
| | | `photoURL` | String | URL do avatar no Storage ou Mascote Nano |
| | | `birthDate` | String | Data de nascimento no formato ISO (YYYY-MM-DD) |
| | | `role` | String | 'USER' ou 'ADMIN' |
| | | `culinaryLiteracyLevel` | String | 'BEGINNER', 'INTERMEDIATE' ou 'ADVANCED' |
| | | `diseases` | Array\<String\> | Vetor de comorbidades e condições crônicas |
| | | `diets` | Array\<String\> | Vetor de dietas seguidas |
| | | `dietaryRestrictions` | Array\<String\> | Vetor de restrições alimentares e alérgenos |
| | | `textureAversions` | Array\<String\> | Vetor de aversões a texturas |
| | | `favoriteIngredients` | Array\<String\> | Vetor de insumos de alta preferência |
| | | `completedRecipesCount` | Number | Quantidade acumulada de pratos concluídos |
| | | `achievements` | Array\<String\> | Vetor de IDs de conquistas desbloqueadas |
| | | `accessibilitySettings` | Map | Mapa embutido de voz, gestos e contraste |
| | | `subscription` | Map | Mapa embutido de plano, vigência e cotas de IA |
| | | `lgpdConsent` | Map | Consentimentos LGPD (`termsVersion`, saúde/sensíveis Art. 11, IA e `revokedAt`) |
| | | `createdAt / updatedAt` | Timestamp | Marcas temporais de auditoria |
| `users/{uid}/favorites` | `recipeId` (ID da Receita) | `recipeTitle` | String | Título desnormalizado para listagem ágil |
| | | `favoritedAt` | Timestamp | Data e hora em que a receita foi favoritada |
| `users/{uid}/history` | `historyId` (UUID v4) | `recipeId` | String | Chave da receita executada |
| | | `recipeTitle` | String | Título desnormalizado para histórico visual |
| | | `recipeImageUrl` | String | Imagem desnormalizada da receita |
| | | `cookedImageUrl` | String | Foto do prato preparado pelo próprio usuário |
| | | `usedHandsFree` | Boolean | Se utilizou controle por voz e gestos |
| | | `timeSpentMinutes` | Number | Tempo real gasto na preparação |
| | | `tags` | Array\<String\> | Vetor de marcadores da sessão |
| | | `cookedAt` | Timestamp | Data de conclusão da sessão culinária |
| `users/{uid}/shopping_list` | `itemId` (UUID v4) | `name` | String | Nome do insumo de supermercado |
| | | `quantity` | String | Quantidade especificada |
| | | `category` | String | Setor de compras ('produce', 'dairy', etc.) |
| | | `checked` | Boolean | Indicador de item já adquirido no mercado |
| | | `sourceRecipeId` | String | Chave opcional da receita que originou o item |
| `users/{uid}/meal_planner` | `current_week` (Singleton) | `monday..sunday` | Map | Mapa aninhado dos 7 dias por slots de refeição |
| `users/{uid}/ai_recipes` | `recipeId` (UUID v4) | `title / description` | String | Título e introdução da receita customizada |
| | | `ingredients` | Array\<Map\> | Vetor de mapas de insumos e origem despensa |
| | | `steps` | Array\<Map\> | Vetor de mapas com instruções sequenciais |
| | | `nanoTip` | String | Dica pedagógica emitida pelo Mascote Nano |
| | | `promptIngredients` | Array\<String\> | Vetor de ingredientes informados na busca |
| `recipes` (Raiz) | `id` (Auto-ID / Slug) | `title / titleLower` | String | Título e versão minúscula sem acento para busca |
| | | `description` | String | Descrição detalhada da receita |
| | | `difficultyLevel` | String | 'BEGINNER', 'INTERMEDIATE' ou 'ADVANCED' |
| | | `estimatedTimeMinutes` | Number | Duração média total em minutos |
| | | `servings` | Number | Quantidade de porções produzidas |
| | | `imageUrl / videoUrl` | String | URLs de mídias de demonstração |
| | | `tags / allergens` | Array\<String\> | Vetores de palavras-chave e alérgenos |
| | | `isOfficial` | Boolean | Indicador de curadoria oficial Tempera |
| | | `authorName / createdBy` | String | Nome do criador e UID do autor |
| | | `averageRating` | Number | Média ponderada das avaliações (1.0 a 5.0) |
| | | `ingredients` | Array\<Map\> | Vetor de mapas `{ name, quantity }` embutido |
| | | `steps` | Array\<Map\> | Vetor de mapas `{ order, instruction }` embutido |
| | | `nutrition` | Map | Mapa embutido de calorias, carbs, proteínas |
| `recipes/{recipeId}/reviews` | `uid` (UID do Avaliador) | `userId / recipeId` | String | Chaves de identificação física do autor e prato |
| | | `userDisplayName` | String | Nome do usuário desnormalizado |
| | | `rating` | Number | Nota atribuída de 1 a 5 estrelas |
| | | `comment` | String | Parecer textual do avaliador |
| | | `inclusiveTags` | Array\<String\> | Vetor de marcadores sensoriais de textura |
| `payments` (Raiz) | `paymentId` (ID Pagamento) | `uid` | String | UID do pagador associado |
| | | `planId` | String | Identificador do plano contratado |
| | | `amountBrl` | Number | Valor transacionado em Reais (R$) |
| | | `status` | String | 'pending', 'approved' ou 'expired' |
| | | `provider` | String | 'mock' ou 'mercadopago' |
| | | `pixQrCodeBase64` | String | String base64 para renderização do QR Code |
| | | `pixCopiaECola` | String | Código alfanumérico PIX para pagamento |
| | | `approvedAt / anonymizedAt` | Timestamp | Data de aprovação e timestamp de anonimização fiscal LGPD (`ANONYMIZED_LGPD`) |
| `categories` (Raiz) | `id` (Slug Categoria) | `name / tag / img` | String | Nome legível, marcador de busca e ícone |
| `achievements` (Raiz) | `id` (ID Conquista) | `title / description` | String | Título do marco e critério de desbloqueio |
| `jobs` (Raiz) | `id` (UUID v4) | `userId / type / status` | String | Identificador, tipo de tarefa e estado da fila |
| | | `payload / result` | Map | Cargas de entrada e resultado do processamento |

*Fonte: Dos próprios autores (2026).*

### 1.2.4 Estratégia de Índices Compostos Provisionados

Nos bancos de dados NoSQL, a execução de consultas que combinam múltiplos filtros de igualdade, operadores de desigualdade, busca em vetores (*Array Contains*) ou ordenação requer a criação de índices compostos físicos pré-computados em disco. Sem a existência desses índices, as operações de leitura seriam recusadas pelo motor do banco para prevenir varreduras completas (*Full Collection Scans*) e consequente degradação de desempenho (GOOGLE, 2026).

O Quadro 3 apresenta os índices compostos provisionados fisicamente no arquivo `firestore.indexes.json` do sistema Tempera.

**Quadro 3 – Especificação dos Índices Físicos Compostos**

| Coleção / Collection Group | Campos Indexados e Modos | Finalidade no Sistema |
| :--- | :--- | :--- |
| `recipes` | `tags` (ARRAY_CONTAINS) + `titleLower` (ASCENDING) | Permite filtrar receitas por marcadores temáticos/dietéticos com ordenação alfabética instantânea por título. |
| `recipes` | `isOfficial` (ASCENDING) + `createdAt` (DESCENDING) | Alimenta a tela inicial e os destaques oficiais da equipe Tempera, ordenando os pratos cronologicamente do mais recente ao mais antigo. |
| `recipes` | `difficultyLevel` (ASCENDING) + `titleLower` (ASCENDING) | Viabiliza a segmentação de receitas por nível de letramento culinário do usuário (iniciante, intermediário ou avançado) com ordenação alfabética. |
| `history` | `cookedAt` (DESCENDING) | Garante a ordenação temporal decrescente das sessões culinárias do usuário na tela de histórico de preparos. |
| `payments` | `uid` (ASCENDING) + `createdAt` (DESCENDING) | Permite consulta auditável de todas as transações financeiras PIX de determinado usuário em ordem cronológica decrescente. |

*Fonte: Dos próprios autores (2026).*

### 1.2.5 Integridade de Esquema em Tempo de Execução e Regras de Segurança

Como o motor físico do Firestore não impõe esquemas rígidos nativos, a garantia de integridade e sanitização física foi arquitetada na camada de aplicação por meio de schemas estritos utilizando a biblioteca **Zod** (`backend/src/database/schema.ts`):
- **Sanitização de Entradas Contra XSS e Injeções:** Função automatizada que purga caracteres de controle, tags `<script>`, `<iframe>` e propriedades manipuladoras de eventos HTML antes de qualquer persistência física.
- **Conversores de Tipagem Estrita (*createFirestoreConverter*):** Asseguram que todas as leituras e escritas sejam validadas em tempo de compilação e execução, prevenindo a persistência de atributos corrompidos ou não previstos.
- **Governança de Acesso via Regras de Segurança (*firestore.rules*):** A imposição de regras de autenticação e contexto garante que o isolamento das subcoleções físicas sob `/users/{userId}` seja inviolável no nível do serviço em nuvem.
- **Direitos do Titular e Anonimização LGPD (Lei nº 13.709/2018):** O backend implementa `GET /api/auth/me/export` (portabilidade JSON — Art. 18, V), `GET/PUT /api/auth/me/consent` (revogação de consentimento de dados sensíveis com limpeza de `diseases`, `diets`, `dietaryRestrictions` e `textureAversions` — Art. 11 e 18, IX) e `DELETE /api/auth/me` (exclusão em cascata das subcoleções, receitas/avaliações e avatar, preservando transações PIX com `uid: 'ANONYMIZED_LGPD'` e `anonymizedAt` conforme Art. 16, I).

---

## REFERÊNCIAS

CENTRO PAULA SOUZA. **Manual de Trabalho de Conclusão de Curso (TCC) nas Etecs**. 2. ed. São Paulo: Centro Estadual de Educação Tecnológica Paula Souza, 2022. Disponível em: https://bkpsitecpsnew.blob.core.windows.net/uploadsitecps/sites/18/2022/08/ManualTCCEtecs_2022_2ed.pdf. Acesso em: 10 nov. 2026.

FOWLER, Martin; SADALAGE, Pramod J. **NoSQL Essencial**: Um Guia Conciso para o Mundo Emergente da Persistência Poliglota. São Paulo: Novatec, 2013.

GOOGLE. **Cloud Firestore Documentation: Structure Data and Best Practices**. Mountain View: Google Cloud, 2026. Disponível em: https://cloud.google.com/firestore/docs. Acesso em: 10 nov. 2026.
