# 🚀 Planejamento Funcional, Engenharia de Software e Inovações - Tempera

Este documento consolida as diretrizes estratégicas de negócio, engenharia de software, acessibilidade e inovações técnicas para o projeto **Tempera**, servindo como base tanto para o desenvolvimento do sistema quanto para a documentação acadêmica do TCC.

---

## 🎯 1. Visão do Produto & Pilares Centrais

O **Tempera** é uma plataforma inclusiva de assistência culinária adaptativa desenvolvida com foco em:
1. **Neurodiversidade & TDAH/TEA**: Interfaces limpas, instruções atômicas passo a passo, mascote motivacional (Nano) e redução de sobrecarga cognitiva.
2. **Seletividade Alimentar, Alergias & Texturas**: Filtros estritos que eliminam alérgenos (glúten, lactose, amendoim) e aversões táteis/sensoriais (viscoso, pastoso, crocante).
3. **Cozinha Sem as Mãos (Hands-Free)**: Controle por gestos (MediaPipe) e comandos de voz para que o usuário não precise encostar a mão suja de comida no celular.
4. **Baixo Letramento Culinário**: Linguagem simplificada e explicações visuais de técnicas e termos da cozinha.

---

## 🧠 2. Módulos Funcionais e Regras de Negócio

```mermaid
graph TD
    A[Cliente Mobile / Web] -->|HTTP / Brotli| B(Fastify REST API)
    B --> C{Módulos de Domínio}
    C --> D[Auth & Perfil Inclusivo]
    C --> E[Receitas & Navegação Atômica]
    C --> F[Motor Híbrido de Substituições]
    C --> G[Despensa & Lista de Compras]
    C --> H[Feedback Sensorial & Histórico]
    B --> I[Firebase Admin / Firestore]
```

