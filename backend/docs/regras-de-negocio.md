# 📋 Manual de Regras de Negócio — Projeto Tempera

Este documento consolida detalhadamente todas as **Regras de Negócio**, algoritmos heurísticos, fórmulas de cálculo, políticas de segurança e fluxos funcionais implementados no ecossistema de backend do **Tempera**.

---

## 🥗 1. Motor de Inclusão Gastronômica & Seletividade Alimentar

O principal diferencial do Tempera é a acessibilidade e segurança alimentar para pessoas com restrições severas, doenças crônicas, intolerâncias e seletividade sensorial (ex: pessoas no espectro autista ou com aversão a texturas).

### 🏷️ 1.1 Classificação de Alérgenos & Restrições
* **Alérgenos Rastreados**: `Glúten`, `Lactose`, `Leite e Derivados`, `Ovos`, `Amendoim`, `Frutos do Mar`, `Soja`, `Castanhas/Nozes`.
* **Condições Crônicas**: `Diabetes Tipo 1/2` (controle glicêmico e contagem de carboidratos), `Hipertensão` (baixo sódio), `Doença Celíaca` (tolerância zero a glúten), `Insuficiência Renal` (controle de fósforo/potássio).
* **Dietas & Estilos de Vida**: `Vegano`, `Vegetariano`, `Low Carb`, `Cetogênica`, `Kosher`, `Halal`.

### 👅 1.2 Aversões Sensoriais & Texturas (*Texture Profile*)
* **Tags Sensoriais Suportadas**: `Crocante`, `Pastoso/Cremoso`, `Macio/Suave`, `Fibroso`, `Seco`, `Viscoso/Gelatinoso`.
* **Regra de Exclusão**: Quando um usuário cadastra em seu perfil aversão a uma textura específica (ex: *viscoso* ou *pastoso*), o motor de busca e o algoritmo de recomendação excluem ou penalizam receitas que contenham essas tags.

---

## 🎯 2. Algoritmo do Feed Personalizado (*ForYou Engine*)

O feed do usuário é montado através de um sistema de ranqueamento que combina **momento do dia (Context-Aware)**, **afinidade com tags** e **filtros de exclusão de saúde**.

### ⏰ 2.1 Segmentação Temporal do Dia (*Client Hour*)
O cliente envia o `clientHour` (0 a 23) ou o servidor calcula a hora local:
1. 🌅 **Café da Manhã** ($05\text{h}00 \text{ às } 10\text{h}59$): Prioriza tags `café da manhã`, `matinal`, `energia`, `suco`, `rápido`.
2. ☀️ **Almoço** ($11\text{h}00 \text{ às } 14\text{h}59$): Prioriza tags `almoço`, `refeição completa`, `proteína`, `salada`, `prato principal`.
3. ☕ **Lanche da Tarde** ($15\text{h}00 \text{ às } 18\text{h}59$): Prioriza tags `lanche`, `sobremesa`, `snack`, `prático`, `shake`.
4. 🌙 **Jantar** ($19\text{h}00 \text{ às } 22\text{h}59$): Prioriza tags `jantar`, `leve`, `sopa`, `noturno`, `fácil digestão`.
5. 🌌 **Ceia / Madrugada** ($23\text{h}00 \text{ às } 04\text{h}59$): Prioriza tags `chá`, `calmante`, `leve`, `ceia`.

### 🧮 2.2 Cálculo do `matchScore`
Para cada receita candidata:
$$\text{Score} = (\text{Aderência ao Horário} \times 40) + (\text{Afinidade com Tags Favoritas} \times 30) + (\text{Avaliação Média} \times 20) + (\text{Selo Oficial} \times 10)$$
* Se a receita possuir algum **alérgeno cadastrado pelo usuário**, o `matchScore` é zerado e a receita é **estritamente omitida**.
* As receitas são ordenadas de forma decrescente pelo `matchScore`.

