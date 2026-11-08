# 📜 Automações e Scripts de Execução — Tempera

Esta pasta contém o conjunto de scripts utilitários desenvolvidos para automatizar **setup**, **execução local**, **download de modelos de Inteligência Artificial**, **atualização segura com backup** e **deploy em servidores de hospedagem (VPS)**.

Para máxima organização e portabilidade, os scripts são divididos por sistema operacional:
* 🐧 **[`linux/`](./linux/)**: Scripts Shell (`.sh`) para distribuições Linux (Ubuntu, Debian, Fedora), macOS e servidores VPS.
* 🪟 **[`windows/`](./windows/)**: Scripts Batch (`.bat`) para ambientes Windows nativo.

---

## 📑 Índice dos Scripts

### 🐧 Scripts para Linux / macOS / VPS (`scripts/linux/`)

| Script | Finalidade e Descrição |
| :--- | :--- |
| **[`setup.sh`](./linux/setup.sh)** | **Setup Inicial Completo**: Detecta o IP da sua rede Wi-Fi/Ethernet, gera os arquivos `.env` para backend, frontend e mobile, instala todos os pacotes npm (`backend/`, `frontend/`, `mobile/`) e faz o download dos modelos de IA de voz. |
| **[`start.sh`](./linux/start.sh)** | **Inicializador Master**: Verifica se o setup foi feito, sobe os containers do Docker, popula o banco de dados e oferece menu interativo para iniciar o app mobile (Expo) e o frontend web (Next.js). |
| **[`stop.sh`](./linux/stop.sh)** | **Parada de Containers**: Executa `docker compose down`, encerrando a API e os emuladores com segurança. |
| **[`start-docker.sh`](./linux/start-docker.sh)** | Sobe exclusivamente os containers do Docker em segundo plano (`tempera-api` na porta 3333 e `tempera-firebase-emulator` na porta 4000/8080/9099). |
| **[`seed-db.sh`](./linux/seed-db.sh)** | Executa o script de seed populando o emulador do Firestore com as **20 receitas oficiais completas** (com passos, alérgenos, tempos e tags sensoriais). |
| **[`start-mobile.sh`](./linux/start-mobile.sh)** | Inicia o Metro Bundler do Expo (`npx expo start -c`). **Diferencial:** Redetecta seu IP local automaticamente caso você tenha trocado de rede Wi-Fi, atualizando o `mobile/.env` sem dor de cabeça. |
| **[`start-frontend.sh`](./linux/start-frontend.sh)** | Inicia o servidor de desenvolvimento do frontend Next.js em `http://localhost:3000`. |
| **[`download-voice-model.sh`](./linux/download-voice-model.sh)** | Baixa o runtime WebAssembly do **Vosk** (`vosk.js`, ~5.8 MB) e o modelo acústico neural em Português (`vosk-model-small-pt-0.3.tar.gz`, ~32.4 MB) para a pasta `mobile/public/voice/`. |
| **[`install-docker-linux.sh`](./linux/install-docker-linux.sh)** | Detecta a distribuição Linux (Ubuntu, Debian, Fedora, Arch) e instala automaticamente o Docker Engine oficial, o Docker Compose plugin e adiciona o usuário ao grupo `docker`. |
| **[`update.sh`](./linux/update.sh)** *(ou `vps-update.sh`)* | **Atualização Segura com Backup**: Cria um snapshot compactado (`.tar.gz`) de todos os arquivos `.env` e configs em `backups/`, faz rotação dos 5 backups mais recentes, roda `git pull`, reconstrói e reinicia os containers com `docker compose up -d --build`, limpa imagens antigas e valida o healthcheck da API. |
| **[`vps-setup-ubuntu.sh`](./linux/vps-setup-ubuntu.sh)** | **Hardening e Preparação de VPS**: Script completo para preparar uma VPS Ubuntu limpa (22.04/24.04). Cria 4GB de Swap contra estouro de memória (OOM), instala Docker oficial, configura UFW e iptables liberando portas 22, 80, 443, 3333 e 4000, ativa Fail2ban contra força bruta no SSH, desativa serviços pesados desnecessários (`fwupd`, `apt-daily`) e agenda reboot diário preventivo às 03:33 no cron. |
| **[`vps-deploy.sh`](./linux/vps-deploy.sh)** | Executa o deploy de produção na VPS: atualiza o código, constrói os containers, executa limpeza de disco, faz o seed de receitas e descobre o IP público exibindo os links de acesso. |
| **[`vps-status.sh`](./linux/vps-status.sh)** | **Painel de Diagnóstico da VPS**: Exibe uso de memória RAM, Swap, disco, status dos containers Docker, status do Fail2ban, portas ativas e teste de resposta HTTP da API. |