### A. Motor Híbrido de Substituição de Ingredientes (`Substitutions Engine`)
* **Problema**: O usuário não possui um ingrediente ou é intolerante, mas consultas constantes a LLMs (IA) geram custos e latência de rede.
* **Solução Arquitetural em Duas Camadas**:
  1. **Camada 1 (Dicionário Culinário Determinístico - Cache/Memória)**:
     - 90% das substituições comuns são matemáticas e imediatas (`0ms`, `R$ 0,00`, sem risco de alucinação alérgica).
     - Exemplos:
       - *Leite de Vaca* ➔ Leite de Aveia (1:1), Leite de Amêndoas (1:1), Leite de Coco.
       - *Farinha de Trigo (Glúten)* ➔ Mix de Farinha de Arroz (60%) + Fécula de Batata (30%) + Polvilho Doce (10%) + Goma Xantana.
       - *Ovo (em bolos)* ➔ Aquafaba (3 colheres de sopa por ovo) ou Gel de Linhaça.
       - *Manteiga* ➔ Óleo de Coco ou Azeite de Oliva (80% da proporção).
  2. **Camada 2 (Fallback com IA + Cache Dinâmico)**:
     - Ingredientes raros ou exóticos (ex: *za'atar, tucupi, matchá*) acionam a Gemini API.
     - O resultado gerado é automaticamente indexado no Firestore/Cache local para que futuras buscas do mesmo ingrediente sejam gratuitas e instantâneas.

### B. Modo Culinária Local-First (Client-Side State)
* **Arquitetura**: O estado da sessão de cozinha (passo atual, timers independentes, ingredientes riscados e tracking de gestos MediaPipe) é mantido **localmente no dispositivo do usuário** (Local-First).
* **Benefícios**:
  * **Zero Latência (60 FPS)**: O reconhecimento de gestos e voz responde instantaneamente.
  * **Resiliência Offline**: Se o Wi-Fi da cozinha oscilar, a receita não trava.
  * **Sincronização Final**: Apenas ao concluir o preparo, o app envia `POST /api/recipes/:id/complete` para registrar o histórico e computar métricas/conquistas.

### C. Despensa Inteligente (`Pantry`) & Lista de Compras
* **Minha Despensa**: O usuário cadastra ingredientes que tem disponíveis em casa.
* **Algoritmo de Match Culinário**: O sistema cruza os ingredientes da despensa com as receitas do banco e ordena por proximidade:
  > *"Você tem 4 de 5 ingredientes para fazer Panqueca de Aveia com Banana!"*
* **Exportação para Lista de Compras**: Um botão gera a lista de compras apenas com os itens faltantes, com categorização de supermercado (Hortifrúti, Mercearia, Refrigerados).

### D. Avaliações e Feedbacks Sensoriais / Sonoros
* Substituição de avaliações genéricas de estrelas por **métricas sensoriais**:
  * 🎚️ **Esforço Motor**: Exige muita força/corte ou é fácil?
  * 👃 **Intensidade de Odor**: Suave, neutro ou cheiro forte persistente?
  * 🥄 **Textura Final**: Aveludada, crocante, macia, fibrosa.
* **Feedbacks Sonoros e Haptic**:
  * Efeitos sonoros suaves para confirmação de gestos, timers concluídos e comemorações com o mascote Nano.

---

## 🧪 3. Engenharia de Software & Matriz de Testes (QA)

Estrutura formal de garantia de qualidade para a disciplina de **Qualidade e Teste de Software**:

### A. Pirâmide de Testes no Tempera:
1. **Testes Unitários (Vitest)**: Validação de Schemas Zod, regras de sanitização XSS, métodos de serviço desacoplados e classes de erro (`AppError`).
2. **Testes de Integração (Fastify Inject)**: Simulação de requisições HTTP reais sem portas de rede, testando middlewares, headers, plugins e códigos de status.
3. **Testes de Caso de Uso e Segurança**:

| ID do Caso | Descrição do Caso de Teste | Entrada | Resultado Esperado | Nível |
| :--- | :--- | :--- | :--- | :---: |
| **CT-AUTH-01** | Cadastro de usuário com perfil inclusivo | Email, senha, nível BEGINNER e restrições | `201 Created` + JWT + Perfil Firestore | Integração |
| **CT-AUTH-02** | Rejeição de e-mail duplicado | E-mail já cadastrado | `409 Conflict` + `AUTH_EMAIL_ALREADY_IN_USE` | Segurança |
| **CT-AUTH-03** | Validação de credenciais incorretas | E-mail correto com senha errada | `401 Unauthorized` + `AUTH_INVALID_CREDENTIALS` | Segurança |
| **CT-SEC-01** | Proteção contra Brute Force (Rate Limit) | >10 requisições/min em `/auth/login` | `429 Too Many Requests` + `RATE_LIMIT_EXCEEDED` | Segurança |
| **CT-SEC-02** | RBAC - Acesso negado a rotas administrativas | Token JWT com `role: "USER"` em `/admin` | `403 Forbidden` + `AUTH_FORBIDDEN_ADMIN` | Autorização |
| **CT-REC-01** | Filtro de Alérgenos no Catálogo | Usuário alérgico a `lactose` busca receitas | Lista sem nenhuma receita com tag `lactose` | Negócio |
| **CT-REC-02** | Navegação Sequencial de Passos (Hands-Free) | `GET /recipes/:id/next-step?currentStep=1` | Retorna passo 2 ou `finished: true` no fim | Negócio |
| **CT-XSS-01** | Sanitização de Tags HTML em Receitas | Descrição com `<script>alert(1)</script>` | String limpa e sanitizada | Segurança |

---

## ⚡ 4. Otimizações de Infraestrutura e Performance na API

1. **Compressão HTTP Avançada (`@fastify/compress` com Brotli e Gzip)**:
   * Reduz o payload JSON de catálogos de receitas e perfis em até **70%**, acelerando carregamento em redes móveis (3G/4G/5G).
2. **Taxonomia de Erros e i18n (`AppError` + `ErrorCode`)**:
   * API envia códigos semânticos e numéricos (ex: `AUTH_INVALID_CREDENTIALS` / `40101`) para o cliente traduzir via i18n sem vazar stack traces.
3. **Ambiente Isolado com Docker e Firebase Emulator**:
   * Execução idêntica entre computadores do grupo através de `docker compose up -d` com Auth (9099), Firestore (8080) e UI Web (4000).
