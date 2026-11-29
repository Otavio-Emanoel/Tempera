# 🍲 Tempera - 2026

> **Plataforma inclusiva e adaptativa de assistência culinária desenvolvida para o TCC da Etec de Peruíbe.**  
> Foco em neurodiversidade (TDAH/TEA), seletividade alimentar, alergias severas e cozinha sem as mãos (*Hands-Free* via voz e gestos).

---

## 🚀 Como Rodar o Projeto

Criamos scripts automáticos para Windows, Linux e macOS para facilitar a execução com apenas 1 clique:

👉 **[Consulte o Guia Completo de Execução (COMO_RODAR.md)](./COMO_RODAR.md)**

### Início Rápido:
* **No Windows:**
  1. Execute `scripts\windows\setup.bat` para configurar o ambiente.
  2. Execute `scripts\windows\start.bat` para subir o banco, a API, o app mobile e o frontend.
* **No Linux / macOS / WSL:**
  1. Execute `./scripts/linux/setup.sh` para configurar o ambiente.
  2. Execute `./scripts/linux/start.sh` para subir tudo.

---

## 👥 Membros do Grupo
- Otavio Emanoel de Lima Porto
- Everton Nascimento Mancio
- Giovanna Momesso Cerri do Prado
- João Victor Muniz Dias
- Hillary Isabelle Mota de Lima
- Matheus Serra Nascimento

---

## 🛠️ Tech Stack & Arquitetura

* **📱 Mobile:** React Native (Expo SDK 58), TypeScript, React Navigation, Expo Audio & Speech.
* **💻 Frontend Web:** Next.js 16 (App Router), React 19, Tailwind CSS v4, Lucide Icons.
* **⚡ Backend:** Fastify, TypeScript, Zod, Firebase Admin SDK, Brotli & Gzip compression.
* **🔥 Banco de Dados & Auth:** Google Cloud Firestore (NoSQL Hierárquico) + Firebase Auth + Local Emulator Suite.
* **🎙️ Reconhecimento de Voz:** Vosk WASM + Kaldi PT-BR neural 100% on-device (client-side).
* **👋 Controle Gestual:** MediaPipe Hands (Hands-Free).
* **🤖 Inteligência Artificial:** Google Gemini API + Ollama Local.
* **🧪 Testes & Qualidade:** Vitest (229 testes unitários/integração) + Playwright E2E.
* **📖 Documentação:** Swagger OpenAPI + Diagrama ER Acadêmico.
