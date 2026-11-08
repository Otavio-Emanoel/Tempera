# 🍲 Como Rodar o Sistema Tempera — Guia Completo e Definitivo

Este guia foi elaborado para que **qualquer membro da equipe, orientador ou avaliador** consiga clonar o repositório em um computador qualquer (Windows, Linux ou macOS) e rodar todo o ecossistema com facilidade.

---

## 🧭 1. Visão Geral do Ecossistema

O **Tempera** é composto por quatro serviços interligados:
1. **🔥 Firebase Emulator Suite** (Auth: `9099`, Firestore: `8080`, Storage: `9199`, Web UI: `4000`): Banco NoSQL e autenticação locais (sem custos e sem depender de internet).
2. **⚡ Backend API Fastify** (Porta `3333`): Camada REST com inteligência de substituição de ingredientes, curadoria de receitas e regras de negócio.
3. **📱 Mobile Expo / React Native** (Porta `8081`): Aplicativo móvel para Android e iOS com navegação hands-free por voz e gestos.
4. **💻 Frontend Web Next.js** (Porta `3000`): Aplicação web acessível com suporte a leitores de tela e alto contraste.

---

## 📋 2. Pré-requisitos Básicos

Antes de começar, certifique-se de ter instalado:
* **Node.js 20+** e **npm** ([Baixar Node.js LTS](https://nodejs.org/))
* **Docker** e **Docker Compose**:
  * **Windows**: [Docker Desktop](https://www.docker.com/products/docker-desktop/) com motor WSL2 ativo. *(Temos um instalador automático nos scripts!)*
  * **Linux**: Docker CE e Docker Compose plugin. *(Temos script instalador!)*
* **Celular** (Opcional, para testar o mobile): Aplicativo **Expo Go** instalado via Google Play Store ou Apple App Store.

---

## ⚡ 3. Modo Rápido (Com Scripts Automáticos)

Os scripts estão organizados dentro de [`scripts/windows/`](./scripts/windows/) (`.bat`) e [`scripts/linux/`](./scripts/linux/) (`.sh`).

### 🪟 No Windows:
1. **(Apenas na 1ª vez)** Se ainda não tiver o Docker/WSL, execute como Administrador:
   ```cmd
   scripts\windows\install-docker-wsl.bat
   ```
2. **Execute o Setup Inicial** (configura arquivos `.env`, instala pacotes npm e baixa a IA de voz):
   ```cmd
   scripts\windows\setup.bat
   ```
3. **Inicie Tudo com 1 Clique**:
   ```cmd
   scripts\windows\start.bat
   ```
   *O script subirá os containers Docker, populará as 20 receitas no banco e abrirá duas novas janelas com o Mobile e o Frontend rodando automaticamente!*

---

### 🐧 No Linux / macOS / WSL:
1. **(Apenas na 1ª vez)** Se não tiver o Docker instalado:
   ```bash
   ./scripts/linux/install-docker-linux.sh
   ```
2. **Execute o Setup Inicial**:
   ```bash
   ./scripts/linux/setup.sh
   ```
3. **Inicie os Serviços**:
   ```bash
   ./scripts/linux/start.sh
   ```

---

### ☁️ Em uma VPS de Hospedagem (Ubuntu 22.04 / 24.04 LTS):
Se você contratou uma VPS (Hostinger, Hetzner, DigitalOcean, Oracle Cloud, AWS, etc.):
1. **Clone o repositório na VPS**:
   ```bash
   git clone https://github.com/TemperaEtec/Tempera.git
   cd Tempera
   ```
2. **Configure e otimize o servidor** (instala Docker, configura 4GB de Swap contra estouro de memória, ativa Fail2ban contra invasões, libera portas 80/443/3333 e agenda reboot preventivo):
   ```bash
   sudo bash ./scripts/linux/vps-setup-ubuntu.sh
   ```
3. **Faça o Deploy e suba os containers**:
   ```bash
   bash ./scripts/linux/vps-deploy.sh
   ```
4. **Verifique a saúde da VPS a qualquer momento**:
   ```bash
   bash ./scripts/linux/vps-status.sh
   ```
5. **Atualize o sistema com backup preventivo e restart automático**:
   ```bash
   bash ./scripts/linux/update.sh
   # (ou scripts\windows\update.bat no Windows)
   ```

---

## 🛠️ 4. Modo Manual Passo a Passo (Comando por Comando)

Se preferir rodar cada parte manualmente no terminal:

### Passo 1: Variáveis de Ambiente (.env)
* **Backend:**
  ```bash
  cp backend/.env.example backend/.env
  ```
* **Frontend:**
  ```bash
  echo "NEXT_PUBLIC_API_URL=http://localhost:3333/api" > frontend/.env.local
  ```
* **Mobile:**
  Descubra seu IP local (`ipconfig` no Windows ou `hostname -I` no Linux) e crie `mobile/.env`:
  ```env
  EXPO_PUBLIC_DATA_SOURCE=api
  EXPO_PUBLIC_API_URL=http://SEU_IP_AQUI:3333/api
  ```

---

### Passo 2: Baixar Modelos de Voz Offline
Para que o reconhecimento de voz do Mascote Nano funcione de forma instantânea sem gastar dados móveis:
```bash
./scripts/linux/download-voice-model.sh
# No Windows: scripts\windows\download-voice-model.bat
```

---

### Passo 3: Subir o Banco e a API (Docker)
Na raiz do repositório:
```bash
docker compose up -d
```
Verifique se a API está no ar acessando [http://localhost:3333/api/health](http://localhost:3333/api/health).

---

### Passo 4: Popular o Banco de Dados (Seed de Receitas)
Com os containers rodando, adicione o catálogo de receitas de exemplo:
```bash
cd backend
npm run seed:recipes
cd ..
```
*Você pode visualizar os dados salvos em tempo real na interface web do Firebase Emulator: [http://localhost:4000/firestore](http://localhost:4000/firestore).*

---

### Passo 5: Iniciar o Aplicativo Mobile
Em um novo terminal:
```bash
cd mobile
npm install
npx expo start -c
```
* Conecte seu celular na **mesma rede Wi-Fi** do computador.
* Abra o **Expo Go** e aponte a câmera para o QR Code gerado no terminal.

---

### Passo 6: Iniciar o Frontend Web
Em outro terminal:
```bash
cd frontend
npm install
npm run dev
```
Acesse no navegador: [http://localhost:3000](http://localhost:3000).

---

## 🌐 5. Tabela de Portas e Serviços

| Serviço | URL / Porta | Descrição |
| :--- | :--- | :--- |
| **📱 Mobile (Metro Bundler)** | `exp://SEU_IP:8081` | Servidor de desenvolvimento do Expo Go |
| **💻 Frontend Web** | [http://localhost:3000](http://localhost:3000) | Aplicação web completa em Next.js |
| **⚡ Fastify REST API** | [http://localhost:3333/api](http://localhost:3333/api/health) | Endpoints e controllers do backend |
| **🔥 Firebase Emulator UI** | [http://localhost:4000](http://localhost:4000) | Painel visual do Firestore, Auth e Storage |
| **📦 Firestore Port** | `localhost:8080` | Porta nativa do banco Firestore |
| **🔐 Auth Port** | `localhost:9099` | Porta nativa do Firebase Auth |

---

## 🛑 6. Como Parar o Sistema

* **Encerrar servidores locais (Mobile / Frontend):** Pressione `Ctrl + C` nos terminais correspondentes.
* **Encerrar containers do banco e API:**
  ```bash
  docker compose down
  # Ou use o script: ./scripts/linux/stop.sh (scripts\windows\stop.bat no Windows)
  ```

---

## ❓ 7. Resolução de Problemas Frequentes

### 1. "O aplicativo no celular abre, mas o Feed fica vazio ou dá erro de conexão"
* **Causa:** O celular e o computador estão em redes Wi-Fi diferentes ou o IP no arquivo `mobile/.env` mudou.
* **Solução:**
  1. Certifique-se de que o computador e o celular estão conectados no **mesmo roteador Wi-Fi**.
  2. Rode o script `./scripts/linux/start-mobile.sh` (ou `scripts\windows\start-mobile.bat`), pois ele redetecta seu IP e atualiza o `mobile/.env` automaticamente!
  3. No Windows, verifique se o Firewall não está bloqueando a porta `3333`.

### 2. "O Docker não inicia no Windows"
* **Causa:** O WSL2 não está habilitado ou a virtualização está desativada na BIOS.
* **Solução:**
  1. Abra o PowerShell como Administrador e rode: `wsl --update`.
  2. Certifique-se de abrir o aplicativo **Docker Desktop** antes de executar os comandos.

### 3. "Como ver os dados salvos no banco?"
* Abra seu navegador em [http://localhost:4000](http://localhost:4000) e clique na aba **Firestore**. Lá você poderá visualizar e editar todos os documentos das coleções `recipes`, `users`, etc.

