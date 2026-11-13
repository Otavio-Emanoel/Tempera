# 📐 MODELAGEM ENTIDADE-RELACIONAMENTO (ER) — PROJETO TEMPERA
## Documentação Acadêmica de Engenharia de Dados e Dicionário de Dados para TCC

---

**Instituição:** Centro Paula Souza — ETEC  
**Projeto:** Tempera — Plataforma Inclusiva e Adaptativa de Assistência Culinária  
**Eixo Tecnológico:** Informática e Desenvolvimento de Sistemas  
**Tipo de Documento:** Modelagem Conceitual, Lógica e Dicionário de Dados do Sistema  
**Banco de Dados:** Cloud Firestore (NoSQL Document-Store Hierárquico) com Tipagem Estrita Zod/TypeScript  
**Versão:** 1.0.0 — Revisão Final  

---

## 📑 Sumário

1. [Introdução e Justificativa da Modelagem](#1-introdução-e-justificativa-da-modelagem)
2. [Arquitetura de Dados NoSQL e Padrões Aplicados](#2-arquitetura-de-dados-nosql-e-padrões-aplicados)
3. [Diagrama Entidade-Relacionamento Conceitual/Lógico (Mermaid)](#3-diagrama-entidade-relacionamento-conceituallógico-mermaid)
4. [Diagrama de Topologia Física e Subcoleções Firestore](#4-diagrama-de-topologia-física-e-subcoleções-firestore)
5. [Dicionário de Dados Detalhado (Data Dictionary)](#5-dicionário-de-dados-detalhado-data-dictionary)
   - 5.1 Entidade USERS (Perfis de Usuários)
   - 5.2 Entidade RECIPES (Catálogo de Receitas)
   - 5.3 Entidade RECIPE_REVIEWS (Avaliações e Métricas Sensoriais)
   - 5.4 Entidade FAVORITES (Favoritos do Usuário)
   - 5.5 Entidade COOKING_HISTORY (Histórico de Preparo Hands-Free)
   - 5.6 Entidade MEAL_PLANNER (Planejador Semanal de Refeições)
   - 5.7 Entidade SHOPPING_LIST (Lista de Compras Inteligente)
   - 5.8 Entidade AI_RECIPES (Receitas Personalizadas da Geladeira IA)
   - 5.9 Entidade PAYMENTS (Cobranças PIX e Assinaturas)
   - 5.10 Entidade CATEGORIES (Categorias Culinárias)
   - 5.11 Entidade ACHIEVEMENTS (Catálogo de Conquistas e Gamificação)
   - 5.12 Entidade BACKGROUND_JOBS (Fila e Auditoria de Tarefas Assíncronas)
6. [Matriz de Cardinalidades e Integridade Referencial](#6-matriz-de-cardinalidades-e-integridade-referencial)
7. [Estratégias de Indexação e Consultas Compostas](#7-estratégias-de-indexação-e-consultas-compostas)
8. [Código Fonte Alternativo em PlantUML](#8-código-fonte-alternativo-em-plantuml)
9. [Considerações Finais para a Apresentação do TCC](#9-considerações-finais-para-a-apresentação-do-tcc)

---

## 1. Introdução e Justificativa da Modelagem

O sistema **Tempera** foi concebido para solucionar os desafios de acessibilidade alimentar enfrentados por indivíduos com seletividade sensorial, neurodivergências (TDAH e TEA), alergias severas (glúten, lactose, amendoim) e baixo letramento culinário.

Para viabilizar uma experiência fluida com **modo culinária mãos-livres (Hands-Free via gestos e voz)**, **recomendações contextuais de alta velocidade (ForYou)** e **geração adaptativa de receitas com Inteligência Artificial local/nuvem**, a camada de persistência de dados foi projetada com base no **Google Cloud Firestore**.

A modelagem de dados une as vantagens de um **modelo orientado a documentos NoSQL** (baixa latência de leitura, suporte nativo offline Local-First no cliente mobile/web, escalabilidade elástica) à robustez da **tipagem estrita em tempo de execução via Schemas Zod e TypeScript**.

---

## 2. Arquitetura de Dados NoSQL e Padrões Aplicados

Diferente de bancos de dados relacionais tradicionais (RDBMS) normalizados até a 3ª Forma Normal (3NF), a arquitetura NoSQL do Tempera adota padrões modernos de engenharia de software para otimização de consultas e minimização de custos de I/O de rede:

1. **Document Embedding (Embutimento de Documentos)**:
   - Utilizado em entidades altamente coesas e atômicas que sempre são lidas em conjunto com seu pai. Exemplos: `ingredients` e `steps` dentro de `recipes`; `accessibilitySettings` e `subscription` dentro de `users`.
   - *Benefício acadêmico:* Elimina a necessidade de operações de `JOIN` em disco e garante consistência atômica em uma única operação de leitura.

2. **Subcollections (Subcoleções Hierárquicas Isoladas)**:
   - Utilizado para dados de cardinalidade `1:N` que crescem continuamente com o uso do usuário ou da comunidade, mantendo o documento principal compacto. Exemplos: `users/{uid}/history`, `users/{uid}/favorites`, `users/{uid}/shopping_list` e `recipes/{id}/reviews`.
   - *Benefício acadêmico:* Impede que o documento principal ultrapasse o limite rígido de 1 MB do Firestore e permite queries paginadas independentes (`limit`, `startAfter`).

3. **Strategic Denormalization (Desnormalização Estratégica Controlada)**:
   - Dados de consulta frequente que raramente mudam são duplicados conscientemente nos nós dependentes. Exemplos: `recipeTitle` armazenado em `favorites` e em `shopping_list`; `userDisplayName` armazenado em `reviews`.
   - *Benefício acadêmico:* Redução de complexidade no frontend, viabilizando renderização instantânea sem requisições em cascata (solução do problema $N+1$).

4. **Transações e Lotes Atômicos (Write Batches)**:
   - Operações em lote (como adição de todos os ingredientes de uma receita na lista de compras ou limpeza de itens marcados) utilizam Firestore Batches divididos em blocos seguros de até 500 operações atômicas.

---

## 3. Diagrama Entidade-Relacionamento Conceitual/Lógico (Mermaid)

O diagrama abaixo utiliza a notação Crow's Foot (Pé de Galinha), formalmente aceita em bancas acadêmicas e na literatura de Engenharia de Software (Pressman, Sommerville, Date).

```mermaid
erDiagram
    USERS ||--o{ FAVORITES : "favorita"
    USERS ||--o{ COOKING_HISTORY : "registra_preparo"
    USERS ||--o{ SHOPPING_LIST : "gerencia"
    USERS ||--o{ AI_RECIPES : "solicita_geracao"
    USERS ||--o{ PAYMENTS : "efetua_transacao"
    USERS ||--o| MEAL_PLANNER : "define_agenda"
    USERS ||--o{ RECIPES : "cadastra_audita"
    USERS ||--o{ RECIPE_REVIEWS : "publica_avaliacao"
    USERS ||--o{ BACKGROUND_JOBS : "enfileira_tarefas"

    RECIPES ||--o{ RECIPE_REVIEWS : "recebe_feedback"
    RECIPES ||--o{ FAVORITES : "referenciada_em"
    RECIPES ||--o{ COOKING_HISTORY : "concluida_em"
    RECIPES ||--o{ SHOPPING_LIST : "origina_itens"
    RECIPES ||--o{ MEAL_PLANNER : "alocada_em_refeicao"

    CATEGORIES ||--o{ RECIPES : "categoriza_por_tag"
    ACHIEVEMENTS ||--o{ USERS : "desbloqueada_por"

    USERS {
        string uid PK "Chave Primária Firebase Auth"
        string email UK "E-mail de acesso"
        string displayName "Nome público"
        string photoURL "URL do avatar no Storage"
        string birthDate "Data de nascimento"
        string role "Papel no sistema USER ou ADMIN"
        string culinaryLiteracyLevel "BEGINNER, INTERMEDIATE, ADVANCED"
        array diseases "Condicoes cronicas ex diabetes"
        array diets "Dietas vegano, keto, etc"
        array dietaryRestrictions "Alergenos gluten, lactose"
        array textureAversions "Aversoes pastoso, viscoso"
        string preferredCookingTime "Tempo medio preferido"
        int defaultPortions "Numero padrao de porcoes"
        array favoriteIngredients "Ingredientes preferidos"
        int completedRecipesCount "Total de receitas concluidas"
        array achievements "IDs dos trofeus conquistados"
        object accessibilitySettings "Preferencias de acessibilidade"
        object subscription "Dados do plano e cota de IA"
        object lgpdConsent "Termos, privacidade e consentimentos LGPD"
        string createdAt "Timestamp de criacao"
        string updatedAt "Timestamp de atualizacao"
    }

    RECIPES {
        string id PK "Identificador único da receita"
        string title "Nome gastronômico do prato"
        string titleLower "Título normalizado para busca"
        string description "Descrição detalhada"
        array ingredients "Lista de ingredientes e quantidades"
        array steps "Passos atômicos com tempos e vídeos"
        array tags "Tags inclusivas e temáticas"
        array allergens "Alérgenos contidos no prato"
        array textureTags "Perfil sensorial de texturas"
        string difficultyLevel "Nível de letramento culinário"
        int estimatedTimeMinutes "Tempo total em minutos"
        int servings "Rendimento em porções"
        string imageUrl "Foto de capa da receita"
        array images "Galeria de fotos do preparo"
        string videoUrl "Vídeo demonstrativo geral"
        array videos "Vídeos adicionais"
        object nutrition "Calorias, carbs, proteina, gordura"
        float averageRating "Média de avaliações 1.0 a 5.0"
        int totalReviews "Total de avaliações recebidas"
        array inclusiveHighlights "Destaques inclusivos mais votados"
        boolean isOfficial "Selo oficial da curadoria Tempera"
        string authorName "Nome público do autor"
        string createdBy FK "UID do usuário criador"
        string createdAt "Timestamp de criação"
        string updatedAt "Timestamp de atualização"
    }

    RECIPE_REVIEWS {
        string id PK "UID do avaliador"
        string recipeId FK "ID da receita avaliada"
        string userId FK "ID do usuário autor"
        string userDisplayName "Nome do usuário avaliador"
        string userPhotoURL "Foto de perfil do usuário"
        int rating "Nota quantitativa de 1 a 5"
        string comment "Comentário e dicas"
        array inclusiveTags "Tags sensoriais e inclusivas"
        string photoUrl "Foto real do prato preparado"
        string createdAt "Data de envio da avaliação"
        string updatedAt "Data de edição da avaliação"
    }

    FAVORITES {
        string recipeId PK_FK "ID da receita favoritada"
        string recipeTitle "Nome da receita desnormalizado"
        string favoritedAt "Data e hora do favoritamento"
    }

    COOKING_HISTORY {
        string id PK "UUID do registro histórico"
        string recipeId FK "ID da receita preparada"
        string recipeTitle "Título da receita"
        string recipeImageUrl "Foto de capa da receita"
        string cookedImageUrl "Foto real tirada pelo usuário"
        boolean usedHandsFree "Se utilizou comandos de voz e gestos"
        string notes "Notas e adaptações culinárias pessoais"
        int timeSpentMinutes "Tempo real gasto na cozinha"
        array tags "Tags gastronômicas da receita"
        string cookedAt "Timestamp do preparo"
        string createdAt "Timestamp de registro"
    }

    MEAL_PLANNER {
        string documentId PK "current_week do usuário"
        object monday "Slots de segunda-feira"
        object tuesday "Slots de terça-feira"
        object wednesday "Slots de quarta-feira"
        object thursday "Slots de quinta-feira"
        object friday "Slots de sexta-feira"
        object saturday "Slots de sábado"
        object sunday "Slots de domingo"
    }

    SHOPPING_LIST {
        string id PK "UUID do item de compra"
        string name "Nome do produto ou ingrediente"
        string quantity "Quantidade e unidade de medida"
        string category "Categoria de gôndola de supermercado"
        boolean checked "Status de item comprado no carrinho"
        string sourceRecipeId FK "ID da receita de origem opcional"
        string sourceRecipeTitle "Título da receita de origem"
        string createdAt "Data de adição à lista"
        string updatedAt "Data de alteração de status"
    }

    AI_RECIPES {
        string id PK "UUID da receita gerada"
        string title "Título gerado pela IA"
        string description "Explicação da combinação"
        array ingredients "Ingredientes da geladeira e despensa"
        array steps "Instruções adaptadas ao nível do usuário"
        int estimatedTimeMinutes "Tempo total estimado"
        string difficultyLevel "Nível de dificuldade adaptado"
        array tags "Tags de segurança alimentar"
        object nutrition "Macronutrientes estimados"
        string nanoTip "Dica acolhedora do Mascote Nano"
        array generatedFromIngredients "Ingredientes de entrada"
        string createdAt "Data de geração"
    }

    PAYMENTS {
        string paymentId PK "Identificador da transação"
        string uid FK "UID do usuário pagador"
        string planId "Identificador do plano escolhido"
        float amountBrl "Valor monetário em Reais R$"
        string status "pending, approved ou expired"
        string provider "Provedor mock ou mercadopago"
        string pixQrCodeBase64 "QR Code da cobrança PIX"
        string pixCopiaECola "Linha digitável do PIX"
        string createdAt "Data de emissão"
        string expiresAt "Data de expiração da cobrança"
        string approvedAt "Data de aprovação do pagamento"
        string anonymizedAt "Timestamp de anonimização LGPD Art. 16"
    }

    CATEGORIES {
        string id PK "Identificador da categoria"
        string name "Nome legível da categoria"
        string tag "Slug de filtragem"
        string description "Descrição para navegação"
        string color "Cor temática em formato Hexadecimal"
        string img "URL da ilustração no Storage"
    }

    ACHIEVEMENTS {
        string id PK "Identificador único do troféu"
        string title "Nome da conquista"
        string description "Critério para desbloqueio"
        string icon "Emoji ou ícone vetorial"
        string category "milestone, handsFree, nutrition, speed"
    }

    BACKGROUND_JOBS {
        string id PK "UUID da tarefa assíncrona"
        string userId FK "UID do usuário solicitante"
        string type "Tipo da tarefa assíncrona"
        string status "PENDING, PROCESSING, COMPLETED, FAILED"
        object payload "Parâmetros de execução da tarefa"
        object result "Resultado processado"
        string error "Mensagem de erro detalhada"
        int attempts "Tentativas efetuadas"
        int maxAttempts "Limite máximo de retentativas"
        string createdAt "Data de enfileiramento"
        string startedAt "Data de início do processamento"
        string completedAt "Data de finalização"
        int durationMs "Duração da execução em milissegundos"
    }
```

---

## 4. Diagrama de Topologia Física e Subcoleções Firestore

O diagrama abaixo ilustra como os nós de dados estão fisicamente estruturados no Cloud Firestore (Coleções Raiz versus Subcoleções Aninhadas com particionamento automático por usuário e receita):

```mermaid
graph TD
    subgraph FirestoreRoot ["🔥 Cloud Firestore (Nível Raiz)"]
        ColUsers["📁 users (Coleção Raiz)"]
        ColRecipes["📁 recipes (Coleção Raiz)"]
        ColPayments["📁 payments (Coleção Raiz)"]
    end

    subgraph UserDocument ["👤 Documento do Usuário: users/{uid}"]
        ColUsers --> DocUser["📄 {uid} - Perfil, Restrições, Preferências, Cota"]
        DocUser --> SubFav["📂 favorites/{recipeId} (Receitas Salvas)"]
        DocUser --> SubHist["📂 history/{historyId} (Histórico de Preparos e Fotos)"]
        DocUser --> SubMeal["📂 meal_planner/current_week (Planejador Semanal)"]
        DocUser --> SubShop["📂 shopping_list/{itemId} (Lista de Compras)"]
        DocUser --> SubAi["📂 ai_recipes/{recipeId} (Receitas da Geladeira IA)"]
    end

    subgraph RecipeDocument ["🍲 Documento da Receita: recipes/{recipeId}"]
        ColRecipes --> DocRecipe["📄 {recipeId} - Metadados, Ingredientes, Passos, Nutrição"]
        DocRecipe --> SubReviews["📂 reviews/{uid} (Avaliações Inclusivas & Fotos)"]
    end

    subgraph PaymentDocument ["💳 Documento de Pagamento: payments/{paymentId}"]
        ColPayments --> DocPay["📄 {paymentId} - Transação PIX, Status, Plano, Auditoria"]
    end

    DocUser -.->|"Referência por UID"| DocPay
    DocUser -.->|"Referência por UID"| SubReviews
    DocRecipe -.->|"Referência por ID"| SubFav
    DocRecipe -.->|"Referência por ID"| SubHist
    DocRecipe -.->|"Referência por ID"| SubMeal
    DocRecipe -.->|"Referência por ID"| SubShop

    classDef root fill:#ffefe6,stroke:#ff5722,stroke-width:2px,color:#d84315;
    classDef doc fill:#e8f4fd,stroke:#2196f3,stroke-width:2px,color:#0d47a1;
    classDef sub fill:#f1f8e9,stroke:#689f38,stroke-width:2px,color:#33691e;
    class ColUsers,ColRecipes,ColPayments root;
    class DocUser,DocRecipe,DocPay doc;
    class SubFav,SubHist,SubMeal,SubShop,SubAi,SubReviews sub;
```

---

## 5. Dicionário de Dados Detalhado (Data Dictionary)

Abaixo, cada entidade/coleção do ecossistema Tempera é especificada em formato tabular formal, explicitando atributos, tipos de dados em conformidade com o TypeScript e Zod, restrições de integridade, valores padrão e descrições semânticas de negócio.

### 5.1 Entidade USERS (Perfis de Usuários)
- **Localização:** Coleção raiz `users/{uid}`.
- **Descrição:** Armazena as informações cadastrais, de saúde alimentar, preferências sensoriais, configurações de acessibilidade motora/visual e dados de monetização do usuário.

| Campo | Tipo Físico | Restrição | Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- |
| `uid` | `string` | **PK** | — | Identificador único emitido pelo Firebase Authentication (RFC 4122). |
| `email` | `string` | **UK, NN** | — | Endereço de correio eletrônico corporativo ou pessoal do usuário. |
| `displayName` | `string` | Nulo | `null` | Nome completo ou apelido exibido nas telas da comunidade (2 a 60 caracteres). |
| `photoURL` | `string` | Nulo | `null` | URL pública da imagem de perfil hospedada no Firebase Storage. |
| `birthDate` | `string` | Nulo | `null` | Data de nascimento no formato ISO `YYYY-MM-DD` para cálculo etário. |
| `role` | `enum` | **NN** | `'USER'` | Nível de privilégio RBAC: `'USER'` (comum) ou `'ADMIN'` (gestão e auditoria). |
| `culinaryLiteracyLevel` | `enum` | **NN** | `'BEGINNER'` | Nível culinário: `'BEGINNER'` (iniciante), `'INTERMEDIATE'` ou `'ADVANCED'`. |
| `diseases` | `array<string>` | **NN** | `[]` | Condições crônicas cadastradas (ex: `['diabetes', 'hipertensao', 'celiaco']`). |
| `diets` | `array<string>` | **NN** | `[]` | Padrões alimentares adotados (ex: `['vegano', 'vegetariano', 'low-carb']`). |
| `dietaryRestrictions` | `array<string>` | **NN** | `[]` | Alergias e intolerâncias severas (ex: `['lactose', 'gluten', 'amendoim']`). |
| `textureAversions` | `array<string>` | **NN** | `[]` | Aversões sensoriais a texturas alimentares (ex: `['pastoso', 'viscoso']`). |
| `preferredCookingTime` | `string` | Opcional | `'30min'` | Faixa de tempo pretendida para o preparo das refeições diárias. |
| `defaultPortions` | `integer` | **NN** | `2` | Rendimento padrão de porções calculado automaticamente nos pratos. |
| `favoriteIngredients` | `array<string>` | **NN** | `[]` | Ingredientes favoritos utilizados para bonificar o ranqueamento no ForYou. |
| `completedRecipesCount` | `integer` | **NN** | `0` | Quantidade acumulada de pratos concluídos pelo usuário no sistema. |
| `achievements` | `array<string>` | **NN** | `[]` | Lista com os IDs de troféus e insígnias conquistados pelo usuário. |
| `accessibilitySettings` | `object` | **NN** | Objeto | Subdocumento contendo `voiceControlEnabled`, `gestureControlEnabled`, `highContrastMode` e `largeFont`. |
| `subscription` | `object` | **NN** | Objeto | Subdocumento contendo `tier` (`'FREE'` / `'PREMIUM'`), `active`, `planId`, `expiresAt` e `aiQuota`. |
| `lgpdConsent` | `object` | **NN** | Objeto | Registro de consentimento LGPD (`privacyPolicyAccepted`, `termsOfUseAccepted`, `sensitiveHealthDataConsent`, `aiPersonalizationConsent`, `termsVersion`, `acceptedAt`, `updatedAt`, `revokedAt`). |
| `createdAt` | `string` | **NN** | ISO UTC | Data e hora em que a conta foi criada na plataforma. |
| `updatedAt` | `string` | **NN** | ISO UTC | Data e hora da última modificação efetuada no perfil. |

---

### 5.2 Entidade RECIPES (Catálogo de Receitas)
- **Localização:** Coleção raiz `recipes/{id}`.
- **Descrição:** Contém o catálogo gastronômico de receitas oficiais da equipe Tempera ou colaborativas, contendo passos atômicos para navegação mãos-livres, tabela nutricional e tags inclusivas.

| Campo | Tipo Físico | Restrição | Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- |
| `id` | `string` | **PK** | UUID | Identificador exclusivo do documento da receita. |
| `title` | `string` | **NN** | — | Nome gastronômico do prato (ex: "Panqueca de Aveia e Banana"). |
| `titleLower` | `string` | **NN** | — | Título normalizado (minúsculo e sem acento) para indexação por prefixo. |
| `description` | `string` | **NN** | — | Texto descritivo e contextual da receita (até 2000 caracteres). |
| `ingredients` | `array<object>` | **NN** | — | Lista de ingredientes atômicos contendo `name` (nome) e `quantity` (quantidade). |
| `steps` | `array<object>` | **NN** | — | Passos ordenados contendo `order` (0..N), `instruction`, `estimatedTimeMinutes` e `videoUrl`. |
| `tags` | `array<string>` | **NN** | `[]` | Tags temáticas e alimentares (ex: `['vegano', 'rapido', 'sobremesa']`). |
| `allergens` | `array<string>` | **NN** | `[]` | Alérgenos presentes no prato (usado para desqualificar prato no perfil alérgico). |
| `textureTags` | `array<string>` | **NN** | `[]` | Mapeamento sensorial de texturas (ex: `['crocante', 'macio', 'suave']`). |
| `difficultyLevel` | `enum` | **NN** | `'BEGINNER'` | Nível exigido de habilidades: `'BEGINNER'`, `'INTERMEDIATE'` ou `'ADVANCED'`. |
| `estimatedTimeMinutes` | `integer` | **NN** | `30` | Duração total estimada para preparo completo do prato. |
| `servings` | `integer` | **NN** | `2` | Rendimento médio de porções adultas da receita. |
| `imageUrl` | `string` | Nulo | `null` | URL pública da foto de capa no Storage. |
| `images` | `array<string>` | **NN** | `[]` | Galeria de imagens demonstrativas do prato e seus ingredientes. |
| `videoUrl` | `string` | Nulo | `null` | URL do vídeo geral ou animação explicativa do prato. |
| `videos` | `array<string>` | **NN** | `[]` | Lista com múltiplos vídeos e ângulos do preparo. |
| `nutrition` | `object` | Opcional | — | Subdocumento nutricional: `calories`, `carbs`, `protein`, `fat` e `fiber`. |
| `averageRating` | `float` | **NN** | `0.0` | Média ponderada de avaliações comunitárias (escala de 1.0 a 5.0). |
| `totalReviews` | `integer` | **NN** | `0` | Quantidade total de avaliações recebidas pela receita. |
| `inclusiveHighlights` | `array<string>` | **NN** | `[]` | Tags inclusivas mais votadas pelos usuários na comunidade. |
| `isOfficial` | `boolean` | **NN** | `false` | Indica se a receita passou por curadoria e testes da equipe do Tempera. |
| `authorName` | `string` | **NN** | `'Tempera'` | Nome público do autor ou da entidade publicadora. |
| `createdBy` | `string` | **FK** | — | UID do usuário/administrador que inseriu o registro no banco. |
| `createdAt` | `string` | **NN** | ISO UTC | Data e hora de publicação da receita. |
| `updatedAt` | `string` | **NN** | ISO UTC | Data e hora da última revisão técnica ou de conteúdo. |

---

### 5.3 Entidade RECIPE_REVIEWS (Avaliações e Métricas Sensoriais)
- **Localização:** Subcoleção `recipes/{recipeId}/reviews/{uid}`.
- **Descrição:** Registra a avaliação quantitativa e qualitativa dada pela comunidade para uma receita específica, com destaque para a validação sensorial e inclusiva.

| Campo | Tipo Físico | Restrição | Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- |
| `id` | `string` | **PK (UID)** | — | UID do usuário avaliador (garante no máximo 1 avaliação por usuário/receita). |
| `recipeId` | `string` | **FK** | — | Chave estrangeira referenciando o ID da receita avaliada. |
| `userId` | `string` | **FK** | — | UID do usuário autor da avaliação. |
| `userDisplayName` | `string` | **NN** | — | Nome de exibição do autor desnormalizado para consultas rápidas. |
| `userPhotoURL` | `string` | Nulo | `null` | Foto de perfil do autor para exibição na listagem. |
| `rating` | `integer` | **NN** | — | Nota numérica atribuída de 1 a 5 estrelas. |
| `comment` | `string` | Nulo | `null` | Depoimento textual com observações e adaptações feitas (até 500 caracteres). |
| `inclusiveTags` | `array<enum>` | **NN** | `[]` | Tags inclusivas votadas (ex: `CLEAR_FOR_BEGINNERS`, `MOTOR_ACCESSIBLE`, `GLUTEN_FREE_FRIENDLY`). |
| `photoUrl` | `string` | Nulo | `null` | Foto real do prato preparado pelo próprio usuário na cozinha. |
| `createdAt` | `string` | **NN** | ISO UTC | Data e hora de publicação da avaliação. |
| `updatedAt` | `string` | **NN** | ISO UTC | Data e hora de eventual reavaliação. |

---

### 5.4 Entidade FAVORITES (Favoritos do Usuário)
- **Localização:** Subcoleção `users/{uid}/favorites/{recipeId}`.
- **Descrição:** Tabela associativa NoSQL que relaciona um usuário às suas receitas preferidas para consulta instantânea.

| Campo | Tipo Físico | Restrição | Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- |
| `recipeId` | `string` | **PK, FK** | — | Identificador da receita favoritada. |
| `recipeTitle` | `string` | **NN** | — | Título da receita desnormalizado para exibição veloz em listas. |
| `favoritedAt` | `string` | **NN** | ISO UTC | Data e hora em que o usuário favoritou a receita. |

---

### 5.5 Entidade COOKING_HISTORY (Histórico de Preparo Hands-Free)
- **Localização:** Subcoleção `users/{uid}/history/{historyId}`.
- **Descrição:** Registra a conclusão efetiva de um preparo na cozinha, integrando fotos reais feitas pelo usuário, tempos gastos e gatilhos de gamificação.

| Campo | Tipo Físico | Restrição | Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- |
| `id` | `string` | **PK** | UUID | Identificador exclusivo do registro histórico. |
| `recipeId` | `string` | **FK** | — | Chave estrangeira apontando para a receita preparada. |
| `recipeTitle` | `string` | **NN** | — | Nome da receita preparada. |
| `recipeImageUrl` | `string` | Nulo | `null` | Imagem oficial da receita de referência. |
| `cookedImageUrl` | `string` | Nulo | `null` | Foto real enviada pelo usuário após finalizar o prato. |
| `usedHandsFree` | `boolean` | **NN** | `false` | Flag que indica se o usuário cozinhou via comandos de gestos e voz (MediaPipe). |
| `notes` | `string` | Nulo | `null` | Anotações pessoais (ex: "adicionei menos sal", "fiz sem pimenta"). |
| `timeSpentMinutes` | `integer` | Nulo | `null` | Duração real que o usuário levou na sessão de culinária. |
| `tags` | `array<string>` | **NN** | `[]` | Cópia das tags da receita para alimentar estatísticas mensais. |
| `cookedAt` | `string` | **NN** | ISO UTC | Momento em que a receita foi finalizada no dispositivo. |
| `createdAt` | `string` | **NN** | ISO UTC | Momento da persistência no servidor. |

---

### 5.6 Entidade MEAL_PLANNER (Planejador Semanal de Refeições)
- **Localização:** Subcoleção `users/{uid}/meal_planner/current_week`.
- **Descrição:** Matriz semanal de 7 dias x 4 refeições diárias (café da manhã, almoço, lanche e jantar), permitindo organização prévia da alimentação familiar.

| Campo | Tipo Físico | Restrição | Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- |
| `documentId` | `string` | **PK** | `'current_week'` | Identificador fixo da semana vigente do usuário. |
| `monday` | `object` | **NN** | Objeto | Mapeamento dos slots `breakfast`, `lunch`, `snack` e `dinner` de Segunda-feira. |
| `tuesday` | `object` | **NN** | Objeto | Mapeamento dos 4 slots de Terça-feira. |
| `wednesday` | `object` | **NN** | Objeto | Mapeamento dos 4 slots de Quarta-feira. |
| `thursday` | `object` | **NN** | Objeto | Mapeamento dos 4 slots de Quinta-feira. |
| `friday` | `object` | **NN** | Objeto | Mapeamento dos 4 slots de Sexta-feira. |
| `saturday` | `object` | **NN** | Objeto | Mapeamento dos 4 slots de Sábado. |
| `sunday` | `object` | **NN** | Objeto | Mapeamento dos 4 slots de Domingo. |

*Estrutura de cada Slot de Refeição:*
- `recipeId` (`string | null`): FK para a receita do catálogo, se houver.
- `recipeTitle` (`string`): Título da receita ou nome personalizado inserido pelo usuário.
- `recipeImageUrl` (`string | null`): Foto de capa para o card de refeição.
- `estimatedTimeMinutes` (`number | null`): Tempo estimado.
- `isCustom` (`boolean`): `true` se for prato caseiro livre ou `false` se veio do catálogo.
- `notes` (`string | null`): Lembretes específicos da refeição.
- `updatedAt` (`string`): Data e hora da última modificação do slot.

---

### 5.7 Entidade SHOPPING_LIST (Lista de Compras Inteligente)
- **Localização:** Subcoleção `users/{uid}/shopping_list/{itemId}`.
- **Descrição:** Lista de supermercado inteligente categorizada automaticamente por setor de loja (hortifrúti, açougue, despensa, etc.) com sincronização atômica.

| Campo | Tipo Físico | Restrição | Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- |
| `id` | `string` | **PK** | UUID | Identificador exclusivo do item na lista de compras. |
| `name` | `string` | **NN** | — | Nome do produto ou ingrediente (ex: "Farinha de Aveia"). |
| `quantity` | `string` | **NN** | — | Quantidade e medida (ex: "500g", "2 unidades", "1 xícara"). |
| `category` | `enum` | **NN** | `'other'` | Setor da gôndola: `produce`, `butchery`, `dairy`, `pantry`, `spices`, `bakery`, `other`. |
| `checked` | `boolean` | **NN** | `false` | Indica se o item já foi colocado no carrinho de compras. |
| `sourceRecipeId` | `string` | FK, Nulo | `null` | Chave estrangeira da receita geradora do ingrediente (se importado). |
| `sourceRecipeTitle` | `string` | Nulo | `null` | Título da receita geradora para rastreabilidade culinária. |
| `createdAt` | `string` | **NN** | ISO UTC | Data e hora de inclusão do produto. |
| `updatedAt` | `string` | **NN** | ISO UTC | Data da última alteração de quantidade ou checagem. |

---

### 5.8 Entidade AI_RECIPES (Receitas Personalizadas da Geladeira IA)
- **Localização:** Subcoleção `users/{uid}/ai_recipes/{recipeId}`.
- **Descrição:** Armazena as receitas exclusivas geradas sob demanda pelo modelo de IA (Ollama Qwen 2.5 local ou Gemini Flash em nuvem) a partir de sobras da geladeira do usuário.

| Campo | Tipo Físico | Restrição | Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- |
| `id` | `string` | **PK** | UUID | Identificador exclusivo da receita gerada por IA. |
| `title` | `string` | **NN** | — | Nome criativo gerado pelo modelo linguístico. |
| `description` | `string` | **NN** | — | Justificativa de como o prato atende aos critérios do usuário. |
| `ingredients` | `array<object>` | **NN** | — | Ingredientes com flag `isFromFridge` (se veio da geladeira ou despensa básica). |
| `steps` | `array<object>` | **NN** | — | Passo a passo atômico adaptado ao nível do usuário. |
| `estimatedTimeMinutes` | `integer` | **NN** | — | Tempo total calculado de cocção e preparo. |
| `difficultyLevel` | `enum` | **NN** | — | Nível de complexidade gerado (`BEGINNER`, etc.). |
| `tags` | `array<string>` | **NN** | — | Tags nutricionais geradas (ex: `sem-gluten`, `rapido`). |
| `nutrition` | `object` | **NN** | — | Estimativas de calorias, carboidratos, proteínas, gorduras e fibras. |
| `nanoTip` | `string` | **NN** | — | Mensagem acolhedora com emojis emitida pelo Mascote Nano. |
| `generatedFromIngredients`| `array<string>` | **NN** | — | Lista exata de ingredientes digitados pelo usuário na geladeira. |
| `createdAt` | `string` | **NN** | ISO UTC | Timestamp do processamento da IA. |

---

### 5.9 Entidade PAYMENTS (Cobranças PIX e Assinaturas)
- **Localização:** Coleção raiz `payments/{paymentId}`.
- **Descrição:** Registra as transações de pagamento via PIX para auditoria financeira, validação de webhooks e liberação de planos de assinatura.

| Campo | Tipo Físico | Restrição | Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- |
| `paymentId` | `string` | **PK** | UUID | Identificador exclusivo da cobrança gerada. |
| `uid` | `string` | **FK** | — | Chave estrangeira referenciando o UID do usuário pagador. |
| `planId` | `string` | **NN** | — | ID do plano de assinatura (ex: `'monthly_chef'`, `'annual_chef'`). |
| `amountBrl` | `float` | **NN** | — | Valor monetário nominal cobrado em Reais (R$). |
| `status` | `enum` | **NN** | `'pending'` | Estado da transação: `'pending'`, `'approved'` ou `'expired'`. |
| `provider` | `string` | **NN** | `'mock'` | Provedor de pagamento que processou o gateway (ex: Mercado Pago, Mock). |
| `pixQrCodeBase64` | `string` | Nulo | `null` | Representação visual em base64 da imagem do QR Code PIX. |
| `pixCopiaECola` | `string` | **NN** | — | Código textual "Copia e Cola" do Banco Central para pagamento no app bancário. |
| `createdAt` | `string` | **NN** | ISO UTC | Data e hora de criação da cobrança. |
| `expiresAt` | `string` | **NN** | ISO UTC | Prazo limite de validade do QR Code PIX antes de expirar (TTL). |
| `approvedAt` | `string` | Nulo | `null` | Data e hora da aprovação da cobrança PIX. |
| `anonymizedAt` | `string` | Nulo | `null` | Timestamp em que o `uid` foi substituído por `ANONYMIZED_LGPD` após exclusão da conta (Art. 16, I). |

---

### 5.10 Entidade CATEGORIES (Categorias Culinárias)
- **Localização:** Coleção raiz / Catálogo de Referência `categories`.
- **Descrição:** Categorias gastronômicas temáticas que alimentam as barras de filtros do aplicativo web e mobile.

| Campo | Tipo Físico | Restrição | Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- |
| `id` | `string` | **PK** | — | Slug identificador da categoria (ex: `'sem-gluten'`, `'rapidas'`). |
| `name` | `string` | **NN** | — | Nome visual e amigável da categoria (ex: "Sem Glúten", "Rápidas"). |
| `tag` | `string` | **NN** | — | Tag correspondente indexada nas receitas para busca. |
| `description` | `string` | **NN** | — | Descrição textual da proposta da categoria. |
| `color` | `string` | **NN** | — | Código de cor hexadecimal neo-brutalista para identidade visual. |
| `img` | `string` | **NN** | — | Caminho ou URL do ícone representativo no sistema. |

---

### 5.11 Entidade ACHIEVEMENTS (Catálogo de Conquistas e Gamificação)
- **Localização:** Catálogo Estático de Sistema / Domínio.
- **Descrição:** Catálogo das insígnias e troféus que recompensam o progresso culinário do usuário e incentivam o uso de recursos inclusivos e mãos-livres.

| Campo | Tipo Físico | Restrição | Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- |
| `id` | `string` | **PK** | — | Identificador do troféu (ex: `FIRST_DISH`, `HANDS_FREE_MASTER`, `INCLUSIVE_CHEF`). |
| `title` | `string` | **NN** | — | Nome da conquista (ex: "Mestre dos Gestos", "Chef Inclusivo"). |
| `description` | `string` | **NN** | — | Requisito cumprido pelo usuário para desbloquear o troféu. |
| `icon` | `string` | **NN** | — | Emoji visual ou identificador de ícone vetorial. |
| `category` | `enum` | **NN** | — | Categoria da conquista: `milestone`, `handsFree`, `nutrition` ou `speed`. |

---

### 5.12 Entidade BACKGROUND_JOBS (Fila e Auditoria de Tarefas Assíncronas)
- **Localização:** Mecanismo de Fila Assíncrona e Auditoria `jobs`.
- **Descrição:** Rastreia e processa tarefas pesadas em segundo plano (otimização de mídia em WebP, pré-aquecimento de cache ForYou, relatórios nutricionais) com tolerância a falhas.

| Campo | Tipo Físico | Restrição | Padrão | Descrição de Negócio |
| :--- | :--- | :---: | :---: | :--- |
| `id` | `string` | **PK** | UUID | Identificador exclusivo da tarefa assíncrona. |
| `userId` | `string` | **FK** | — | UID do usuário que disparou o processo (isolamento de tenant). |
| `type` | `enum` | **NN** | — | Tipo: `OPTIMIZE_RECIPE_MEDIA`, `PRECOMPUTE_FOR_YOU`, `GENERATE_NUTRITION_REPORT`, etc. |
| `status` | `enum` | **NN** | `'PENDING'` | Estado do ciclo de vida: `'PENDING'`, `'PROCESSING'`, `'COMPLETED'`, `'FAILED'`. |
| `payload` | `object` | **NN** | `{}` | Dados de entrada necessários para a execução da tarefa. |
| `result` | `object` | Nulo | `null` | Objeto com os dados processados e mensagens de sucesso. |
| `error` | `string` | Nulo | `null` | Descrição técnica do erro em caso de falha de execução. |
| `attempts` | `integer` | **NN** | `0` | Quantidade de vezes em que a tarefa foi tentada. |
| `maxAttempts` | `integer` | **NN** | `3` | Limite tolerado de retentativas antes de declarar falha fatal. |
| `createdAt` | `string` | **NN** | ISO UTC | Data e hora de enfileiramento. |
| `startedAt` | `string` | Nulo | `null` | Timestamp de início pelo worker em segundo plano. |
| `completedAt` | `string` | Nulo | `null` | Timestamp de término do processamento. |
| `durationMs` | `integer` | Nulo | `null` | Tempo decorrido de execução em milissegundos. |

---

## 6. Matriz de Cardinalidades e Integridade Referencial

A tabela a seguir sistematiza todas as relações entre as entidades do sistema, detalhando as cardinalidades mínimas e máximas de acordo com a notação formal de modelagem de dados:

| Entidade Origem | Cardinalidade | Entidade Destino | Tipo de Ligação | Descrição Semântica e Mecanismo de Integridade |
| :--- | :---: | :--- | :--- | :--- |
| **USERS** | $1 : (0..N)$ | **RECIPES** | Chave Estrangeira | Um usuário (admin ou curador) pode cadastrar e auditar zero ou várias receitas. Cada receita possui exatamente um `createdBy`. |
| **USERS** | $1 : (0..N)$ | **RECIPE_REVIEWS** | Subcoleção | Um usuário pode redigir avaliações em diferentes receitas. Em cada receita, o UID do usuário atua como ID do documento, garantindo no máximo 1 review por usuário por receita. |
| **RECIPES** | $1 : (0..N)$ | **RECIPE_REVIEWS** | Subcoleção | Uma receita pode receber zero ou milhares de avaliações da comunidade. Se a receita for removida, a subcoleção de avaliações é excluída em cascata. |
| **USERS** | $1 : (0..N)$ | **FAVORITES** | Subcoleção | Um usuário pode marcar de zero a $N$ receitas como favoritas. A exclusão de um favorito remove apenas o nó da subcoleção. |
| **RECIPES** | $1 : (0..N)$ | **FAVORITES** | Referência Lógica | Uma receita pode estar favoritada por múltiplos usuários de forma desacoplada. |
| **USERS** | $1 : (0..N)$ | **COOKING_HISTORY** | Subcoleção | Um usuário acumula registros de cada sessão de culinária concluída, armazenando fotos reais e tempos de cocção. |
| **RECIPES** | $1 : (0..N)$ | **COOKING_HISTORY** | Chave Estrangeira | Uma receita pode ser preparada repetidas vezes pelo mesmo usuário ou por usuários diferentes ao longo do tempo. |
| **USERS** | $1 : (0..1)$ | **MEAL_PLANNER** | Subcoleção | Cada usuário possui um único documento de planejamento semanal ativo (`current_week`), atualizado continuamente. |
| **RECIPES** | $1 : (0..N)$ | **MEAL_PLANNER** | Referência Lógica | Uma receita pode ser alocada em múltiplos slots de refeição ao longo da semana. |
| **USERS** | $1 : (0..N)$ | **SHOPPING_LIST** | Subcoleção | O usuário gerencia múltiplos itens de supermercado, marcando e desmarcando produtos em tempo real. |
| **RECIPES** | $1 : (0..N)$ | **SHOPPING_LIST** | Chave Estrangeira | Os ingredientes de uma receita podem ser exportados em lote para a lista de compras (`sourceRecipeId`). |
| **USERS** | $1 : (0..N)$ | **AI_RECIPES** | Subcoleção | O usuário pode gerar receitas personalizadas através do motor de IA a partir de itens da sua geladeira. |
| **USERS** | $1 : (0..N)$ | **PAYMENTS** | Coleção Raiz | Um usuário pode emitir diversas cobranças PIX ao longo do tempo para aquisição ou renovação de assinaturas. |
| **ACHIEVEMENTS**| $1 : (0..N)$ | **USERS** | Array Referencial | Uma conquista do catálogo pode ser alcançada por múltiplos usuários, sendo registrada no array `users.achievements`. |
| **CATEGORIES** | $1 : (0..N)$ | **RECIPES** | Taxonomia por Tag | Uma categoria agrupa logicamente múltiplas receitas através da correspondência de tags normalizadas. |

---

## 7. Estratégias de Indexação e Consultas Compostas

Para assegurar tempos de resposta inferiores a **100ms** na API REST mesmo sob volumetria de dados elevada, o banco de dados implementa os seguintes índices simples e compostos no Firestore (`firestore.indexes.json`):

1. **Índice Composto: Busca por Tags + Ordenação Alfabética**:
   - **Coleção:** `recipes`
   - **Campos:** `tags` (Array Contains) + `titleLower` (Ascendente)
   - **Finalidade:** Permite filtrar receitas por etiquetas inclusivas (ex: `zero-lactose`, `vegano`) mantendo a paginação alfabética rápida via cursores (`startAfter`).

2. **Índice de Histórico Cronológico**:
   - **Coleção:** `users/{uid}/history`
   - **Campos:** `cookedAt` (Descendente)
   - **Finalidade:** Alimentar a tela de histórico e fotos recentes do usuário com zero custo computacional de ordenação em memória.

3. **Índice de Lista de Compras**:
   - **Coleção:** `users/{uid}/shopping_list`
   - **Campos:** `checked` (Ascendente) + `createdAt` (Descendente)
   - **Finalidade:** Separar itens pendentes de itens já concluídos no carrinho de compras.

4. **Índice de Cobranças por Expiração**:
   - **Coleção:** `payments`
   - **Campos:** `status` (Ascendente) + `expiresAt` (Ascendente)
   - **Finalidade:** Viabiliza o job periódico `CLEANUP_EXPIRED_DATA` para invalidação de QR Codes PIX expirados.

---

## 8. Código Fonte Alternativo em PlantUML

Caso a comissão avaliadora ou o orientador do TCC prefiram diagramas compilados em **PlantUML** ou importáveis no software **StarUML / Enterprise Architect**, o código canônico correspondente está disponibilizado abaixo:

```plantuml
@startuml Diagrama_ER_Tempera
!theme plain
skinparam linetype ortho
skinparam roundcorner 5
skinparam shadowing false

entity "USERS" as users {
  * uid : VARCHAR(128) [PK]
  --
  * email : VARCHAR(100) [UK]
  displayName : VARCHAR(60)
  photoURL : VARCHAR(500)
  birthDate : DATE
  * role : ENUM('USER', 'ADMIN')
  * culinaryLiteracyLevel : ENUM
  diseases : ARRAY<VARCHAR>
  diets : ARRAY<VARCHAR>
  dietaryRestrictions : ARRAY<VARCHAR>
  textureAversions : ARRAY<VARCHAR>
  preferredCookingTime : VARCHAR(30)
  defaultPortions : INT
  favoriteIngredients : ARRAY<VARCHAR>
  completedRecipesCount : INT
  achievements : ARRAY<VARCHAR>
  accessibilitySettings : JSON
  subscription : JSON
  lgpdConsent : JSON
  * createdAt : TIMESTAMP
  * updatedAt : TIMESTAMP
}

entity "RECIPES" as recipes {
  * id : VARCHAR(64) [PK]
  --
  * title : VARCHAR(100)
  * titleLower : VARCHAR(100)
  * description : TEXT
  * ingredients : JSON_ARRAY
  * steps : JSON_ARRAY
  tags : ARRAY<VARCHAR>
  allergens : ARRAY<VARCHAR>
  textureTags : ARRAY<VARCHAR>
  * difficultyLevel : ENUM
  estimatedTimeMinutes : INT
  servings : INT
  imageUrl : VARCHAR(500)
  images : ARRAY<VARCHAR>
  videoUrl : VARCHAR(500)
  videos : ARRAY<VARCHAR>
  nutrition : JSON
  averageRating : FLOAT
  totalReviews : INT
  inclusiveHighlights : ARRAY<VARCHAR>
  isOfficial : BOOLEAN
  authorName : VARCHAR(100)
  * createdBy : VARCHAR(128) [FK]
  * createdAt : TIMESTAMP
  * updatedAt : TIMESTAMP
}

entity "RECIPE_REVIEWS" as reviews {
  * id : VARCHAR(128) [PK, FK]
  --
  * recipeId : VARCHAR(64) [FK]
  * userId : VARCHAR(128) [FK]
  * userDisplayName : VARCHAR(60)
  userPhotoURL : VARCHAR(500)
  * rating : INT
  comment : VARCHAR(500)
  inclusiveTags : ARRAY<ENUM>
  photoUrl : VARCHAR(500)
  * createdAt : TIMESTAMP
  * updatedAt : TIMESTAMP
}

entity "FAVORITES" as favorites {
  * recipeId : VARCHAR(64) [PK, FK]
  --
  * recipeTitle : VARCHAR(100)
  * favoritedAt : TIMESTAMP
}

entity "COOKING_HISTORY" as history {
  * id : VARCHAR(64) [PK]
  --
  * recipeId : VARCHAR(64) [FK]
  * recipeTitle : VARCHAR(100)
  recipeImageUrl : VARCHAR(500)
  cookedImageUrl : VARCHAR(500)
  usedHandsFree : BOOLEAN
  notes : VARCHAR(500)
  timeSpentMinutes : INT
  tags : ARRAY<VARCHAR>
  * cookedAt : TIMESTAMP
  * createdAt : TIMESTAMP
}

entity "MEAL_PLANNER" as planner {
  * documentId : VARCHAR(32) [PK]
  --
  monday : JSON
  tuesday : JSON
  wednesday : JSON
  thursday : JSON
  friday : JSON
  saturday : JSON
  sunday : JSON
}

entity "SHOPPING_LIST" as shopping {
  * id : VARCHAR(64) [PK]
  --
  * name : VARCHAR(100)
  * quantity : VARCHAR(50)
  * category : ENUM
  * checked : BOOLEAN
  sourceRecipeId : VARCHAR(64) [FK]
  sourceRecipeTitle : VARCHAR(100)
  * createdAt : TIMESTAMP
  * updatedAt : TIMESTAMP
}

entity "AI_RECIPES" as ai_recipes {
  * id : VARCHAR(64) [PK]
  --
  * title : VARCHAR(100)
  * description : TEXT
  ingredients : JSON_ARRAY
  steps : JSON_ARRAY
  estimatedTimeMinutes : INT
  difficultyLevel : ENUM
  tags : ARRAY<VARCHAR>
  nutrition : JSON
  nanoTip : TEXT
  generatedFromIngredients : ARRAY<VARCHAR>
  * createdAt : TIMESTAMP
}

entity "PAYMENTS" as payments {
  * paymentId : VARCHAR(64) [PK]
  --
  * uid : VARCHAR(128) [FK]
  * planId : VARCHAR(64)
  * amountBrl : DECIMAL(10,2)
  * status : ENUM('pending','approved','expired')
  * provider : VARCHAR(32)
  pixQrCodeBase64 : TEXT
  * pixCopiaECola : TEXT
  * createdAt : TIMESTAMP
  * expiresAt : TIMESTAMP
  approvedAt : TIMESTAMP
  anonymizedAt : TIMESTAMP
}

users ||--o{ favorites : "armazena"
users ||--o{ history : "possui"
users ||--o{ shopping : "gerencia"
users ||--o{ ai_recipes : "solicita"
users ||--o| planner : "configura"
users ||--o{ payments : "realiza"
users ||--o{ recipes : "cadastra"
users ||--o{ reviews : "escreve"

recipes ||--o{ reviews : "recebe"
recipes ||--o{ favorites : "e_referenciada"
recipes ||--o{ history : "e_executada"
recipes ||--o{ shopping : "origina"

@enduml
```

---

## 9. Considerações Finais para a Apresentação do TCC

A modelagem de dados documentada neste arquivo reflete com fidelidade o código-fonte em produção no repositório do **Tempera**. 

### 🌟 Destaques de Defesa para a Banca Avaliadora:
1. **Segurança de Tipos Ponta a Ponta**: A integridade dos dados não depende apenas de restrições de banco, mas é ativamente assegurada por middlewares de validação com **Zod**, sanitização contra ataques de injeção e XSS no backend e tipagem estrita no frontend e mobile.
2. **Resiliência, Desacoplamento e Direitos do Titular (LGPD)**: O particionamento em subcoleções sob `users/{uid}` garante isolamento multi-tenant dos dados sensíveis (`diseases`, `diets`, `dietaryRestrictions`, `textureAversions`) e viabiliza os endpoints de conformidade com a **Lei nº 13.709/2018 (LGPD)**: `GET /api/auth/me/export` (Portabilidade em JSON — Art. 18, V), `GET/PUT /api/auth/me/consent` (Revogação granular de dados sensíveis e IA com limpeza imediata — Art. 11 e Art. 18, IX) e `DELETE /api/auth/me` (Eliminação em cascata das subcoleções, receitas, avaliações e avatar no Storage, com anonimização fiscal `uid: 'ANONYMIZED_LGPD'` e `anonymizedAt` em `payments` — Art. 16, I e Art. 18, VI).
3. **Escalabilidade Financeira**: A desnormalização controlada e o cacheamento em dois níveis (Dicionário Culinário Local + IA Híbrida) protegem o sistema contra estouro de cotas e custos excessivos de nuvem.

---
*Documento homologado e alinhado aos módulos implementados no backend Fastify, frontend Next.js e mobile React Native.*
