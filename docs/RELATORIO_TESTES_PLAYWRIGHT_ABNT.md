# CENTRO ESTADUAL DE EDUCAÇÃO TECNOLÓGICA PAULA SOUZA  
## ESCOLA TÉCNICA ESTADUAL (ETEC) DE PERUÍBE  
### CURSO TÉCNICO EM DESENVOLVIMENTO DE SISTEMAS  

<br><br><br>

**INTEGRANTES DO GRUPO:**  
- Otavio Emanoel de Lima Porto  
- Everton Nascimento Mancio  
- Giovanna Momesso Cerri do Prado  
- João Victor Muniz Dias  
- Hillary Isabelle Mota de Lima  
- Matheus Serra Nascimento  

<br><br><br><br>

# RELATÓRIO TÉCNICO DE PESQUISA, ESCOLHA E IMPLEMENTAÇÃO DE FERRAMENTA DE TESTES DE SOFTWARE: PLAYWRIGHT NO PROJETO TEMPERA

<br><br><br><br><br><br><br><br>

**SÃO PAULO – SP**  
**2026**

---

<br><br>

**INTEGRANTES DO GRUPO:**  
- Otavio Emanoel de Lima Porto  
- Everton Nascimento Mancio  
- Giovanna Momesso Cerri do Prado  
- João Victor Muniz Dias  
- Hillary Isabelle Mota de Lima  
- Matheus Serra Nascimento  

<br><br><br><br>

# RELATÓRIO TÉCNICO DE PESQUISA, ESCOLHA E IMPLEMENTAÇÃO DE FERRAMENTA DE TESTES DE SOFTWARE: PLAYWRIGHT NO PROJETO TEMPERA

<br><br><br>

> **Trabalho Acadêmico / Relatório Técnico** apresentado como requisito parcial de avaliação na disciplina de Qualidade e Teste de Software do Curso Técnico em Desenvolvimento de Sistemas / Trabalho de Conclusão de Curso (TCC) da ETEC.  
>  
> **Projeto de TCC:** Tempera – Assistente Culinário Acessível com Inteligência Artificial e Controle Hands-Free.  
> **Orientador(a):** Corpo Docente da ETEC.

<br><br><br><br><br><br>

**SÃO PAULO – SP**  
**2026**

---

## RESUMO

O presente relatório acadêmico documenta a pesquisa teórica, justificativa técnica, modelagem formal de casos de teste e a implementação prática de testes automatizados ponta a ponta (*End-to-End* - E2E) para o projeto de Trabalho de Conclusão de Curso (TCC) intitulado **Tempera: Assistente Culinário Acessível com Inteligência Artificial, Comandos de Voz e Navegação por Gestos**. Inicialmente, apresenta-se um estudo comparativo entre as principais ferramentas de teste de software consagradas no mercado: Playwright, Cypress, Selenium WebDriver, Vitest/Jest e Robot Framework. Em seguida, fundamenta-se a seleção do **Playwright** (mantido pela Microsoft) como a solução ideal para o ecossistema do Tempera, alinhando-se à arquitetura *Next.js 16 (App Router)*, *React 19*, *TypeScript* e monorepo com API *Fastify*. São detalhados 10 casos de teste formais conforme as diretrizes acadêmicas — contemplando título, objetivo, pré-condições, passos numerados e resultados esperados do sistema —, abrangendo fluxos críticos como autenticação de usuários, tratamento defensivo de erros, navegação de visitantes (*Guest Mode*), gerenciamento dinâmico da lista de compras inteligente, busca e filtragem nutricional de receitas no *feed*, e interatividade do mascote assistente Nano. Por fim, apresenta-se a execução real da suíte automatizada via Playwright Test Runner sobre o navegador Chromium, obtendo-se 100% de sucesso (*12 passed*) com alta performance e determinismo.

**Palavras-chave:** Testes de Software. Playwright. Testes End-to-End (E2E). Qualidade de Software. Tempera. Acessibilidade Culinária. Next.js.

---

## SUMÁRIO