---

## 🤖 3. Geladeira Inteligente com IA & Modelo de Cotas

Permite que o usuário informe os ingredientes que tem em casa e receba uma receita exclusiva adaptada às suas restrições e ao nível de habilidade culinária.

### 🌐 3.1 Arquitetura Híbrida $0 Custo & Nuvem
1. **Offline & $0 Custo (Local)**: Usa **Ollama (`qwen2.5:1.5b`)** rodando no host local com respostas ultra-rápidas sem depender de internet.
2. **Nuvem Fallback**: Se o Ollama estiver offline, redireciona suavemente para a **Gemini 1.5 Flash API** via Firebase.

### 🛡️ 3.2 Escudo Anti-Prompt Injection
Antes de enviar o prompt para o modelo de linguagem, o `ai.sanitizer.ts`:
* Remove tokens de controle: `<|im_start|>`, `<|im_end|>`, `SYSTEM:`, `[INST]`, `<<SYS>>`.
* Bloqueia padrões léxicos de jailbreak: `ignore previous instructions`, `bypass filter`, `modo desenvolvedor`, `dan mode`, `system prompt leak`.
* Valida formato estruturado JSON de retorno com fallback resiliente.

### 🪙 3.3 Modelo de Cotas & Monetização
* **Usuário Gratuito (*FREE*)**: 3 receitas com IA por dia.
* **Anúncio Premiado (*Rewarded Ad Bonus*)**: Ao assistir a um vídeo curto de 15 segundos, ganha **+1 crédito extra** no dia.
* **Usuário Assinante (*PREMIUM*)**: Acesso **ilimitado** a todas as funcionalidades de IA.

---

## 🗓️ 4. Planejador Semanal de Refeições (*Meal Planner*)

Permite que a família organize a rotina alimentar de Segunda a Domingo.

### 📐 4.1 Estrutura de Slots
* **7 Dias**: `MONDAY`, `TUESDAY`, `WEDNESDAY`, `THURSDAY`, `FRIDAY`, `SATURDAY`, `SUNDAY`.
* **4 Refeições por Dia**: `BREAKFAST` (Café da Manhã), `LUNCH` (Almoço), `SNACK` (Lanche), `DINNER` (Jantar).

### ⚡ 4.2 Geração Automática por IA
* `POST /api/meal-planner/generate-ai-plan`: Analisa os alérgenos, restrições e aversões de textura do perfil e preenche automaticamente os 28 slots da semana com pratos balanceados.

### 🛒 4.3 Exportação em 1 Clique para a Lista de Compras
* `POST /api/meal-planner/to-shopping-list`: Varre todos os ingredientes de todas as receitas planejadas na semana, agrupa itens idênticos (ex: *cebola* em 3 receitas $\to$ soma as quantidades) e insere na Lista de Compras do usuário com status de pendente.

---

## 📸 5. Histórico de Preparos & Galeria "Meus Pratos"

* **Registro de Preparo**: Cada vez que o usuário conclui o passo a passo de uma receita, o sistema salva a data, nota pessoal, foto do prato final e se usou o modo *Hands-Free* (gestos/voz).
* **Métricas Mensais**: O endpoint `GET /api/history/monthly-stats` consolida:
  - Total de pratos cozinhados no mês.
  - Taxa de conformidade inclusiva (quantas receitas preparadas respeitaram as restrições cadastradas).
  - Tags culinárias mais frequentes na dieta daquele mês.

---

## 🌟 6. Sistema de Avaliações Inclusivas & Reputação

