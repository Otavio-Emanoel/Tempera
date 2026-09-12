# 📋 Resumo Geral da Sessão & Contexto do Projeto Tempera

> **Documento gerado para transferência de contexto entre computadores.**  
> Utilize este arquivo ao iniciar uma nova sessão em outro PC para carregar rapidamente todo o estado das decisões, arquitetura e implementações recentes.

---

## 1. Visão Geral da Arquitetura do Projeto

O **Tempera** é um assistente culinário acessível com suporte a inteligência artificial, controle por voz e gestos das mãos, desenvolvido para TCC. O repositório é um monorepo dividido em três ecossistemas:

1. **`backend/`**: API REST em Node.js com TypeScript, **Fastify**, Firebase Admin SDK (Auth, Firestore, Storage) e integração com IA (Ollama local / Google Gemini) e emulador local do Firebase.
2. **`mobile/`**: Aplicativo móvel construído em **React Native / Expo** com navegação fluida, tema neobrutalista customizado, mascote Nano Chef e suporte a controle por gestos via câmera/WebView.
3. **`frontend/`**: Aplicação web em **Next.js 16 (App Router)**, React 19 e TailwindCSS v4, espelhando a experiência acessível da plataforma para navegadores desktop e mobile.

---

## 2. Decisões e Implementações Realizadas nesta Sessão

### 2.1. Interface e Experiência Mobile (UI/UX)
* **Dock Flutuante da Navbar**: Padronizada a barra de navegação inferior como dock oval flutuante tanto no Android quanto no iOS (removida a barra esticada na base do iOS).
* **Física e Transições Fluidas**: Adicionada física suave na bolha de transição da navbar entre as abas, tornando a troca de telas mais natural.
* **Identidade Visual e Feed**:
  * Substituído o placeholder visual no feed pela **logo oficial do Tempera**.
  * Simplificados os textos do feed: removidos termos de IA excessivos como *"Recomendação Inteligente do Dia"* para uma linguagem mais humana e acessível.
  * Traduzidos os níveis de dificuldade culinária para português (`BEGINNER` ➔ **Iniciante/Fácil**, `INTERMEDIATE` ➔ **Médio**, `ADVANCED` ➔ **Avançado/Difícil**).

### 2.2. Modo Convidado (Guest Mode) & Regras de Acesso
* **Restrições de Recursos**: Usuários no modo visitante (`isGuest = true`) não têm acesso a dados persistidos: Perfil, Lista de Compras, Geladeira IA, Cardápio Semanal e Criação de Receitas.
* **Modal Personalizado com Nano Chef**: Quando o visitante clica no botão `+ Criar` ou tenta acessar uma área restrita, em vez de disparar um `Alert` nativo do sistema operacional, o app exibe o modal exclusivo da marca com o mascote **Nano Chef**, orientando o usuário a criar uma conta ou fazer login.

### 2.3. Controle por Gestos Hands-Free (MediaPipe)
* **Correção de Câmera no Expo Go (iOS e Android)**:
  * Resolvido o erro `undefined is not an object (evaluating 'navigator.mediaDevices.getUserMedia')` dentro do WebView em ambos os sistemas operacionais, injetando polyfill de contexto seguro e permissões necessárias.
* **Mapeamento Definitivo dos Gestos no Modo Cozinha**:
  * 👍 **Joinha (Thumbs Up / Polegar para cima)**: Avançar para a próxima etapa da receita.
  * 👎 **Deslike (Thumbs Down / Polegar para baixo)**: Voltar para a etapa anterior.
  * ✋ **Mão Aberta (Open Palm)**: Iniciar / Pausar cronômetro (Timer).
  * ✊ **Mão Fechada (Closed Fist)**: Neutro / Ignorado (não executa ações para evitar falsos positivos acidentais enquanto o usuário manuseia utensílios).