---

### 🪟 Scripts para Windows (`scripts/windows/`)

| Script | Finalidade e Descrição |
| :--- | :--- |
| **[`setup.bat`](./windows/setup.bat)** | **Setup Inicial Completo**: Detecta o IP local da máquina na rede Wi-Fi, gera os arquivos `.env`, roda `npm install` no backend, mobile e frontend, e baixa os modelos neurais de voz. |
| **[`start.bat`](./windows/start.bat)** | **Inicializador Master (1 Clique)**: Sobe o Docker, popula o banco e **abre automaticamente duas janelas de terminal separadas**: uma com o Expo Metro (para o app mobile) e outra com o Next.js (para o frontend web). |
| **[`stop.bat`](./windows/stop.bat)** | Executa `docker compose down` encerrando os containers Docker. |
| **[`start-docker.bat`](./windows/start-docker.bat)** | Inicia os containers Docker da API Fastify e do Firebase Emulator. |
| **[`seed-db.bat`](./windows/seed-db.bat)** | Popula o emulador do Firestore com as 20 receitas de curadoria da equipe Tempera. |
| **[`start-mobile.bat`](./windows/start-mobile.bat)** | Inicia o Metro Bundler com limpeza de cache (`npx expo start -c`) e atualiza o IP do `mobile/.env`. |
| **[`start-frontend.bat`](./windows/start-frontend.bat)** | Inicia o Next.js Web na porta 3000. |
| **[`download-voice-model.bat`](./windows/download-voice-model.bat)** | Baixa o `vosk.js` e o modelo em português compactado para `mobile\public\voice\`. |
| **[`install-docker-wsl.bat`](./windows/install-docker-wsl.bat)** | **Instalador de WSL2 e Docker**: Verifica e instala o WSL2 com Ubuntu e instala o Docker Desktop via `winget` ou download oficial silencioso (executar como Administrador). |
| **[`update.bat`](./windows/update.bat)** | Cria backup das variáveis de ambiente em `backups\`, puxa atualizações do Git (`git pull`) e reinicia os containers com `docker compose up -d --build`. |

---

## 💡 Dicas Importantes

1. **Permissões de Execução no Linux:**  
   Caso clone o repositório em uma nova máquina Linux, garanta permissão de execução nos scripts com:
   ```bash
   chmod +x scripts/linux/*.sh
   ```

2. **Detecção Automática de IP para o Celular:**  
   Tanto o `setup` quanto o `start-mobile` detectam automaticamente o endereço de IP do seu computador na rede Wi-Fi local e atualizam o arquivo `mobile/.env`. Isso garante que o app consiga se comunicar com a API Fastify sem que você precise digitar o IP manualmente.

3. **Backups Automáticos:**  
   Toda vez que você executa o script de `update`, uma cópia com carimbo de data/hora (`backup_YYYYMMDD_HHMMSS`) é gerada dentro da pasta `backups/` na raiz do projeto. Essa pasta já está protegida no `.gitignore` para nunca vazar chaves ou arquivos sensíveis no Git.
