/**
 * Serviço de IA Culinária Local / Híbrida do Tempera
 * Fornece respostas instantâneas para perguntas do Chef Nano por voz.
 * 
 * Funcionalidades:
 * 1. Tenta consultar a API de IA do backend (/api/ai/nano-tip ou /api/ai/substitute)
 * 2. Suporta conexão direta com Ollama Local (http://localhost:11434) se configurado
 * 3. Fallback inteligente com motor culinário on-device para funcionamento offline
 *    e testes ultrarrápidos em Playwright sem dependência de nuvem.
 */

import { api } from '../api';

export interface AiChefAnswer {
  question: string;
  answer: string;
  topic?: string;
  source: 'local-llm' | 'backend-ai' | 'on-device-engine';
}

const HAZARDOUS_TERMS = [
  'detergente', 'sabao', 'sabonete', 'cloro', 'agua sanitaria', 'alvejante',
  'desinfetante', 'alcool', 'querosene', 'gasolina', 'acetona', 'veneno',
  'chumbinho', 'inseticida', 'plastico', 'vidro', 'bateria', 'pilha', 'cola',
];

const LOCAL_CULINARY_KNOWLEDGE: Record<string, string> = {
  ovo: 'Para substituir o ovo: use meia banana amassada para bolos doces, ou 1 colher de sopa de chia hidratada em 3 colheres de água para receitas salgadas e ligas.',
  leite: 'Para substituir o leite de vaca: use leite de aveia para consistência neutra e cremosa, ou leite de amêndoas para pratos doces.',
  queijo: 'Para substituir o queijo: use queijo vegetal à base de castanhas, levedura nutricional para dar sabor salgado e umami, ou tofu temperado com azeite e ervas.',
  farinha: 'Para substituir farinha de trigo: utilize farinha de arroz combinada com fécula de batata (proporção 2:1) ou farinha de aveia sem glúten.',
  manteiga: 'Para substituir a manteiga: use azeite de oliva extravirgem (3/4 da quantidade indicada) para refogados e massas, ou óleo de coco sem sabor para confeitaria.',
  fermento: 'Para substituir o fermento em pó: combine 1/2 colher de chá de bicarbonato de sódio com 1/2 colher de chá de suco de limão ou vinagre de maçã.',
  'creme de leite': 'Para substituir o creme de leite: use leite de coco culinário para pratos salgados/doces, ou castanhas de caju demolhadas e batidas com água.',
  chocolate: 'Para substituir chocolate: utilize cacau 100% em pó misturado com um toque de óleo de coco e melado, ou farinha de alfarroba.',
  acucar: 'Para substituir açúcar refinado: use melado de cana, purê de tâmaras ou xilitol na mesma proporção para receitas de forno.',
  azeite: 'Para substituir o azeite: você pode usar óleo de girassol, óleo de coco sem sabor ou manteiga clarificada (ghee).',
  sal: 'Se colocou muito sal: adicione uma batata crua fatiada na panela para absorver o excesso de sódio, ou acrescente mais líquido e um toque de acidez (gotas de limão).',
  'lavar frango': '⚠️ Alerta de Segurança do Chef Nano: NUNCA lave frango cru na pia! A água espalha bactérias perigosas (Salmonella e Campylobacter) por toda a cozinha. Cozinhar a carne a pelo menos 74°C é a única forma segura de eliminar microrganismos.',
  arroz: 'Se o arroz queimar o fundo: desligue o fogo na hora, não raspe o fundo da panela e coloque uma fatia de pão por 5 minutos para absorver todo o cheiro de queimado.',
  maionese: 'Se a maionese talhar/desandar: adicione 1 colher de água morna ou uma gema nova em uma tigela limpa e bata, incorporando a mistura talhada aos poucos em fio.',
  'carne dura': 'Para amaciar carne: cozinhe em fogo brando/pressão com líquido para dissolver as fibras de colágeno, ou marine com toque de acidez suave.',
  temperatura: 'Dica do Chef Nano: Mantenha fogo médio para dourar sem queimar. Se a panela estiver esfumaçando, afaste do fogo por 20 segundos.',
  ponto: 'Para saber o ponto certo: espete um garfo ou palito macio. Ao dourar a borda com aroma tostado suave, a reação de Maillard está completa!',
};