### 2.4. Integração do Cadastro e Login no Mobile
* **Backend (`auth.service.ts` e `auth.routes.ts`)**:
  * Ajustada a rota `POST /api/auth/register` para emitir e trocar o `customToken` pelo `idToken` JWT real do Firebase Identity Toolkit imediatamente no cadastro. Isso garante que o usuário consiga chamar rotas protegidas (como `/api/auth/me`) logo após o registro sem precisar fazer login novamente.
  * Implementado o helper `getIdentityToolkitUrl` para suportar tanto o **Firebase Auth Emulator local** (`http://firebase-emulator:9099`) quanto a **nuvem oficial do Firebase**, chaveando automaticamente de acordo com o ambiente.
* **Telas Mobile Conectadas**:
  * `LoginScreen.tsx`: Conectado a `api.auth.login`, com normalização de e-mail (`email.trim().toLowerCase()`), botão com estado de carregamento desabilitado e modal de erro detalhado para credenciais inválidas (401).
  * `RegisterScreen.tsx`: Conectado a `api.auth.register`, com validações pré-envio, modal comemorativo do Nano e exibição de alerta em caso de e-mail duplicado (409).
* **Variáveis de Ambiente**:
  * Criado `mobile/.env` apontando para `EXPO_PUBLIC_DATA_SOURCE=api` e o IP local da máquina (`EXPO_PUBLIC_API_URL=http://<IP_LOCAL>:3333/api`).
  * Criado `mobile/.env.example` e adicionado `.env` ao `mobile/.gitignore`.

### 2.5. Integração Segura do Cadastro e Login no Frontend Web (Next.js)
* **Padrões Modernos de Formulários & Segurança**:
  * Adicionados atributos semânticos recomendados pelas diretrizes da web moderna para navegadores e gerenciadores de senha:
    * `autoComplete="username"` no campo de e-mail.
    * `autoComplete="current-password"` no formulário de login.
    * `autoComplete="new-password"` no formulário de cadastro (senha e confirmação).
    * `autoComplete="name"` no nome completo.
    * Identificadores estáveis (`id` e `name`) em todos os `<input>`.
  * Substituídos emojis nos botões de visibilidade de senha pelos componentes vetoriais Lucide (`Eye`, `EyeOff`).
  * Prevenção de race conditions com `disabled={isLoading}` nos botões de submissão.
* **Serviço de API Web (`services/api.ts`)**:
  * `api.auth.register` atualizado para capturar e persistir `res.idToken || res.customToken` e `res.user` no `tokenStorage`.
* **Redirecionamento Automático**:
  * Em `app/page.tsx`, o término do splash verifica se já existe token salvo no `tokenStorage`. Se positivo, o usuário é direcionado diretamente para `/feed` sem precisar passar pelo fluxo de login novamente.
* **Variáveis de Ambiente**:
  * Criado `frontend/.env.local` e `frontend/.env.example` com `NEXT_PUBLIC_API_URL=http://localhost:3333/api`.
  * Atualizado `frontend/.gitignore` para permitir o rastreio do `.env.example`.

### 2.6. Correção do Acesso de Visitantes no Mobile (Token Error)
* **Causa Raiz**: O plugin de receitas no backend (`recipes.routes.ts`) continha o hook global `app.addHook('onRequest', app.authenticate)`, rejeitando incondicionalmente qualquer requisição sem token Bearer JWT com código 401 (`AUTH_TOKEN_MISSING`). No mobile, ao clicar em "Entrar como visitante", o Feed imediatamente disparava `api.recipes.list()` e `api.recipes.getForYou()` sem token, disparando o alerta de erro.
* **Solução Implementada**:
  * Adicionado o decorator `app.optionalAuthenticate` em `plugins/auth.ts`: se o header `Authorization` com token válido estiver presente, anexa o usuário em `request.user`; se ausente ou expirado/inválido, permite a navegação anônima como visitante sem lançar 401.
  * Atualizado `recipes.routes.ts` para aplicar `optionalAuthenticate` nos endpoints de leitura (`GET /`, `GET /for-you`, `GET /:id`, `GET /:id/next-step`) e manter `app.authenticate` estrito para operações de escrita (`POST /`, `PATCH /:id`, `DELETE /:id`).
  * Atualizado `recipes.controller.ts` para consultar o perfil apenas quando `request.user` estiver presente (`userProfile = request.user ? await authService.getOrCreateProfile(request.user) : null`).
  * Adicionados testes unitários no Vitest cobrindo cenários com e sem token para o `optionalAuthenticate`.