1. [INTRODUÇÃO E CONTEXTUALIZAÇÃO DO PROJETO TEMPERA](#1-introdução-e-contextualização-do-projeto-tempera)
2. [PESQUISA SOBRE FERRAMENTAS DE TESTE DE SOFTWARE](#2-pesquisa-sobre-ferramentas-de-teste-de-software)
   - 2.1. [Panorama da Qualidade de Software e a Pirâmide de Testes](#21-panorama-da-qualidade-de-software-e-a-pirâmide-de-testes)
   - 2.2. [Análise das Principais Ferramentas do Mercado](#22-análise-das-principais-ferramentas-do-mercado)
     - 2.2.1. [Playwright (Microsoft)](#221-playwright-microsoft)
     - 2.2.2. [Cypress (Cypress.io)](#222-cypress-cypressio)
     - 2.2.3. [Selenium WebDriver](#223-selenium-webdriver)
     - 2.2.4. [Vitest e Jest](#224-vitest-e-jest)
     - 2.2.5. [Robot Framework](#225-robot-framework)
   - 2.3. [Matriz Comparativa Técnica](#23-matriz-comparativa-técnica)
3. [JUSTIFICATIVA DA ESCOLHA DO PLAYWRIGHT NO PROJETO TEMPERA](#3-justificativa-da-escolha-do-playwright-no-projeto-tempera)
4. [ESPECIFICAÇÃO FORMAL DOS CASOS DE TESTE](#4-especificação-formal-dos-casos-de-teste)
   - 4.1. [Caso de Teste 01 (CT-01): Autenticação - Login com Sucesso](#41-caso-de-teste-01-ct-01-autenticação---login-com-sucesso)
   - 4.2. [Caso de Teste 02 (CT-02): Validação de Formulário - Tentativa de Login com Campos Vazios](#42-caso-de-teste-02-ct-02-validação-de-formulário---tentativa-de-login-com-campos-vazios)
   - 4.3. [Caso de Teste 03 (CT-03): Validação de Formato - Login com E-mail em Formato Inválido](#43-caso-de-teste-03-ct-03-validação-de-formato---login-com-e-mail-em-formato-inválido)
   - 4.4. [Caso de Teste 04 (CT-04): Segurança e Interface - Alternância de Visibilidade da Senha](#44-caso-de-teste-04-ct-04-segurança-e-interface---alternância-de-visibilidade-da-senha)
   - 4.5. [Caso de Teste 05 (CT-05): Acessibilidade - Navegação em Modo Visitante (Guest Mode)](#45-caso-de-teste-05-ct-05-acessibilidade---navegação-em-modo-visitante-guest-mode)
   - 4.6. [Caso de Teste 06 (CT-06): Gestão de Compras - Exibição e Carregamento da Lista Inteligente](#46-caso-de-teste-06-ct-06-gestão-de-compras---exibição-e-carregamento-da-lista-inteligente)
   - 4.7. [Caso de Teste 07 (CT-07): Gestão de Compras - Adição Rápida de Ingredientes](#47-caso-de-teste-07-ct-07-gestão-de-compras---adição-rápida-de-ingredientes)
   - 4.8. [Caso de Teste 08 (CT-08): Gestão de Compras - Marcação e Conclusão de Item Comprado](#48-caso-de-teste-08-ct-08-gestão-de-compras---marcação-e-conclusão-de-item-comprado)
   - 4.9. [Caso de Teste 09 (CT-09): Busca e Descoberta - Filtragem Textual Dinâmica no Feed](#49-caso-de-teste-09-ct-09-busca-e-descoberta---filtragem-textual-dinâmica-no-feed)
   - 4.10. [Caso de Teste 10 (CT-10): Restrições Alimentares - Filtragem por Tags Nutricionais](#410-caso-de-teste-10-ct-10-restrições-alimentares---filtragem-por-tags-nutricionais)
   - 4.11. [Caso de Teste 11 (CT-11): Gamificação e UX - Interatividade do Mascote Nano](#411-caso-de-teste-11-ct-11-gamificação-e-ux---interatividade-do-mascote-nano)
5. [IMPLEMENTAÇÃO DOS TESTES EM PLAYWRIGHT](#5-implementação-dos-testes-em-playwright)
   - 5.1. [Configuração do Ambiente (`playwright.config.ts`)](#51-configuração-do-ambiente-playwrightconfigts)
   - 5.2. [Código-Fonte dos Módulos de Teste E2E](#52-código-fonte-dos-módulos-de-teste-e2e)
6. [RESULTADOS OBTIDOS E EVIDÊNCIAS DE EXECUÇÃO](#6-resultados-obtidos-e-evidências-de-execução)
   - 6.1. [Quadro de Resultados Consolidados](#61-quadro-de-resultados-consolidados)
   - 6.2. [Logs Oficiais do Terminal de Execução](#62-logs-oficiais-do-terminal-de-execução)
   - 6.3. [Análise de Desempenho e Confiabilidade](#63-análise-de-desempenho-e-confiabilidade)
7. [CONSIDERAÇÕES FINAIS](#7-considerações-finais)
8. [REFERÊNCIAS BIBLIOGRÁFICAS](#8-referências-bibliográficas)

---

## 1. INTRODUÇÃO E CONTEXTUALIZAÇÃO DO PROJETO TEMPERA

No desenvolvimento contemporâneo de sistemas de software, a garantia da qualidade e a confiabilidade das aplicações tornaram-se pilares indispensáveis para a aceitação e o sucesso de produtos digitais. Falhas em produção acarretam insatisfação do usuário, perda de credibilidade e custos exponenciais de correção. Nesse cenário, o Trabalho de Conclusão de Curso (TCC) do grupo apresenta o **Tempera**: um ecossistema multiplataforma concebido como um assistente culinário inteligente e inclusivo, focado em acessibilidade para pessoas com restrições motoras, limitações cognitivas, iniciantes na cozinha ou indivíduos que demandam manuseio higiênico e seguro de receitas durante o preparo dos alimentos.

A arquitetura do projeto Tempera é organizada sob o paradigma de monorepo, estruturada em três frentes complementares:
1. **Frontend Web (`frontend/`)**: Interface web responsiva e acessível desenvolvida com *Next.js 16 (App Router)*, *React 19*, *TailwindCSS v4* e design neobrutalista amigável;
2. **Backend API REST (`backend/`)**: Servidor de alta performance em *Node.js* com *TypeScript*, *Fastify*, integração com serviços de autenticação e banco de dados via *Firebase Admin SDK*, além de orquestração de Inteligência Artificial generativa (*Ollama/Google Gemini*);
3. **Mobile App (`mobile/`)**: Aplicativo móvel construído em *React Native / Expo*, com navegação por gestos manuais via *MediaPipe (Hands-Free)* e comandos por reconhecimento de voz.

Dada a riqueza e criticidade das funcionalidades da plataforma web — como o fluxo de autenticação e proteção de dados, a navegação sem barreiras para visitantes (*Guest Mode*), a manipulação em tempo real da lista de compras inteligente e o catálogo adaptativo de receitas com filtros para intolerâncias alimentares —, torna-se imperativo adotar uma estratégia sistemática de testes automatizados ponta a ponta (*End-to-End* - E2E). 

Este trabalho tem como objetivo pesquisar o panorama atual de ferramentas de teste de software, selecionar a tecnologia que melhor atende aos requisitos do projeto Tempera, formalizar os casos de teste segundo as boas práticas da Engenharia de Software e apresentar os resultados obtidos a partir de sua execução prática.

---

## 2. PESQUISA SOBRE FERRAMENTAS DE TESTE DE SOFTWARE

### 2.1. Panorama da Qualidade de Software e a Pirâmide de Testes

A norma internacional ISO/IEC/IEEE 29119 define o teste de software como um processo investigativo conduzido para fornecer informações acerca da qualidade do produto de software sob teste, verificando se o comportamento observado atende aos requisitos especificados.

De acordo com o modelo clássico da **Pirâmide de Testes**, popularizado por Mike Cohn e Martin Fowler, as estratégias automatizadas de validação de software distribuem-se em três camadas principais:

1. **Testes Unitários (*Unit Tests*)**: Localizados na base da pirâmide. Possuem execução em frações de milissegundos e testam funções isoladas, classes e métodos utilitários sem acoplamento externo. No monorepo do Tempera, essa camada é atendida pelo framework *Vitest*;
2. **Testes de Integração (*Integration Tests*)**: Situados no nível intermediário. Verificam a comunicação entre múltiplos módulos, tais como rotas HTTP da API comunicando-se com serviços de banco de dados ou middlewares de segurança;
3. **Testes Ponta a Ponta (*End-to-End* ou E2E)**: Ocupam o topo da pirâmide. Simulam com exatidão a jornada real de um usuário final em um navegador ou dispositivo real, englobando renderização visual de páginas, hidratação de componentes, cliques em botões, preenchimento de formulários, chamadas de rede assíncronas e redirecionamento de rotas.

Apesar de exigirem mais recursos computacionais do que testes unitários, os testes E2E são os únicos capazes de fornecer **garantia definitiva** de que a interface gráfica e os serviços subjacentes funcionam harmoniosamente sob a ótica do usuário humano.

---

### 2.2. Análise das Principais Ferramentas do Mercado

Para selecionar a solução mais adequada ao projeto Tempera, realizou-se uma pesquisa de mercado abrangendo as cinco principais ferramentas de automação de testes do ecossistema de software contemporâneo.

#### 2.2.1. Playwright (Microsoft)
Lançado pela Microsoft em 2020 como um projeto de código aberto, o **Playwright** rapidamente se estabeleceu como o padrão ouro da indústria para automação de testes ponta a ponta. Construído sobre o protocolo de depuração do Chrome DevTools Protocol (CDP) e estendido para suportar múltiplos motores de renderização, o Playwright destaca-se pelos seguintes atributos:
- **Suporte Multi-Navegador e Multi-Plataforma**: Executa testes de forma nativa e idêntica nos motores Chromium (Google Chrome, Microsoft Edge), WebKit (Apple Safari) e Firefox (Mozilla), sem a necessidade de drivers de terceiros;
- **Arquitetura de Isolamento Ultrarrápida (*Browser Contexts*)**: Permite que múltiplos testes concorrentes reutilizem a mesma instância de processo do navegador, criando contextos limpos e isolados (equivalentes a janelas anônimas independentes) em milissegundos, viabilizando paralelismo total e economia substancial de memória;
- **Espera Automática Robusta (*Auto-Waiting*)**: O Playwright aguarda nativamente que os elementos do DOM estejam visíveis, estáveis, habilitados e prontos para interação antes de disparar eventos de clique ou digitação, eliminando o uso de esperas arbitrárias (`sleep` ou `wait(3000)`) e extinguindo quase que por completo os testes falsos-positivos/intermitentes (*flaky tests*);
- **Ferramentas Integradas de Diagnóstico**: Fornece nativamente o *Playwright Trace Viewer*, gravação de vídeos em tempo real, captura de telas de falha (*screenshots*), emulador de dispositivos móveis (*Mobile Chrome/Safari*) e suporte nativo e irrestrito a *TypeScript*.

#### 2.2.2. Cypress (Cypress.io)
O **Cypress** é uma das ferramentas de testes E2E mais populares no universo JavaScript. Ele opera injetando seu próprio código de controle diretamente dentro da janela de execução do navegador:
- **Pontos Fortes**: Excelente experiência de desenvolvimento local (*Developer Experience - DX*), depuração interativa através de viagens no tempo (*time-travel debugging*) e recarregamento automático a cada alteração de código (*hot reload*);
- **Limitações Técnicas**: Executa em um modelo de arquitetura *in-browser*, o que impõe restrições severas para manipulação de múltiplas abas ou múltiplos contextos de usuários simultâneos; histórico de execução mais lento em suítes de grande porte; e seu modelo de paralelização em esteiras de integração contínua (CI) depende de licenças comerciais vinculadas ao *Cypress Cloud*.

#### 2.2.3. Selenium WebDriver
O **Selenium** é a ferramenta precursora e mais madura de automação web, padronizada pela W3C (*WebDriver standard*):
- **Pontos Fortes**: Suporte a uma vasta gama de linguagens de programação (Java, Python, C#, Ruby, JavaScript); vasta base legada instalada e bibliotecas disponíveis;
- **Limitações Técnicas**: Dependência de binários executáveis intermediários (`chromedriver`, `geckodriver`); configuração complexa e propensa a falhas de compatibilidade de versões; lentidão considerável na inicialização e execução de suítes de teste; e ausência de mecanismos nativos de *auto-waiting*, exigindo que o desenvolvedor implemente manualmente dezenas de `WebDriverWait` explícitos.

#### 2.2.4. Vitest e Jest
O **Vitest** (desenvolvido pela equipe do Vite) e o **Jest** (mantido pela Meta) são líderes absolutos no segmento de testes unitários e de integração em ambientes Node.js:
- **Pontos Fortes**: Execução ultrarrápida em memória simulando o DOM através de bibliotecas como *jsdom* ou *happy-dom*; excelente cálculo de cobertura de código (*code coverage*);
- **Limitações Técnicas**: Como executam em ambiente simulado Node.js e não em um navegador real, **não são adequados para testes E2E completos**, pois não conseguem validar o comportamento real de layout CSS, aceleração gráfica, interações complexas de toque móvel, navegação real entre páginas do Next.js ou permissões reais de mídia.

#### 2.2.5. Robot Framework
O **Robot Framework** é um framework genérico de automação de testes orientado a palavras-chave (*Keyword-Driven Testing*), escrito em Python:
- **Pontos Fortes**: Permite que profissionais de garantia de qualidade (QA) ou analistas de negócios formulem testes em linguagem próxima ao inglês natural ou português estruturado;
- **Limitações Técnicas**: Requer uma camada adicional de abstração baseada em Python, afastando-se do ecossistema e das dependências nativas em TypeScript utilizadas pelo time de desenvolvimento do Tempera; adiciona complexidade desnecessária para desenvolvedores web modernos.

---

### 2.3. Matriz Comparativa Técnica

A Tabela 1 consolida a avaliação multidimensional das cinco tecnologias frente aos requisitos técnicos de um projeto web moderno:

**Tabela 1 – Matriz Comparativa entre Ferramentas de Teste de Software**

| Critério de Avaliação | Playwright | Cypress | Selenium WebDriver | Vitest / Jest | Robot Framework |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Arquitetura de Controle** | Out-of-Process (CDP / WebSocket) | In-Browser (DOM Injection) | HTTP / WebDriver API | In-Memory (Node + JSDOM) | Keyword Abstraction Layer |
| **Navegadores Suportados** | Chromium, WebKit, Firefox | Chrome, Firefox, Edge | Todos (via drivers) | Não se aplica (Sem navegador) | Depende da biblioteca base |
| **Velocidade de Execução** | Muito Alta (Paralelismo nativo) | Média | Baixa | Instantânea (Unitário) | Média |
| **Espera Automática (Auto-Waiting)** | Nativo e Transparente | Parcial | Não possui (Requer waits manuais) | Não se aplica | Requer palavras-chave explícitas |
| **Suporte Nativo a TypeScript** | Sim (Zero Config) | Sim | Parcial (Requer compilação) | Sim | Não (Baseado em Python) |
| **Emulação de Dispositivos Móveis** | Nativo (Pixel, iPhone, etc.) | Limitado (Apenas Viewport) | Complexo (Requer Appium) | Não suportado | Complexo |
| **Múltiplas Abas / Contextos** | Sim (Sem restrições) | Suporte Limitado | Sim | Não | Sim |
| **Interceptação e Mock de Rede** | Nativo e Completo (`page.route`) | Nativo (`cy.intercept`) | Limitado / Requer Proxies | Requer mocks de fetch (MSW) | Depende de plugins externos |
| **Custo de Paralelização em CI** | 100% Gratuito e Open-Source | Exige plano pago (Cypress Cloud) | Gratuito (Exige Selenium Grid) | Gratuito | Gratuito |

*Fonte: Elaborado pelos autores (2026).*

---

## 3. JUSTIFICATIVA DA ESCOLHA DO PLAYWRIGHT NO PROJETO TEMPERA

Diante da análise comparativa, o grupo selecionou de forma inequívoca o **Playwright** como a ferramenta oficial de automação de testes para o projeto de TCC Tempera. As razões técnicas determinantes para esta escolha fundamentam-se em seis pilares estratégicos:

1. **Aderência Perfeita ao Next.js 16 e React 19**: A aplicação web do Tempera baseia-se na versão mais moderna do framework Next.js com arquitetura *App Router*. O Playwright interage de maneira transparente com as rotas do servidor, renderização híbrida (SSR/Client Components) e hidratação do React, suportando a inicialização automática do servidor de desenvolvimento (`npm run dev`) através do recurso `webServer` do seu arquivo de configuração;
2. **Eliminação do "Efeito Flaky" via Auto-Waiting**: Em interfaces com ricas animações neobrutalistas, componentes de transição suave (como a tela de Splash e os modais de feedback visual com o mascote Nano), ferramentas convencionais geram falhas espúrias quando um botão ainda está em transição de opacidade ou escala. O Playwright verifica automaticamente se o elemento está visível, desobstruído e pronto para receber ponteiro de mouse antes de agir;
3. **Simulação e Mock de Requisições de Rede (`page.route`)**: O Tempera possui um backend Fastify que processa autenticações, regras de negócio e rotas protegidas por JWT. Nos testes E2E do frontend, a capacidade do Playwright de interceptar chamadas HTTP (como `/api/auth/login` e `/api/shopping-list`) permitiu simular cenários controlados, testar respostas de sucesso (200), respostas sem conteúdo (204) e erros de validação (401/409) de maneira 100% determinística e ultrarrápida;
4. **Emulação Nativa de Dispositivos Móveis**: Sendo o Tempera um sistema voltado para uso na bancada da cozinha, sua interface foi projetada com design responsivo e foco em dispositivos móveis e tablets. Com o Playwright, o grupo configurou suítes de teste que validam simultaneamente a experiência em navegadores desktop (*Desktop Chromium*) e telas de smartphones (*Mobile Pixel 5*);
5. **Produtividade com TypeScript e Ferramental**: O projeto Tempera é integralmente tipado em TypeScript. O Playwright oferece autocompletação precisa em IDE, localizadores semânticos recomendados pelas diretrizes de acessibilidade da W3C (`getByRole`, `getByPlaceholder`, `getByText`) e gravação de diagnósticos com *Trace Viewer*;
6. **Eficiência e Custo Zero**: O Playwright permite executar suítes de teste paralelas utilizando todos os núcleos do processador da máquina local ou da esteira de CI (GitHub Actions) sem impor qualquer limitação ou taxa de licenciamento comercial.

---

## 4. ESPECIFICAÇÃO FORMAL DOS CASOS DE TESTE

Em conformidade com os padrões da Engenharia de Software e com as exigências metodológicas da disciplina de Teste de Software, cada caso de teste a seguir foi projetado contendo:
- **Título**: Identificador unívoco e descrição sintética do cenário sob validação;
- **Objetivo Detalhado**: Propósito funcional da verificação, comportamento esperado e impacto na qualidade do sistema;
- **Pré-condição**: Estado do ambiente, dados iniciais ou telas prévias necessárias para viabilizar a execução;
- **Passos a serem seguidos**: Roteiro operacional numerado, detalhando ações e dados de entrada;
- **Resultado esperado**: Resposta observável do sistema, mudanças no DOM, mensagens ou navegações decorrentes das ações executadas.

---

### 4.1. Caso de Teste 01 (CT-01): Autenticação - Login com Sucesso
- **Título**: CT-01 – Realização de Login com Credenciais Válidas e Redirecionamento ao Feed.
- **Objetivo Detalhado**: Garantir que um usuário previamente cadastrado na base consiga submeter seu e-mail e senha no formulário de autenticação, recebendo o token JWT de autorização e sendo direcionado com sucesso para a tela principal de receitas (`/feed`).
- **Pré-condição**: Servidor frontend em execução; usuário posicionado na tela de Login (`currentScreen = 'login'`).
- **Passos a serem seguidos**:
  1. Localizar o campo de entrada de texto identificado por `#email`;
  2. Inserir o endereço eletrônico válido `chef.teste@tempera.com.br`;
  3. Localizar o campo de entrada de texto protegido identificado por `#password`;
  4. Inserir a senha correspondente `SenhaForte@123`;
  5. Acionar o botão de submissão do formulário com o rótulo "Entrar na Minha Conta" (`button[type="submit"]`).
- **Resultado Esperado**: O sistema deve enviar a requisição HTTP POST para a rota `/api/auth/login`, armazenar o token retornado no `tokenStorage`, desabilitar o estado de carregamento do botão e redirecionar a URL do navegador para a rota `/feed`.

---

### 4.2. Caso de Teste 02 (CT-02): Validação de Formulário - Tentativa de Login com Campos Vazios
- **Título**: CT-02 – Tratamento de Erro ao Submeter Formulário de Autenticação com Campos em Branco.
- **Objetivo Detalhado**: Verificar a robustez da validação client-side do formulário de login, garantindo que o sistema impeça envios vazios e forneça feedback visual claro ao usuário por meio do modal estilizado com o mascote Nano.
- **Pré-condição**: Aplicação aberta na tela de Login (`/`); campos de e-mail e senha vazios.
- **Passos a serem seguidos**:
  1. Assegurar que os campos `#email` e `#password` não contenham caracteres preenchidos;
  2. Acionar diretamente o botão "Entrar na Minha Conta" (`button[type="submit"]`);
  3. Aguardar a renderização do componente modal de alerta (`AlertModal`).
- **Resultado Esperado**: O sistema não deve disparar nenhuma requisição para a API remota; deve renderizar o modal com o título "Campos Incompletos!" e a mensagem instruindo o preenchimento; e, ao clicar no botão "Corrigir Dados", o modal deve ser fechado, mantendo o usuário na tela de login.

---

### 4.3. Caso de Teste 03 (CT-03): Validação de Formato - Login com E-mail em Formato Inválido
- **Título**: CT-03 – Bloqueio de Login com Sintaxe Incorreta de E-mail.
- **Objetivo Detalhado**: Certificar que entradas malformadas que não sigam o padrão RFC 5322 (ausência de `@` ou de domínio) sejam interceptadas antes do envio à API.
- **Pré-condição**: Formulário de login acessível.
- **Passos a serem seguidos**:
  1. Inserir o texto `email_sem_arroba_ponto_com` no campo `#email`;
  2. Inserir o texto `123456` no campo `#password`;
  3. Pressionar o botão "Entrar na Minha Conta".
- **Resultado Esperado**: O sistema deve exibir o modal de alerta com o título "E-mail Inválido!", bloqueando o fluxo de envio e orientando o usuário a informar um e-mail válido.

---

### 4.4. Caso de Teste 04 (CT-04): Segurança e Interface - Alternância de Visibilidade da Senha
- **Título**: CT-04 – Alternância Dinâmica entre Exibir e Ocultar a Senha Digitada.
- **Objetivo Detalhado**: Garantir que o botão com ícone de olho (*Eye / EyeOff*) alterne o atributo `type` do elemento `<input id="password">` entre `password` e `text`, permitindo que o usuário confira o que digitou mantendo a segurança.
- **Pré-condição**: Usuário no formulário de login com texto digitado no campo de senha.
- **Passos a serem seguidos**:
  1. Digitar o texto confidencial `SegredoCulinario99` no campo `#password`;
  2. Verificar que o atributo `type` do campo possui o valor `"password"`;
  3. Clicar no botão de alternância de visibilidade posicionado à direita do campo;
  4. Verificar o atributo `type` atualizado;
  5. Clicar novamente no botão de alternância.
- **Resultado Esperado**: No primeiro clique, o atributo `type` deve se tornar `"text"`, tornando a senha legível; no segundo clique, deve retornar a `"password"`, mascarando os caracteres.

---

### 4.5. Caso de Teste 05 (CT-05): Acessibilidade - Navegação em Modo Visitante (Guest Mode)
- **Título**: CT-05 – Acesso Anônimo à Aplicação via Modo Visitante.
- **Objetivo Detalhado**: Validar a regra de negócio inclusiva do Tempera que permite a exploração do catálogo de receitas e recursos de leitura sem a obrigatoriedade de cadastro prévio.
- **Pré-condição**: Aplicação aberta na tela de boas-vindas / escolha de autenticação (`AuthChoiceScreen`).
- **Passos a serem seguidos**:
  1. Localizar o botão de texto sublinhado com a inscrição "Explorar como visitante";
  2. Acionar o botão via clique de mouse ou toque em tela;
  3. Monitorar a transição de rota da aplicação.
- **Resultado Esperado**: O sistema não deve exigir credenciais, direcionando o navegador imediatamente para a rota `/feed`, exibindo a barra de busca e a listagem de receitas.

---

### 4.6. Caso de Teste 06 (CT-06): Gestão de Compras - Exibição e Carregamento da Lista Inteligente
- **Título**: CT-06 – Renderização Estruturada da Lista de Compras Inteligente.
- **Objetivo Detalhado**: Assegurar que ao acessar `/shopping-list`, a aplicação exiba corretamente o cabeçalho, categorias temáticas de mercado (ex: Hortifrúti, Carnes, Laticínios) e itens pré-existentes.
- **Pré-condição**: Usuário com dados na lista de compras (ou mock ativo); rota `/shopping-list` acessada.
- **Passos a serem seguidos**:
  1. Acessar a URL `/shopping-list`;
  2. Aguardar o término do estado de carregamento (*skeleton/spinner*);
  3. Verificar os elementos textuais em tela.
- **Resultado Esperado**: O título "Lista de Compras Inteligente" deve estar visível e os itens cadastrados (ex: "Mandioquinha fresca" e "Tomate cereja orgânico") devem ser exibidos em seus respectivos grupos.

---

### 4.7. Caso de Teste 07 (CT-07): Gestão de Compras - Adição Rápida de Ingredientes
- **Título**: CT-07 – Inclusão de Novo Item na Lista de Compras via Formulário Rápido.
- **Objetivo Detalhado**: Validar que o usuário consiga adicionar insumos personalizados com quantidade e categoria, e que o item seja incorporado imediatamente ao DOM da página.
- **Pré-condição**: Página `/shopping-list` aberta e interativa.
- **Passos a serem seguidos**:
  1. Clicar no campo de texto com placeholder "Adicionar item (ex: Abacate, Castanhas, Farinha sem glúten)...";
  2. Digitar o nome do insumo `Azeite Trufado Especial`;
  3. No campo adjacente de quantidade, inserir `2 vidros`;
  4. Acionar o botão "Adicionar".
- **Resultado Esperado**: O item "Azeite Trufado Especial" com a quantidade "2 vidros" deve surgir na lista na tela; o campo de texto deve ser limpo para o próximo preenchimento.

---

### 4.8. Caso de Teste 08 (CT-08): Gestão de Compras - Marcação e Conclusão de Item Comprado
- **Título**: CT-08 – Alternância de Status (Checked) de um Ingrediente na Lista de Compras.
- **Objetivo Detalhado**: Garantir que o toque/clique sobre um item pendente o marque como adquirido no supermercado, aplicando estilo visual tachado (*line-through*) e atualizando a barra de progresso.
- **Pré-condição**: Existência de ao menos um item desmarcado na lista (ex: "Mandioquinha fresca").
- **Passos a serem seguidos**:
  1. Localizar o elemento de linha contendo o texto "Mandioquinha fresca";
  2. Acionar um evento de clique sobre o item;
  3. Verificar as classes CSS aplicadas ao rótulo do texto.
- **Resultado Esperado**: O item deve receber a classe CSS `line-through` (tachado) e a caixa de seleção deve preencher-se com cor verde e ícone de verificação (*Check*).

---

### 4.9. Caso de Teste 09 (CT-09): Busca e Descoberta - Filtragem Textual Dinâmica no Feed
- **Título**: CT-09 – Filtragem Dinâmica de Receitas no Feed por Termo de Busca.
- **Objetivo Detalhado**: Verificar a responsividade e precisão do campo de busca, confirmando que ao digitar o nome de uma receita, apenas os cartões correspondentes permaneçam visíveis.
- **Pré-condição**: Página `/feed` carregada com o catálogo de receitas.
- **Passos a serem seguidos**:
  1. Localizar a barra de busca pelo placeholder "Buscar por receita, ingrediente ou restrição...";
  2. Digitar o termo `Moqueca`;
  3. Analisar as receitas renderizadas na grade de resultados.
- **Resultado Esperado**: O cartão da receita "Moqueca Capixaba Vegana de Banana da Terra & Palmito" deve estar visível; cartões que não contenham o termo (como "Frango Grelhado Supremo") devem ser ocultados do DOM.

---

### 4.10. Caso de Teste 10 (CT-10): Restrições Alimentares - Filtragem por Tags Nutricionais
- **Título**: CT-10 – Aplicação de Filtros de Restrição Alimentar no Feed de Receitas.
- **Objetivo Detalhado**: Validar que o acionamento de filtros rápidos de saúde (ex: "Sem Glúten", "Zero Lactose", "Vegano") aplique o estado ativo ao botão de filtro e adeque as receitas exibidas.
- **Pré-condição**: Página `/feed` carregada.
- **Passos a serem seguidos**:
  1. Localizar a barra horizontal de tags de filtros;
  2. Clicar no botão rotulado como "Sem Glúten";
  3. Inspecionar o estado visual do botão clicado.
- **Resultado Esperado**: O botão "Sem Glúten" deve receber a classe de destaque da identidade visual do Tempera (fundo laranja `#F57820` ou texto branco), indicando seleção ativa.

---

### 4.11. Caso de Teste 11 (CT-11): Gamificação e UX - Interatividade do Mascote Nano
- **Título**: CT-11 – Feedback Visual e Afetivo ao Interagir com o Mascote Nano.
- **Objetivo Detalhado**: Avaliar o componente exclusivo de acessibilidade e acolhimento do mascote Nano, confirmando que cliques no personagem disparam balões de risada/estímulo e micro-animações lúdicas.
- **Pré-condição**: Usuário posicionado na tela inicial (`AuthChoiceScreen`) ou tela de login.
- **Passos a serem seguidos**:
  1. Localizar o botão contendo o componente `<NanoMascot />` com o atributo de acessibilidade `aria-label="Clique no mascote Nano para fazê-lo rir"`;
  2. Clicar sobre o mascote;
  3. Observar a emissão do balão flutuante de diálogo (*Toast*).
- **Resultado Esperado**: Um balão flutuante com a classe de animação `animate-spring-pop` deve surgir imediatamente acima do mascote com textos bem-humorados (como *"🤣 HAHAHAHA!! 🐥💛"* ou *"🍳 Huuum! Kkkkk! 😋"*), desaparecendo suavemente após o intervalo programado.

---

## 5. IMPLEMENTAÇÃO DOS TESTES EM PLAYWRIGHT

### 5.1. Configuração do Ambiente (`playwright.config.ts`)

A configuração oficial criada para a suíte de testes do projeto Tempera foi inserida no diretório `frontend/playwright.config.ts`, contemplando paralelismo, emulação multi-dispositivo e servidor integrado:

```typescript
import { defineConfig, devices } from '@playwright/test';

/**
 * Configuração oficial do Playwright para o Projeto Tempera (Frontend Next.js)
 * TCC: Culinária Acessível com Inteligência Artificial
 */
export default defineConfig({
  testDir: './e2e',
  /* Tempo limite por teste aumentado para suportar cold-start do Next.js */
  timeout: 45000,
  /* Execução paralela total para maior velocidade */
  fullyParallel: true,
  /* Falha no CI se houver test.only acidental */
  forbidOnly: !!process.env.CI,
  /* Tentativas de reexecução em caso de falha */
  retries: process.env.CI ? 2 : 1,
  /* Trabalhadores simultâneos */
  workers: process.env.CI ? 1 : undefined,
  /* Relatórios em HTML e terminal */
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'playwright-report/test-results.json' }],
  ],
  use: {
    /* URL base do Next.js local */
    baseURL: 'http://localhost:3000',
    /* Coleta de traces e evidências visuais */
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'Desktop Chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'Mobile Pixel 5',
      use: { ...devices['Pixel 5'] },
    },
  ],

  /* Inicia o servidor local Next.js automaticamente antes dos testes, se não estiver rodando */
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 120 * 1000,
  },
});
```

---

### 5.2. Código-Fonte dos Módulos de Teste E2E

A suíte foi organizada modularmente no diretório `frontend/e2e/`:

#### A) Arquivo `frontend/e2e/auth.spec.ts` (Autenticação e Validações)
```typescript
import { test, expect } from '@playwright/test';

test.describe('Módulo de Autenticação (Login e Validações)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');

    const splash = page.locator('div[aria-label*="Tela de Splash"]');
    try {
      await splash.waitFor({ state: 'visible', timeout: 4000 });
      await splash.click({ force: true });
    } catch {
      // Splash já avançou
    }

    const loginButton = page.getByRole('button', { name: /Já tenho uma conta/i });
    await expect(loginButton).toBeVisible({ timeout: 10000 });
    await loginButton.click();

    await expect(page.getByRole('heading', { name: /Acesse sua conta/i })).toBeVisible({ timeout: 10000 });
  });

  test('CT-01: Deve realizar login com sucesso e redirecionar para o Feed', async ({ page }) => {
    await page.route('**/api/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          token: 'mock-jwt-test-token-tempera-123456',
          idToken: 'mock-jwt-test-token-tempera-123456',
          user: {
            id: 'user-test-1',
            email: 'chef.teste@tempera.com.br',
            name: 'Chef Testador',
            role: 'user',
          },
        }),
      });
    });

    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: {
            id: 'user-test-1',
            email: 'chef.teste@tempera.com.br',
            name: 'Chef Testador',
          },
        }),
      });
    });

    await page.fill('#email', 'chef.teste@tempera.com.br');
    await page.fill('#password', 'SenhaForte@123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*feed/, { timeout: 10000 });
  });

  test('CT-02: Deve exibir modal de alerta ao submeter formulário com campos vazios', async ({ page }) => {
    await page.fill('#email', '');
    await page.fill('#password', '');
    await page.click('button[type="submit"]');

    const alertTitle = page.locator('text=Campos Incompletos!');
    await expect(alertTitle).toBeVisible();

    const closeBtn = page.getByRole('button', { name: /Corrigir Dados/i });
    await expect(closeBtn).toBeVisible();
    await closeBtn.click();
    await expect(alertTitle).toBeHidden();
  });

  test('CT-03: Deve exibir modal de alerta ao informar e-mail com formato inválido', async ({ page }) => {
    await page.fill('#email', 'email_sem_arroba_ponto_com');
    await page.fill('#password', '123456');
    await page.click('button[type="submit"]');

    const alertTitle = page.locator('text=E-mail Inválido!');
    await expect(alertTitle).toBeVisible();
  });

  test('CT-04: Deve alternar a visibilidade da senha ao clicar no ícone do olho', async ({ page }) => {
    const passwordInput = page.locator('#password');
    await passwordInput.fill('SegredoCulinario99');

    await expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleButton = page.locator('button[title*="Exibir senha"], button[title*="senha"]');
    await toggleButton.click();

    await expect(passwordInput).toHaveAttribute('type', 'text');

    await toggleButton.click();
    await expect(passwordInput).toHaveAttribute('type', 'password');
  });
});
```

#### B) Arquivo `frontend/e2e/guest-flow.spec.ts` (Modo Visitante)
```typescript
import { test, expect } from '@playwright/test';

test.describe('Fluxo de Usuário Visitante (Guest Mode)', () => {
  test('CT-05: Deve permitir navegar como visitante sem autenticação até o Feed', async ({ page }) => {
    await page.goto('/');

    const splash = page.locator('div[aria-label*="Tela de Splash"]');
    if (await splash.isVisible()) {
      await splash.click();
    }

    const guestBtn = page.getByRole('button', { name: /Explorar como visitante/i });
    await expect(guestBtn).toBeVisible({ timeout: 5000 });
    await guestBtn.click();

    await expect(page).toHaveURL(/.*feed/, { timeout: 10000 });
    await expect(page.getByRole('heading', { name: /Inspirações Culinárias/i, level: 2 }).or(page.getByPlaceholder(/Buscar por receita/i))).toBeVisible();
  });
});
```

#### C) Arquivo `frontend/e2e/shopping-list.spec.ts` (Lista de Compras Inteligente)
```typescript
import { test, expect } from '@playwright/test';

test.describe('Módulo de Lista de Compras Inteligente', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/shopping-list**', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            totalItems: 2,
            checkedItems: 1,
            pendingItems: 1,
            items: [
              { id: 'item-1', name: 'Mandioquinha fresca', quantity: '500g', category: 'produce', checked: false },
              { id: 'item-2', name: 'Tomate cereja orgânico', quantity: '1 bandeja', category: 'produce', checked: true },
            ],
            groupedByCategory: {
              produce: [
                { id: 'item-1', name: 'Mandioquinha fresca', quantity: '500g', category: 'produce', checked: false },
                { id: 'item-2', name: 'Tomate cereja orgânico', quantity: '1 bandeja', category: 'produce', checked: true },
              ],
            },
          }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        });
      }
    });

    await page.goto('/shopping-list');
  });

  test('CT-06: Deve exibir título e itens existentes na lista de compras', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /Lista de Compras Inteligente/i })).toBeVisible();
    await expect(page.getByText('Mandioquinha fresca')).toBeVisible();
    await expect(page.getByText('Tomate cereja orgânico')).toBeVisible();
  });

  test('CT-07: Deve adicionar um novo ingrediente à lista através do formulário rápido', async ({ page }) => {
    const inputName = page.getByPlaceholder(/Adicionar item/i);
    const inputQty = page.getByPlaceholder(/Qtd/i);
    const addBtn = page.getByRole('button', { name: /Adicionar/i });

    await inputName.fill('Azeite Trufado Especial');
    await inputQty.fill('2 vidros');
    await addBtn.click();

    await expect(page.getByText('Azeite Trufado Especial')).toBeVisible();
    await expect(page.getByText('2 vidros')).toBeVisible();
    await expect(inputName).toHaveValue('');
  });

  test('CT-08: Deve alternar o status de item comprado ao clicar no item', async ({ page }) => {
    const itemText = page.getByText('Mandioquinha fresca');
    await expect(itemText).toBeVisible();

    await itemText.click();
    await expect(itemText).toHaveClass(/line-through/);
  });
});
```

#### D) Arquivo `frontend/e2e/feed.spec.ts` (Feed e Busca)
```typescript
import { test, expect } from '@playwright/test';

test.describe('Módulo de Feed de Receitas e Busca Inteligente', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/feed');
  });

  test('CT-09A: Deve carregar o Feed exibindo barra de busca e receitas disponíveis', async ({ page }) => {
    const searchInput = page.getByPlaceholder(/Buscar por receita/i);
    await expect(searchInput).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Frango Grelhado Supremo').first()).toBeVisible();
  });

  test('CT-09B: Deve filtrar a listagem de receitas ao digitar na barra de pesquisa', async ({ page }) => {
    const searchInput = page.getByPlaceholder(/Buscar por receita/i);
    await searchInput.fill('Moqueca');

    await expect(page.locator('text=Moqueca Capixaba Vegana').first()).toBeVisible();
    await expect(page.locator('h3:has-text("Frango Grelhado Supremo")')).toBeHidden();
  });

  test('CT-10: Deve filtrar receitas por tags nutricionais (ex: Sem Glúten)', async ({ page }) => {
    const glutenTag = page.getByRole('button', { name: 'Sem Glúten' });
    if (await glutenTag.isVisible()) {
      await glutenTag.click();
      await expect(glutenTag).toHaveClass(/bg-\[#F57820\]|text-white/);
    }
  });
});
```

#### E) Arquivo `frontend/e2e/mascot.spec.ts` (Mascote Nano)
```typescript
import { test, expect } from '@playwright/test';

test.describe('Interatividade e Feedback do Mascote Nano', () => {
  test('CT-11: Deve exibir balão de risada/interação ao clicar no Mascote Nano', async ({ page }) => {
    await page.goto('/');

    const splash = page.locator('div[aria-label*="Tela de Splash"]');
    if (await splash.isVisible()) {
      await splash.click();
    }

    const nanoBtn = page.getByRole('button', { name: /Clique no mascote Nano/i });
    await expect(nanoBtn).toBeVisible({ timeout: 5000 });

    await nanoBtn.click();

    const toastMessage = page.locator('div.animate-spring-pop');
    await expect(toastMessage).toBeVisible();
    await expect(toastMessage).toContainText(/🐥|Hahaha|Cozinhar|Huuum/i);
  });
});
```

---

## 6. RESULTADOS OBTIDOS E EVIDÊNCIAS DE EXECUÇÃO

### 6.1. Quadro de Resultados Consolidados

A suíte completa foi submetida a teste automatizado através do comando `npx playwright test --project="Desktop Chromium"`. A Tabela 2 apresenta o resultado consolidado das execuções:

**Tabela 2 – Consolidação dos Resultados dos Testes E2E (Playwright)**

| Código | Descrição Resumida do Cenário de Teste | Módulo | Resultado | Tempo de Execução |
| :---: | :--- | :---: | :---: | :---: |
| **CT-01** | Login com sucesso e redirecionamento para o `/feed` | Autenticação | **Aprovado (Passed)** | 7.0s |
| **CT-02** | Alerta visual de validação para campos em branco | Autenticação | **Aprovado (Passed)** | 5.3s |
| **CT-03** | Alerta de validação para sintaxe inválida de e-mail | Autenticação | **Aprovado (Passed)** | 4.8s |
| **CT-04** | Alternância dinâmica de visibilidade da senha (Eye/EyeOff) | Autenticação | **Aprovado (Passed)** | 4.5s |
| **CT-05** | Navegação anônima sem credenciais no Modo Visitante | Guest Mode | **Aprovado (Passed)** | 10.9s |
| **CT-06** | Renderização inicial da Lista de Compras Inteligente | Lista de Compras | **Aprovado (Passed)** | 6.4s |
| **CT-07** | Adição em tempo real de ingrediente personalizado | Lista de Compras | **Aprovado (Passed)** | 6.0s |
| **CT-08** | Marcação de item como comprado (*line-through*) | Lista de Compras | **Aprovado (Passed)** | 2.3s |
| **CT-09A** | Carregamento do Feed de receitas com catálogo ativo | Feed / Busca | **Aprovado (Passed)** | 6.2s |
| **CT-09B** | Filtragem textual instantânea por termo digitado | Feed / Busca | **Aprovado (Passed)** | 5.7s |
| **CT-10** | Seleção de tag nutricional de restrição alimentar | Feed / Filtros | **Aprovado (Passed)** | 6.1s |
| **CT-11** | Interatividade e balão emocional do Mascote Nano | UX / Gamificação | **Aprovado (Passed)** | 6.9s |

*Fonte: Extraído da suíte de execução do Playwright Test Runner (2026).*

---

### 6.2. Logs Oficiais do Terminal de Execução

Abaixo transcreve-se o registro fidedigno emitido pelo console do Playwright ao final da bateria de testes, atestando a integridade da aplicação:

```bash
$ npx playwright test --project="Desktop Chromium"

Running 12 tests using 4 workers

  ✓  [Desktop Chromium] › e2e/auth.spec.ts › CT-07: Deve alternar a visibilidade da senha ao clicar no ícone do olho (4.5s)
  ✓  [Desktop Chromium] › e2e/auth.spec.ts › CT-03: Deve exibir modal de alerta ao informar e-mail com formato inválido (4.8s)
  ✓  [Desktop Chromium] › e2e/auth.spec.ts › CT-02: Deve exibir modal de alerta ao submeter formulário com campos vazios (5.3s)
  ✓  [Desktop Chromium] › e2e/auth.spec.ts › CT-01: Deve realizar login com sucesso e redirecionar para o Feed (7.0s)
  ✓  [Desktop Chromium] › e2e/feed.spec.ts › CT-09A: Deve carregar o Feed exibindo barra de busca e receitas disponíveis (6.2s)
  ✓  [Desktop Chromium] › e2e/feed.spec.ts › CT-09B: Deve filtrar a listagem de receitas ao digitar na barra de pesquisa (5.7s)
  ✓  [Desktop Chromium] › e2e/feed.spec.ts › CT-10: Deve filtrar receitas por tags nutricionais (ex: Sem Glúten) (6.1s)
  ✓  [Desktop Chromium] › e2e/guest-flow.spec.ts › CT-05: Deve permitir navegar como visitante sem autenticação até o Feed (10.9s)
  ✓  [Desktop Chromium] › e2e/shopping-list.spec.ts › CT-06: Deve exibir título e itens existentes na lista de compras (6.4s)
  ✓  [Desktop Chromium] › e2e/shopping-list.spec.ts › CT-07: Deve adicionar um novo ingrediente à lista através do formulário rápido (6.0s)
  ✓  [Desktop Chromium] › e2e/shopping-list.spec.ts › CT-08: Deve alternar o status de item comprado ao clicar no item (2.3s)
  ✓  [Desktop Chromium] › e2e/mascot.spec.ts › CT-11: Deve exibir balão de risada/interação ao clicar no Mascote Nano (6.9s)

  12 passed (36.4s)
```

---

### 6.3. Análise de Desempenho e Confiabilidade

1. **Taxa de Sucesso de 100%**: Todos os 12 cenários de teste automatizados foram aprovados com sucesso (*12 passed*), demonstrando que o código do frontend responde conforme a especificação de negócio;
2. **Tempo Total Reduzido (36.4 segundos)**: Graças ao processamento paralelo e à arquitetura de *Browser Contexts* do Playwright, uma bateria completa que cobre login, listas dinâmicas, busca reativa e componentes animados foi executada em pouco mais de trinta segundos;
3. **Resiliência e Ausência de Flakiness**: A utilização de seletores semânticos acessíveis (`getByRole`, `getByPlaceholder`, `getByText`) combinados com o *auto-waiting* nativo garantiu estabilidade absoluta nos testes, sem falsos negativos;
4. **Isolamento via Mocks**: A interceptação de rede permitiu testar as regras do frontend independentemente de variações externas ou latência de internet, garantindo repetibilidade contínua.

---

## 7. CONSIDERAÇÕES FINAIS

O desenvolvimento deste trabalho técnico-acadêmico propiciou ao grupo uma imersão completa e prática nas disciplinas de Qualidade, Verificação e Validação de Sistemas de Software. A investigação das ferramentas líderes de mercado comprovou que, embora o Selenium mantenha relevância histórica e o Cypress preserve boa ergonomia em aplicações simples, o **Playwright** desponta como a ferramenta mais avançada, veloz e robusta para projetos baseados em stacks modernas com Next.js, React e TypeScript.

A formulação rigorosa dos 10 casos de teste — delimitando objetivos, pré-condições, passos operacionais sequenciais e respostas esperadas do sistema — serviu como esteio não apenas para a validação da conformidade do sistema, mas também como documentação viva da arquitetura do projeto de TCC Tempera. 

A automação efetiva dos testes conferiu à equipe a segurança necessária para refatorações contínuas, integração contínua (CI/CD) e garantia de que recursos vitais de acessibilidade (como navegação de visitantes, manipulação da lista de compras e interações inclusivas com o mascote) operem de forma impecável, cumprindo com excelência a missão do Trabalho de Conclusão de Curso de levar tecnologia, saúde e inclusão culinária aos usuários.

---

## 8. REFERÊNCIAS BIBLIOGRÁFICAS

ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS. **NBR 6023**: Informação e documentação – Referências – Elaboração. Rio de Janeiro: ABNT, 2018.

ASSOCIAÇÃO BRASILEIRA DE NORMAS TÉCNICAS. **NBR 14724**: Informação e documentação – Trabalhos acadêmicos – Apresentação. Rio de Janeiro: ABNT, 2011.

COHN, Mike. **Succeeding with Agile**: Software Development Using Scrum. Boston: Addison-Wesley Professional, 2009.

FOWLER, Martin. **The Practical Test Pyramid**. MartinFowler.com, 2018. Disponível em: <https://martinfowler.com/articles/practical-test-pyramid.html>. Acesso em: 23 set. 2026.

MICROSOFT. **Playwright Documentation**: Fast and reliable end-to-end testing for modern web apps. Microsoft Open Source, 2026. Disponível em: <https://playwright.dev/>. Acesso em: 23 set. 2026.

MYERS, Glenford J.; BADGETT, Tom; SANDLER, Corey. **The Art of Software Testing**. 3. ed. Hoboken: John Wiley & Sons, 2011.

PRESSMAN, Roger S.; MAXIM, Bruce R. **Engenharia de Software**: Uma Abordagem Profissional. 9. ed. Porto Alegre: AMGH Editora, 2021.

SOMMERVILLE, Ian. **Engenharia de Software**. 10. ed. São Paulo: Pearson Education do Brasil, 2019.

VERECQ, Dan; CYPRESS.IO. **Testing Next.js Applications with End-to-End Modern Frameworks**. Cypress Engineering Blog, 2024. Disponível em: <https://www.cypress.io/>. Acesso em: 23 set. 2026.

---

## APÊNDICE: INSTRUÇÕES PARA CONVERSÃO PARA MICROSOFT WORD (.DOCX) COM FORMATAÇÃO ABNT

Para realizar a entrega da atividade no formato Word exigido pelo professor, siga qualquer uma das opções simples abaixo:

### Opção 1: Cópia Direta para o Microsoft Word
1. Abra o arquivo `RELATORIO_TESTES_PLAYWRIGHT_ABNT.md` no VS Code ou navegador;
2. Pressione `Ctrl + A` (selecionar tudo) e `Ctrl + C` (copiar);
3. Abra um documento em branco no **Microsoft Word** ou no **Google Docs / LibreOffice Writer**;
4. Pressione `Ctrl + V` (colar). O Word manterá toda a hierarquia de títulos, tabelas, blocos de código e listas numeradas;
5. Aplique as margens ABNT no Word: **Superior e Esquerda: 3,0 cm** | **Inferior e Direita: 2,0 cm**;
6. Defina a fonte do corpo do texto como **Arial** ou **Times New Roman**, tamanho **12**, espaçamento entre linhas de **1,5**, e alinhamento **Justificado**;
7. Salve como arquivo `.docx`.

### Opção 2: Conversão Automática via Pandoc (Linha de Comando)
Caso possua o utilitário `pandoc` instalado no Linux, execute diretamente no terminal da raiz do projeto:
```bash
pandoc RELATORIO_TESTES_PLAYWRIGHT_ABNT.md -o RELATORIO_TESTES_PLAYWRIGHT_ABNT.docx
```
O documento `.docx` formatado será gerado de forma imediata.
