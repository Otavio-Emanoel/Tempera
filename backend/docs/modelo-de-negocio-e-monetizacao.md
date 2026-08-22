# 💰 Modelo de Negócio, Monetização e Sustentabilidade do Tempera

Este documento descreve a estratégia de viabilidade financeira, monetização e arquitetura de negócios do **Tempera**, conciliando **acessibilidade e inclusão para o usuário** com **sustentabilidade e lucratividade para o projeto**.

---

## 🎯 1. Visão Geral: O Modelo "Freemium Inteligente"

O Tempera adota uma abordagem **Freemium Não-Invasiva**. O objetivo é garantir que pessoas com restrições alimentares severas e neurodivergentes nunca sejam impedidas de cozinhar com segurança, enquanto recursos avançados de IA e conveniência financiam a operação.

```text
┌─────────────────────────────────────────────────────────────┐
│                      TEMPERA APP                            │
├──────────────────────────────┬──────────────────────────────┤
│    🌱 PLANO GRATUITO (FREE)  │ 👑 PLANO TEMPERA CHEF (PRO)  │
├──────────────────────────────┼──────────────────────────────┤
│ • Acesso a todas as receitas │ • Zero anúncios              │
│ • Modo Hands-Free completo   │ • IA da Geladeira ILIMITADA  │
│ • 3 Gerações de IA por dia   │ • Planejador de Cardápio IA  │
│ • Anúncios não-invasivos     │ • Exportação de Listas       │
│ • Anúncios por Recompensa    │ • R$ 9,90/mês ou R$ 79,90/ano│
└──────────────────────────────┴──────────────────────────────┘
```

---

## 💎 2. As 4 Fontes de Receita do Sistema

### 1. Assinatura "Tempera Chef" (SaaS B2C)
* **Público-alvo**: Pessoas que cozinham diariamente, famílias que necessitam de planejamento semanal e entusiastas de gastronomia inclusiva.
* **Preços sugeridos**:
  * **Mensal**: R$ 9,90/mês.
  * **Anual**: R$ 79,90/ano (com 33% de desconto).
* **Benefícios exclusivos**:
  * Gerações ilimitadas na Geladeira Inteligente com IA.
  * Planejador Semanal de Cardápios Inclusivos que gera a lista de compras da semana inteira com 1 clique.
  * Zero anúncios.
  * Selo dourado de apoiador e troféus exclusivos do mascote Nano.

### 2. Anúncios por Recompensa (*Rewarded Ads*) 🎁
* **Como funciona**:
  * Usuários gratuitos têm direito a **3 gerações de IA por dia**.
  * Ao atingir o limite diário, o mascote Nano pergunta:
    > *"Você utilizou suas 3 receitas de hoje! Deseja assistir a um vídeo de 15 segundos para ganhar mais 1 receita mágica agora ou assinar o plano Ilimitado?"*
* **Vantagens**:
  * Anúncios assistidos por escolha do usuário pagam até **5x mais (eCPM elevado)** do que banners comuns.
  * Mantém o usuário feliz, pois ele ganha uma recompensa concreta na hora.

### 3. Programa de Afiliados de Supermercados e Delivery (Mercado 1-Click) 🛒
* **Na aba Lista de Compras**:
  * O usuário visualiza os itens que faltam na despensa e tem o botão: *"Comprar ingredientes no iFood Mercado / Carrefour / Rappi"*.
  * O aplicativo recebe de **2% a 5% de comissão de afiliado** sobre o valor de cada carrinho comprado através da integração.

### 4. Publicidade Contextual e Patrocínios Inclusivos (B2B) 🥛🌾
* Marcas consolidadas de produtos inclusivos (*Piracanjuba Zero Lactose*, *Schär Sem Glúten*, azeites e temperos naturais) podem patrocinar tags ou categorias temáticas.
* Não interrompe a navegação e é percebida como uma recomendação de qualidade confiável.

---

## 🚫 3. A Regra de Ouro do UX: O que NUNCA fazer

> [!CAUTION]
> **Proibição Estrita de Anúncios no Modo Cozinha Ativo**:
> Enquanto o usuário estiver dentro do **Modo Hands-Free (Cozinha Passo-a-Passo)**, é terminantemente proibido exibir anúncios pop-up ou vídeos interruptivos. A segurança alimentar, o foco e a acessibilidade de quem está na frente do fogão são prioridades inegociáveis.

---

## 🛠️ 4. Modelagem Técnica na API e no Firestore

No documento do usuário em `users/{uid}`:

```json
{
  "uid": "user_12345",
  "subscription": {
    "tier": "FREE", // "FREE" | "PREMIUM"
    "active": true,
    "expiresAt": null,
    "aiQuota": {
      "dailyLimit": 3,
      "usedToday": 1,
      "lastResetDate": "2026-08-22"
    }
  }
}
```

### Regra de Negócio no Endpoint `POST /api/ai/generate-from-fridge`:
1. Verifica se `subscription.tier === 'PREMIUM'`. Se sim, processa imediatamente.
2. Se `tier === 'FREE'`:
   * Compara a data de `lastResetDate` com o dia atual (reseta `usedToday = 0` na virada da meia-noite).
   * Se `usedToday < dailyLimit`: Incrementa `usedToday += 1` e gera a receita.
   * Se `usedToday >= dailyLimit`: Retorna status HTTP 402 com código de erro `AI_QUOTA_EXCEEDED` e payload com opções de recompensa ou assinatura.