---

## 3. Histórico de Commits desta Sessão (Sem Co-authored)

Todos os commits foram feitos de maneira atômica e modular:

| Hash | Escopo | Mensagem |
|---|---|---|
| `cd1b4cc` | `backend` | `feat(backend): adiciona emissao de idToken no cadastro e suporte ao emulador de autenticacao` |
| `eb3ff9b` | `mobile` | `feat(mobile): integra tela de cadastro com a API de autenticacao` |
| `43a15c2` | `mobile` | `feat(mobile): integra tela de login com a API de autenticacao` |
| `439e63c` | `mobile` | `chore(mobile): adiciona .env no gitignore e cria .env.example` |
| `2376218` | `frontend` | `feat(frontend): aprimora servico de autenticacao e redirecionamento de sessao ativa` |
| `6f26cda` | `frontend` | `feat(frontend): conecta tela de cadastro com a API de autenticacao de forma segura` |
| `8af3ed6` | `frontend` | `feat(frontend): conecta tela de login com a API de autenticacao de forma segura` |
| `a80dc54` | `frontend` | `chore(frontend): adiciona .env.example e configura gitignore` |
| `f0e5cfc` | `backend` | `fix(backend): permite acesso de visitantes no feed de receitas com autenticacao opcional` |

---

## 4. Passo a Passo para Subir o Projeto no Outro Computador

Quando você abrir o projeto no seu outro PC, siga estas instruções:

### Passo 1: Atualizar o Repositório
```bash
git pull origin main
```

### Passo 2: Subir o Backend e os Emuladores do Firebase
Na raiz do repositório:
```bash
docker compose up -d --build
```
> Isso iniciará:
> * `tempera-firebase-emulator` (Portas: 4000 [UI], 8080 [Firestore], 9099 [Auth], 9199 [Storage])
> * `tempera-api` (Porta: 3333)

Para verificar se o backend está saudável:
```bash
curl http://localhost:3333/api/health
# Resposta esperada: {"status":"ok","message":"API Tempera operando com sucesso!",...}
```

### Passo 3: Configurar o Mobile no Novo PC
1. Descubra o IP local da sua máquina na rede Wi-Fi:
   * **Linux**: `ip route get 1.1.1.1 | awk '{print $7}'`
   * **Windows**: `ipconfig` (procure por IPv4 no adaptador Wi-Fi ou Ethernet)
   * **macOS**: `ipconfig getifaddr en0`
2. Crie ou edite o arquivo `mobile/.env` com o IP obtido (exemplo: se for `192.168.1.50`):
   ```env
   EXPO_PUBLIC_DATA_SOURCE=api
   EXPO_PUBLIC_API_URL=http://192.168.1.50:3333/api
   ```
3. Inicie o Expo:
   ```bash
   cd mobile
   npm install  # se necessário
   npx expo start -c
   ```
4. Abra o aplicativo no seu iPhone ou Android lendo o QR Code pelo app **Expo Go** (o celular deve estar conectado na mesma rede Wi-Fi do computador).

### Passo 4: Subir o Frontend Web
1. Crie o arquivo `frontend/.env.local`:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:3333/api
   ```
2. Inicie o Next.js:
   ```bash
   cd frontend
   npm install  # se necessário
   npm run dev
   ```
3. Acesse no navegador em `http://localhost:3000` (ou na porta informada pelo terminal caso a 3000 esteja ocupada).

---

## 5. Usuários de Teste Já Criados no Banco Local
Caso queira testar diretamente sem precisar criar um novo usuário:
* **E-mail**: `test_user_integration@tempera.com.br`
* **Senha**: `MinhaSenhaForte123!`