Diferente de sistemas convencionais de 1 a 5 estrelas genéricos, o Tempera coleta feedback sensorial e inclusivo:
* **Tags Inclusivas Disponíveis**:
  - `CLARA_PARA_INICIANTES` (Instruções fáceis)
  - `TEXTURA_SUAVE_MACIA` (Boa para quem evita coisas crocantes/duras)
  - `TEXTURA_CROCANTE` (Textura crocante e seca)
  - `APTA_SEM_LACTOSE` (Validada por quem tem intolerância)
  - `APTA_SEM_GLUTEN` (Segura para celíacos)
  - `BAIXO_SODIO` (Amigável para hipertensos)
  - `ACESSIBILIDADE_MOTORA` (Não exige cortes complexos ou força motora fina)
  - `RAPIDA_E_PRATICA` (Pronto em tempo recorde)
* **Recálculo Automático de Reputação**: A cada nova avaliação ou edição, a média e as **3 tags inclusivas mais votadas** são recalculadas e gravadas no cabeçalho da receita para consulta ultra-rápida.

---

## 🏆 7. Gamificação & Desbloqueio de Conquistas (*Mascote Nano*)

O mascote **Nano** acompanha a evolução do cozinheiro com conquistas automáticas:

| ID da Conquista | Título | Critério de Desbloqueio | Categoria |
| :--- | :--- | :--- | :--- |
| `FIRST_DISH` | 🍳 **Primeiro Prato** | Concluir 1 receita no app. | Marco |
| `HANDS_FREE_MASTER` | 🖐️ **Mestre dos Gestos** | Concluir uma receita inteira usando controle por gestos ou voz. | Acessibilidade |
| `INCLUSIVE_CHEF` | 🌿 **Chef Inclusivo** | Preparar uma receita sem glúten, sem lactose ou vegana. | Nutrição |
| `SPEEDY_CHEF` | ⚡ **Cozinheiro Ágil** | Preparar uma receita com tempo estimado $\le 20\text{ minutos}$. | Agilidade |
| `MASTER_CHEF` | 👑 **Mestre da Cozinha** | Concluir 5 receitas com sucesso no app. | Mestre |

---

## 📬 8. Fila de Tarefas Assíncronas (*Job Queue*) & Isolamento Anti-BOLA

* **Padrão Assíncrono (`202 Accepted`)**: Processamentos pesados (otimização de mídia, relatórios de saúde, pré-cálculo de feed) retornam imediatamente com um `jobId`.
* **Retentativas Inteligentes**: Se ocorrer oscilação na rede, o motor tenta até 3 vezes com intervalo exponencial ($1\text{s} \to 2\text{s} \to 4\text{s}$).
* **Isolamento de Tenant**:
  - Usuários comuns acessam estritamente seus próprios jobs (`GET /api/jobs/:id` valida `job.userId === requester.uid`).
  - Tentativas de acesso cruzado resultam em **`403 Forbidden`**.
  - Administradores têm permissão global para listar e auditar todos os jobs do servidor.

---

## 🖼️ 9. Pipeline de Segurança & Moderação de Mídias

1. **Magic Bytes**: Inspeciona os bytes hexadecimais iniciais do arquivo para impedir que arquivos executáveis ou scripts maliciosos sejam enviados como imagem.
2. **Remoção de GPS/EXIF**: Remove qualquer informação sensível de geolocalização e câmera.
3. **Conversão WebP com Compressão Inteligente**: Converte imagens para o formato WebP com qualidade 80% e redimensionamento progressivo (máximo 1600px).
4. **Moderação de Conteúdo**: Bloqueia imagens ofensivas ou fora do contexto gastronômico.

---

## 💳 10. Assinaturas, PIX & Modo Sandbox

* **Planos Disponíveis**:
  - `tempera-chef-monthly` (R$ 14,90/mês)
  - `tempera-chef-yearly` (R$ 119,90/ano — 33% de desconto)
* **Cobrança Instantânea PIX**: Gera QR Code dinâmico e código Copia-e-Cola com validade de 30 minutos.
* **Sandbox Acadêmico**: Em ambiente de desenvolvimento/TCC, a rota `POST /api/payments/mock-approve` permite simular a aprovação do pagamento instantaneamente sem custo financeiro real.