export async function askAiChef(question: string, contextRecipeTitle?: string): Promise<AiChefAnswer> {
  const norm = question
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  // 0. Guardrail Crítico de Segurança Alimentar (Proteção Imediata On-Device)
  for (const hazard of HAZARDOUS_TERMS) {
    if (new RegExp(`\\b${hazard}\\b`, 'i').test(norm)) {
      return {
        question,
        answer: `⚠️ Alerta Crítico de Segurança do Chef Nano: "${hazard}" é uma substância tóxica e imprópria para consumo humano! Nunca utilize produtos químicos ou não-alimentares em receitas. Em caso de contato ou ingestão, procure atendimento médico imediatamente.`,
        topic: 'alerta-seguranca',
        source: 'on-device-engine',
      };
    }
  }

  // 1. Tentar Backend Tempera API primeiro (Fastify + Ollama / Gemini)
  try {
    if (norm.includes('substitu') || norm.includes('trocar')) {
      // Extrair ingrediente se possível
      const match = norm.match(/(?:substituo|trocar|troco|substituir|troca|substituicao)\s+(?:o|a|de|do|da)?\s*([a-z\s]+)/i);
      const ingredient = match ? match[1].trim() : 'ingrediente';

      const res = await api.ai.substitute({
        targetIngredient: ingredient,
        reason: 'dúvida por voz durante o preparo',
        recipeContext: contextRecipeTitle,
      });

      if (res && res.options && res.options.length > 0) {
        const firstOpt = res.options[0];
        const answerText = `Você pode substituir ${res.targetIngredient} por ${firstOpt.name}. Proporção: ${firstOpt.ratio}. ${firstOpt.preparationTip}`;
        return {
          question,
          answer: answerText,
          topic: res.targetIngredient,
          source: 'backend-ai',
        };
      }
    } else {
      const tipRes = await api.ai.nanoTip(question);
      if (tipRes && tipRes.tip) {
        return {
          question,
          answer: tipRes.tip,
          topic: tipRes.topic,
          source: 'backend-ai',
        };
      }
    }
  } catch (backendErr) {
    // Backend offline ou sem autenticação: proceder para o motor local
  }

  // 2. Tentar Ollama Local diretamente no navegador (http://localhost:11434)
  try {
    const ollamaController = new AbortController();
    const timeoutId = setTimeout(() => ollamaController.abort(), 4000);
    const ollamaRes = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'qwen2.5:0.5b',
        prompt: `Você é o Chef Nano do Tempera. Responda em português com uma dica culinária prática em no máximo 2 frases:\nPergunta: ${question}`,
        stream: false,
      }),
      signal: ollamaController.signal,
    });
    clearTimeout(timeoutId);

    if (ollamaRes.ok) {
      const data = await ollamaRes.json();
      if (data && data.response) {
        return {
          question,
          answer: data.response.trim(),
          topic: 'llm-local',
          source: 'local-llm',
        };
      }
    }
  } catch {
    // Ollama não disponível ou timeout: prosseguir para motor on-device
  }

  // 3. Motor On-Device / Inteligência Local (Respostas instantâneas e offline)
  for (const [key, answer] of Object.entries(LOCAL_CULINARY_KNOWLEDGE)) {
    if (norm.includes(key)) {
      return {
        question,
        answer,
        topic: key,
        source: 'on-device-engine',
      };
    }
  }

  // Resposta padrão contextualizada do Chef Nano
  return {
    question,
    answer: `O Chef Nano recomenda: mantenha fogo brando, ajuste os temperos aos poucos e prove sempre durante o preparo para garantir o ponto perfeito!`,
    topic: 'dica geral',
    source: 'on-device-engine',
  };
}
