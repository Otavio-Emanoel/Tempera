import { randomUUID } from 'node:crypto';
import { generateObject } from 'ai';
import { getAiModel } from './ai.provider.js';
import { getDb } from '../../config/firebase.js';
import {
  type GenerateFromFridgeDTO,
  type GeneratedRecipeOutput,
  generatedRecipeOutputSchema,
  type SubstituteIngredientDTO,
  type SubstitutionOutput,
  substitutionOutputSchema,
  type NanoTipDTO,
  type NanoTipOutput,
  nanoTipOutputSchema,
  type RefineAiRecipeDTO,
  type SavedAiRecipe,
} from './ai.schema.js';
import { CulinaryLiteracyLevel, type UserProfile } from '../auth/auth.schema.js';
import type { Recipe } from '../recipes/recipes.schema.js';
import { sanitizeAiIngredientsList, sanitizeIngredientForAi } from './ai.sanitizer.js';
import { env } from '../../config/env.js';
import { metricsCollector } from '../metrics/metrics.collector.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export class AiService {
  /**
   * Monta o contexto inclusivo e nutricional do usuário para guiar a IA.
   */
  private buildUserContext(profile?: UserProfile | null): string {
    if (!profile) {
      return 'O usuário é um visitante geral. Forneça instruções seguras para iniciantes.';
    }

    const conditions = [];
    if (profile.diseases?.length) conditions.push(`Doenças/Condições Crônicas: ${profile.diseases.join(', ')} (NUNCA utilize ingredientes prejudiciais a essas condições)`);
    if (profile.diets?.length) conditions.push(`Dietas Específicas: ${profile.diets.join(', ')}`);
    if (profile.dietaryRestrictions?.length) conditions.push(`Alergias e Restrições Severas: ${profile.dietaryRestrictions.join(', ')} (ESTRITAMENTE PROIBIDO incluir esses itens ou derivados)`);
    if (profile.textureAversions?.length) conditions.push(`Aversões Sensoriais a Texturas: ${profile.textureAversions.join(', ')} (EVITAR pratos com essas texturas)`);
    conditions.push(`Nível de Habilidade Culinária: ${profile.culinaryLiteracyLevel || 'BEGINNER'} (Adapte o vocabulário e a complexidade das etapas para este nível)`);
    if (profile.defaultPortions) conditions.push(`Rendimento Padrão: ${profile.defaultPortions} porções`);

    return conditions.join('\n');
  }

  /**
   * Guardrail de Segurança Alimentar e Integridade da Receita Gerada.
   * 1. Bloqueia alucinações que conflitem com alergias severas cadastradas.
   * 2. Assegura ingredientes e passos culinários consistentes mesmo com LLMs compactos.
   * 3. Assegura orientações de segurança biológica para aves e carnes suínas (anti-Salmonella).
   * 4. Garante indexação sequencial rigorosa dos passos (1, 2, 3, ...).
   */
  private enforceRecipeSafetyAndIntegrity(
    recipe: GeneratedRecipeOutput,
    dto?: GenerateFromFridgeDTO,
    profile?: UserProfile | null
  ): GeneratedRecipeOutput {
    // 1. Garantir que a lista de ingredientes nunca fique vazia e inclua os ingredientes selecionados
    if (!recipe.ingredients || recipe.ingredients.length === 0) {
      const inputIngredients = dto?.ingredients || ['Ingrediente selecionado'];
      recipe.ingredients = inputIngredients.map((ing) => ({
        name: ing,
        quantity: 'A gosto / 1 porção',
        isFromFridge: true,
      }));
      recipe.ingredients.push(
        { name: 'Azeite de oliva ou óleo vegetal', quantity: '1 colher de sopa', isFromFridge: false },
        { name: 'Sal e pimenta do reino', quantity: 'A gosto', isFromFridge: false }
      );
    } else {
      // Se a IA gerou apenas parte dos ingredientes enviados, complementa com os faltantes
      if (dto?.ingredients && dto.ingredients.length > 0) {
        const existingNames = recipe.ingredients.map((i) =>
          (i.name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        );
        for (const reqIng of dto.ingredients) {
          const normReq = reqIng.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          const found = existingNames.some((en) => en.includes(normReq) || normReq.includes(en));
          if (!found) {
            recipe.ingredients.push({
              name: reqIng,
              quantity: 'A gosto / porção média',
              isFromFridge: true,
            });
          }
        }
      }

      // Sanitiza medidas e quantidades geradas por LLMs ultraleves
      recipe.ingredients = recipe.ingredients.map((ing) => {
        let cleanQty = (ing.quantity || '').trim();
        if (!cleanQty || /[>{}\[\]]/.test(cleanQty) || cleanQty.length < 2) {
          cleanQty = 'A gosto / 1 porção';
        }
        return {
          ...ing,
          quantity: cleanQty,
        };
      });
    }

    // 2. Garantir passos culinários coerentes
    if (!recipe.steps || recipe.steps.length === 0) {
      const ings = dto?.ingredients?.join(', ') || 'ingredientes selecionados';
      recipe.steps = [
        {
          order: 1,
          instruction: `Higienize e prepare os ingredientes (${ings}), cortando em porções médias e uniformes.`,
          estimatedTimeMinutes: 5,
        },
        {
          order: 2,
          instruction: `Aqueça uma panela ou frigideira em fogo médio com um fio de azeite e cozinhe os ingredientes até ficarem dourados e no ponto ideal.`,
          estimatedTimeMinutes: Math.max(5, Math.floor((recipe.estimatedTimeMinutes || 20) / 2)),
        },
        {
          order: 3,
          instruction: `Ajuste os temperos com sal, pimenta e ervas a gosto, desligue o fogo e sirva quentinho!`,
          estimatedTimeMinutes: 3,
        },
      ];
    }

    // 3. Garantir tags, título e dica amigável
    if (!recipe.title || recipe.title.trim() === '') {
      const ings = dto?.ingredients?.slice(0, 2).join(' e ') || 'Criativo';
      recipe.title = `Prato Especial com ${ings}`;
    }

    if (!recipe.tags || recipe.tags.length === 0) {
      recipe.tags = ['IA Tempera', 'Geladeira Inteligente', 'Prático'];
    }

    if (!recipe.nanoTip || recipe.nanoTip.trim() === '') {
      recipe.nanoTip = '💡 Dica do Mascote Nano: Cozinhe com carinho e aproveite ao máximo os ingredientes disponíveis!';
    }

    // 4. Verificar se algum ingrediente gerado viola restrições severas do usuário
    if (profile?.dietaryRestrictions && profile.dietaryRestrictions.length > 0) {
      for (const restriction of profile.dietaryRestrictions) {
        const normRestriction = restriction.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        for (const ing of recipe.ingredients) {
          const normIng = ing.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          if (normIng.includes(normRestriction)) {
            throw new AppError(
              422,
              ErrorCode.VALIDATION_ERROR,
              `A receita gerada conteria "${ing.name}", o que conflita com sua restrição severa a "${restriction}". Por segurança médica e alimentar, a receita foi bloqueada.`
            );
          }
        }
      }
    }

    // 5. Normalizar e ordenar sequencialmente os passos de preparo (base 1)
    recipe.steps.forEach((step, idx) => {
      step.order = idx + 1;
    });

    // 6. Segurança alimentar para aves e suínos (prevenção de contaminação biológica)
    const hasPoultryOrPork = recipe.ingredients.some((ing) => {
      const n = ing.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return /frango|galinha|peru|ave|porco|suino|bacon|linguica/i.test(n);
    });

    if (hasPoultryOrPork) {
      const instructionsText = recipe.steps.map((s) => s.instruction).join(' ');
      const mentionsSafeCook = /cozid[ao]|dourad[ao]|rosad[ao]|74\s*°?c|ponto|bem passad[ao]|assar|fritar ate/i.test(instructionsText);
      if (!mentionsSafeCook) {
        recipe.steps.push({
          order: recipe.steps.length + 1,
          instruction: '⚠️ Verificação de Segurança Alimentar: Certifique-se de que a carne esteja totalmente cozida e firme até o centro, sem partes rosadas.',
          estimatedTimeMinutes: 2,
        });
      }

      if (!recipe.nanoTip.includes('cozid') && !recipe.nanoTip.includes('segurança')) {
        recipe.nanoTip += ' 🍗 Dica de Segurança do Nano: Aves e suínos devem ser sempre bem cozidos até o centro para garantir uma refeição 100% segura!';
      }
    }

    return recipe;
  }

  /**
   * Geladeira Inteligente: Gera uma receita criativa e 100% segura baseada nos ingredientes informados
   * e no perfil inclusivo do usuário logado.
   */
  async generateRecipeFromFridge(
    dto: GenerateFromFridgeDTO,
    profile?: UserProfile | null
  ): Promise<GeneratedRecipeOutput> {
    const start = Date.now();
    const userContext = this.buildUserContext(profile);
    const sanitizedIngredients = sanitizeAiIngredientsList(dto.ingredients);
    const ingredientsList = sanitizedIngredients.join(', ');

    const prompt = `
Você é o Chef Nano, o robô chef assistente do aplicativo Tempera!
Sua missão é criar uma receita prática, saborosa, balanceada e 100% segura utilizando os ingredientes que o usuário tem na geladeira/despensa.

Ingredientes disponíveis na geladeira do usuário: [ ${ingredientsList} ]
Tipo de refeição sugerida: ${dto.mealType}
Tempo máximo desejado: ${dto.maxTimeMinutes} minutos

Perfil e Restrições do Usuário:
${userContext}

Diretrizes Obrigatórias de Precisão e Segurança Alimentar:
1. Priorize utilizar o máximo possível dos ingredientes disponíveis. Você pode assumir temperos básicos de despensa (sal, azeite, água, pimenta suave).
2. NUNCA inclua ingredientes que violem as alergias, doenças ou restrições alimentares do usuário.
3. Especifique quantidades em medidas culinárias precisas e padronizadas (gramas, ml, xícaras de 240ml, colheres de sopa/chá ou unidades).
4. Organize os passos em sequência cronológica lógica (mantenha entre 3 e 5 passos concisos e objetivos):
   - Passo inicial: Higienização e cortes (mise en place).
   - Passos intermediários: Pré-aquecimento, tempero e cocção controlada.
   - Passo final: Finalização, verificação do ponto e sugestão de empratamento.
5. Se o nível do usuário for BEGINNER, divida as instruções em passos curtos e claros, explicando termos técnicos com simplicidade.
6. A soma dos tempos estimados dos passos deve ser consistente com o tempo total da receita.
7. Forneça uma estimativa nutricional coerente e uma dica amigável e animada no campo "nanoTip".
8. Mantenha os textos objetivos para permitir rápida resposta e processamento.
`;

    const abortController = new AbortController();
    let timeoutId: NodeJS.Timeout | null = null;

    try {
      // Timeout de segurança de 40 segundos com aborto ativo da inferência no Ollama
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          abortController.abort();
          reject(new Error('AI generation timed out after 40s'));
        }, 40000);
      });

      const generatePromise = generateObject({
        model: getAiModel(),
        schema: generatedRecipeOutputSchema,
        prompt,
        maxOutputTokens: 1200,
        temperature: 0.2,
        abortSignal: abortController.signal,
      });

      const { object } = await Promise.race([generatePromise, timeoutPromise]);

      const safeRecipe = this.enforceRecipeSafetyAndIntegrity(object, dto, profile);

      metricsCollector.recordAiOperation(env.AI_PROVIDER, 'fridge', 'success', Date.now() - start);
      return safeRecipe;
    } catch (err: any) {
      if (err instanceof AppError) {
        throw err;
      }
      metricsCollector.recordAiOperation(env.AI_PROVIDER, 'fridge', 'error', Date.now() - start);
      console.error('❌ Erro no serviço de IA (Geladeira Inteligente):', err?.message || err);

      if (dto.allowFallback !== false) {
        return this.generateFallbackRecipe(dto, profile);
      }

      throw new AppError(
        503,
        ErrorCode.AI_SERVICE_UNAVAILABLE,
        'O assistente de IA está temporariamente indisponível. Verifique se o modelo Ollama está rodando ou se a chave do Gemini está configurada.'
      );
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    }
  }

  /**
   * Gerador Culinário Resiliente de Fallback:
   * Cria uma receita estruturada e segura com base nos ingredientes informados
   * quando o motor de IA estiver indisponível ou sob timeout.
   */
  public generateFallbackRecipe(
    dto: GenerateFromFridgeDTO,
    profile?: UserProfile | null
  ): GeneratedRecipeOutput {
    const rawMain = dto.ingredients[0] || 'Legumes Variados';
    const otherIngs = dto.ingredients.slice(1, 4);

    const recipe: GeneratedRecipeOutput = {
      title: `${rawMain} Salteado com Ervas Aromáticas`,
      description: `Receita prática, balanceada e nutritiva preparada com os ingredientes disponíveis na sua geladeira (${dto.ingredients.slice(0, 3).join(', ')}).`,
      difficultyLevel: 'BEGINNER',
      estimatedTimeMinutes: Math.min(dto.maxTimeMinutes || 25, 25),
      ingredients: [
        { name: rawMain, quantity: '300g higienizado', isFromFridge: true },
        ...otherIngs.map((name) => ({ name, quantity: '1 xícara', isFromFridge: true })),
        { name: 'Azeite de oliva ou óleo', quantity: '2 colheres de sopa', isFromFridge: false },
        { name: 'Sal e pimenta', quantity: 'A gosto', isFromFridge: false },
        { name: 'Orégano ou ervas frescas', quantity: '1 colher de chá', isFromFridge: false },
      ],
      steps: [
        {
          order: 1,
          instruction: `Higienize ${rawMain}${otherIngs.length ? ' e os demais ingredientes' : ''} e corte em pedaços médios uniformes para cocção rápida e homogênea.`,
          estimatedTimeMinutes: 5,
        },
        {
          order: 2,
          instruction: 'Aqueça uma frigideira ou panela em fogo médio com o azeite de oliva.',
          estimatedTimeMinutes: 2,
        },
        {
          order: 3,
          instruction: `Adicione ${rawMain} e salteie por 5 a 8 minutos até amaciar e dourar levemente.`,
          estimatedTimeMinutes: 8,
        },
        {
          order: 4,
          instruction: 'Finalize com o sal, a pimenta e as ervas a gosto. Misture bem e sirva quente!',
          estimatedTimeMinutes: 3,
        },
      ],
      tags: ['rapido', 'pratico', 'geladeira'],
      nutrition: {
        calories: '230 kcal',
        protein: '6g',
        carbs: '18g',
        fat: '12g',
        fiber: '4g',
      },
      nanoTip: '💡 Dica do Mascote Nano: Devido à alta demanda na rede da IA, ativei nossa receita assistida de contingência para você não parar de cozinhar!',
    };

    return this.enforceRecipeSafetyAndIntegrity(recipe, dto, profile);
  }

  /**
   * Identifica o ingrediente-alvo real a partir da fala do usuário e da lista de ingredientes da receita.
   */
  private normalizeForMatch(text: string): string {
    return (text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private stemPtWord(word: string): string {
    if (word.endsWith('oes') && word.length > 4) return word.slice(0, -3) + 'ao';
    if (word.endsWith('aes') && word.length > 4) return word.slice(0, -3) + 'ao';
    if (word.endsWith('is') && word.length > 4) return word.slice(0, -2) + 'l';
    if (word.endsWith('s') && word.length > 3) return word.slice(0, -1);
    return word;
  }

  private extractCoreCulinaryTokens(text: string): string[] {
    const stopWords = new Set([
      'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas',
      'com', 'sem', 'para', 'por', 'ou', 'e', 'o', 'a', 'os', 'as', 'um', 'uma',
      'fresco', 'fresca', 'frescos', 'frescas', 'picado', 'picada', 'picados', 'picadas',
      'ralado', 'ralada', 'ralados', 'raladas', 'fatiado', 'fatiada', 'fatiados', 'fatiadas',
      'cozido', 'cozida', 'cozidos', 'cozidas', 'amassado', 'amassada', 'desfiado', 'desfiada',
      'cubos', 'files', 'file', 'tiras', 'rodelas', 'meio', 'cortado', 'cortada',
      'puro', 'pura', 'natural', 'caseiro', 'caseira', 'integral', 'morno', 'morna',
      'gelado', 'gelada', 'quente', 'medio', 'media', 'grande', 'pequeno', 'pequena',
      'colher', 'xicara', 'sopa', 'cha', 'gosto', 'unidade', 'unidades', 'po',
      'ei', 'oi', 'ola', 'chef', 'chefe', 'nano', 'quero', 'posso', 'preciso',
      'nao', 'tenho', 'trocar', 'substituir', 'mudar', 'tirar', 'ingrediente', 'ingredientes',
      'dessa', 'desta', 'nessa', 'nesta', 'receita',
    ]);
    return this.normalizeForMatch(text)
      .split(' ')
      .filter((w) => w.length >= 3 && !stopWords.has(w))
      .map((w) => this.stemPtWord(w));
  }

  private stripConversationalPrefix(rawInput: string): string {
    const clean = sanitizeIngredientForAi(rawInput || '');
    return (
      clean
        .replace(
          /^(?:(?:ei|oi|ola|olá|fala|opa)\b\s*)*(?:chefe?\b\s*)?(?:nano\b\s*)?/i,
          ''
        )
        .replace(/^(?:chefe?\s*nano|chefe?|nano)\b\s*/i, '')
        .replace(
          /^(?:eu\s+)?(?:não\s+tenho|nao\s+tenho|quero|gostaria\s+de|posso|preciso|como\s+fa[cç]o\s+para|como|vamos|pode)?\s*(?:trocar|substituir|mudar|tirar|adaptar|alterar)?\s*(?:\b(?:o|a|os|as|um|uma|este|esta|esse|essa)\b\s*)*(?:\b(?:ingredientes?|itens?|item)\b\s*)*(?:\b(?:de|do|da|dos|das|o|a|os|as)\b\s*)*/i,
          ''
        )
        .replace(
          /\s*(?:\b(?:por\s+outro|por\s+outra|por\s+algo|sem\s+lactose|zero\s+lactose|sem\s+gl[uú]ten|vegano|vegana|vegetal|por\s+favor|na\s+receita|da\s+receita|dessa\s+receita|nessa\s+receita)\b\s*)+$/i,
          ''
        )
        .trim() || clean
    );
  }

  /**
   * Verifica se o ingrediente pedido pertence de fato à lista de ingredientes da receita atual.
   * Retorna o nome exato do ingrediente na receita ou null se não fizer parte da receita.
   */
  public findMatchingRecipeIngredient(
    rawInput: string,
    recipeIngredients?: Array<{ name: string; quantity?: string }>
  ): string | null {
    if (!recipeIngredients || recipeIngredients.length === 0) {
      return null;
    }

    const stripped = this.stripConversationalPrefix(rawInput);
    const qNorm = this.normalizeForMatch(stripped);
    const qTokens = this.extractCoreCulinaryTokens(stripped);
    if (!qNorm || qTokens.length === 0) {
      return null;
    }

    const synonymGroups = [
      ['mandioca', 'mandioquinha', 'baroa', 'aipim', 'macaxeira'],
      ['curcuma', 'acafrao'],
      ['shoyu', 'soja', 'aminos'],
      ['salsinha', 'cebolinha', 'cheiro verde', 'coentro'],
    ];

    // Passo 1: Match exato ou frase contida com fronteira de palavra
    for (const item of recipeIngredients) {
      const iNorm = this.normalizeForMatch(item.name);
      if (!iNorm) continue;
      if (
        qNorm === iNorm ||
        new RegExp(`\\b${qNorm}\\b`, 'i').test(iNorm) ||
        new RegExp(`\\b${iNorm}\\b`, 'i').test(qNorm)
      ) {
        return item.name;
      }
    }

    // Passo 2: Todos os tokens culinários da busca estão nos tokens do ingrediente
    for (const item of recipeIngredients) {
      const iTokens = this.extractCoreCulinaryTokens(item.name);
      if (qTokens.length > 0 && qTokens.every((qt) => iTokens.includes(qt))) {
        return item.name;
      }
    }

    // Passo 3: Algum token principal (stem) coincide ou grupo de sinônimos diretos coincide
    for (const item of recipeIngredients) {
      const iNorm = this.normalizeForMatch(item.name);
      const iTokens = this.extractCoreCulinaryTokens(item.name);
      if (qTokens.some((qt) => iTokens.includes(qt))) {
        return item.name;
      }
      if (
        synonymGroups.some(
          (grp) =>
            grp.some((k) => new RegExp(`\\b${k}\\b`, 'i').test(qNorm)) &&
            grp.some((k) => new RegExp(`\\b${k}\\b`, 'i').test(iNorm))
        )
      ) {
        return item.name;
      }
    }

    return null;
  }

  /**
   * Identifica o ingrediente-alvo real a partir da fala do usuário e da lista de ingredientes da receita.
   */
  private resolveTargetIngredient(
    rawInput: string,
    recipeIngredients?: Array<{ name: string; quantity?: string }>
  ): string {
    const matched = this.findMatchingRecipeIngredient(rawInput, recipeIngredients);
    if (matched) {
      return matched;
    }
    return this.stripConversationalPrefix(rawInput) || 'Ingrediente';
  }

  /**
   * Dicionário gastronômico determinístico de contingência (Camada 1 + Fallback Resiliente).
   * Garante resposta imediata e segura mesmo quando o motor LLM estiver offline.
   */
  private generateFallbackSubstitution(
    targetIngredient: string,
    reason: string,
    recipeContext: string,
    profile?: UserProfile | null
  ): SubstitutionOutput {
    const norm = targetIngredient
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    const catalog: Array<{
      keywords: string[];
      options: SubstitutionOutput['options'];
      advice: string;
    }> = [
      {
        keywords: ['creme de leite', 'nata', 'sour cream'],
        options: [
          {
            name: 'Leite de coco culinário encorpado',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Mantém a cremosidade aveludada e adiciona nota suave tropical.',
            preparationTip: 'Adicione no final do cozimento em fogo baixo para não talhar.',
          },
          {
            name: 'Creme de castanha-de-caju (ou creme vegetal de aveia)',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Textura neutra e super cremosa, ideal para molhos salgados e estrogonofe.',
            preparationTip: 'Bata castanhas demolhadas em água morna por 2 minutos até virar um creme liso.',
          },
          {
            name: 'Iogurte natural sem lactose ou tofu soft batido',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Levemente mais fresco e proteico, ótimo para receitas frias ou finalização.',
            preparationTip: 'Incorpore fora do fogo para preservar a emulsão.',
          },
        ],
        advice: `Para "${recipeContext}", o creme de castanha ou leite de coco substitui ${targetIngredient} mantendo o molho encorpado e sem lactose.`,
      },
      {
        keywords: ['leite condensado'],
        options: [
          {
            name: 'Leite condensado vegetal (coco ou aveia)',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Ponto de calda e doçura equivalentes ao tradicional.',
            preparationTip: 'Cozinhe em fogo médio-baixo mexendo sempre por mais 2 minutos.',
          },
          {
            name: 'Leite condensado zero lactose',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Mantém a mesma estrutura e caramelização.',
            preparationTip: 'Pode ser usado diretamente na mesma medida da receita.',
          },
        ],
        advice: `Em "${recipeContext}", o leite condensado vegetal de aveia ou coco mantém o ponto ideal da receita.`,
      },
      {
        keywords: ['leite'],
        options: [
          {
            name: 'Leite vegetal de aveia ou amêndoas',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Mantém a umidade e maciez da massa sem alterar o sabor.',
            preparationTip: 'Use em temperatura ambiente para incorporar melhor aos demais ingredientes.',
          },
          {
            name: 'Leite de coco diluído (1/2 leite de coco + 1/2 água)',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Deixa massas e caldos mais úmidos e aromáticos.',
            preparationTip: 'Misture bem com água filtrada antes de adicionar à receita.',
          },
          {
            name: 'Leite sem lactose',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Resultado idêntico em sabor, cor e estrutura.',
            preparationTip: 'Pode ser usado diretamente sem alteração no tempo de preparo.',
          },
        ],
        advice: `Em "${recipeContext}", o leite de aveia é o substituto mais equilibrado para ${targetIngredient} por ter textura próxima ao leite integral.`,
      },
      {
        keywords: ['manteiga', 'margarina', 'ghee'],
        options: [
          {
            name: 'Azeite de oliva extravirgem suave',
            ratio: '3/4 da medida original (3 colheres para cada 4 de manteiga)',
            textureImpact: 'Garante maciez e umidade, excelente para massas e refogados.',
            preparationTip: 'Adicione aos poucos mexendo bem para emulsionar.',
          },
          {
            name: 'Óleo de coco sem sabor',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Boa estrutura e umidade em bolos, tortas e salteados.',
            preparationTip: 'Utilize em estado líquido para misturar facilmente.',
          },
          {
            name: 'Purê de maçã ou banana amassada (para massas doces)',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Reduz gorduras e deixa a massa úmida e macia.',
            preparationTip: 'Ideal para bolos e panquecas mais leves.',
          },
        ],
        advice: `Ao trocar ${targetIngredient} em "${recipeContext}", o azeite suave ou óleo de coco preserva a suculência e evita lactose.`,
      },
      {
        keywords: ['ovo', 'ovos', 'clara', 'gema'],
        options: [
          {
            name: 'Gel de linhaça ou chia',
            ratio: '1 colher (sopa) de semente + 3 colheres (sopa) de água por ovo',
            textureImpact: 'Ótimo poder de liga para bolos, panquecas, tortas e massas.',
            preparationTip: 'Misture a linhaça ou chia na água morna e aguarde 5 minutos até formar um gel.',
          },
          {
            name: 'Banana madura amassada ou purê de maçã',
            ratio: '1/2 banana média amassada (60g) por ovo',
            textureImpact: 'Deixa a massa úmida e macia com leve toque adocicado.',
            preparationTip: 'Adicione 1/2 colher de chá extra de fermento se a massa precisar crescer.',
          },
          {
            name: 'Aquafaba (água do cozimento do grão-de-bico)',
            ratio: '3 colheres (sopa) por ovo',
            textureImpact: 'Indicada para aeração e massas leves.',
            preparationTip: 'Bata até espumar levemente antes de incorporar.',
          },
        ],
        advice: `Em "${recipeContext}", o gel de linhaça ou chia substitui a função de liga de ${targetIngredient} na medida exata.`,
      },
      {
        keywords: ['farinha de trigo', 'trigo', 'farinha'],
        options: [
          {
            name: 'Mix de farinha de arroz + polvilho doce',
            ratio: '3/4 xícara de farinha de arroz + 1/4 xícara de polvilho doce por xícara',
            textureImpact: 'Textura leve e macia, livre de glúten e sem ressecar.',
            preparationTip: 'Misture as duas farinhas antes de incorporar aos líquidos.',
          },
          {
            name: 'Farinha de aveia sem glúten',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Adiciona fibras e estrutura macia.',
            preparationTip: 'Deixe a massa descansar por 3 minutos para a aveia hidratar.',
          },
          {
            name: 'Amido de milho (para engrossar molhos)',
            ratio: '1/2 da medida original',
            textureImpact: 'Molho aveludado e sem glúten.',
            preparationTip: 'Dissolva em um pouco de líquido frio antes de levar ao fogo.',
          },
        ],
        advice: `Para "${recipeContext}", a farinha de aveia ou o mix de farinha de arroz substitui ${targetIngredient} mantendo a estrutura.`,
      },
      {
        keywords: ['acucar', 'açúcar', 'mel'],
        options: [
          {
            name: 'Xilitol ou Eritritol culinário',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Mantém volume e doçura com baixo índice glicêmico.',
            preparationTip: 'Bata bem com os ingredientes úmidos para dissolver.',
          },
          {
            name: 'Açúcar de coco ou Mascavo',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Sabor levemente caramelizado e menor processamento.',
            preparationTip: 'Substituição direta na mesma quantidade.',
          },
          {
            name: 'Melado de cana ou Tâmaras batidas',
            ratio: '3/4 da medida original',
            textureImpact: 'Aumenta a umidade da receita.',
            preparationTip: 'Reduza 1 a 2 colheres de sopa dos outros líquidos da receita.',
          },
        ],
        advice: `Para adaptar "${recipeContext}", o xilitol ou açúcar de coco substitui ${targetIngredient} na proporção 1:1.`,
      },
      {
        keywords: ['queijo', 'mussarela', 'parmesao', 'minas', 'requeijao'],
        options: [
          {
            name: 'Queijo zero lactose (minas ou muçarela sem lactose)',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Derretimento e sabor equivalentes ao tradicional.',
            preparationTip: 'Rale ou fatie na hora para derreter melhor.',
          },
          {
            name: 'Tofu firme temperado ou ricota vegetal',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Textura macia e rica em proteína vegetal.',
            preparationTip: 'Tempere com azeite, orégano e uma pitada de sal.',
          },
          {
            name: 'Levedura nutricional (para finalização)',
            ratio: '2 colheres (sopa) para cada 50g de queijo ralado',
            textureImpact: 'Sabor amanteigado semelhante ao parmesão.',
            preparationTip: 'Polvilhe na finalização do prato ou misture ao molho.',
          },
        ],
        advice: `Em "${recipeContext}", você pode usar queijo zero lactose ou tofu temperado na mesma proporção de ${targetIngredient}.`,
      },
      {
        keywords: ['frango', 'carne', 'bife', 'patinho', 'acem', 'porco', 'bacon', 'linguica', 'calabresa', 'salmao', 'peixe'],
        options: [
          {
            name: 'Cogumelos (Paris ou Shimeji) fatiados e dourados',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Textura suculenta e sabor umami marcante.',
            preparationTip: 'Salteie em fogo alto com um fio de azeite por 4 minutos sem mexer no início.',
          },
          {
            name: 'Grão-de-bico cozido ou Tofu firme em cubos grelhados',
            ratio: '1:1 em peso ou volume',
            textureImpact: 'Fonte proteica firme que absorve muito bem o tempero da receita.',
            preparationTip: 'Doure na frigideira com alho, azeite e páprica antes de juntar ao prato.',
          },
          {
            name: 'Palmito pupunha ou Berinjela em cubos selados',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Textura macia e leve que harmoniza com molhos e grelhados.',
            preparationTip: 'Grelhe rapidamente com ervas e limão.',
          },
        ],
        advice: `Em "${recipeContext}", cogumelos dourados ou tofu firme grelhado substituem ${targetIngredient} mantendo proteína e suculência.`,
      },
      {
        keywords: ['mandioquinha', 'mandioca', 'inhame', 'batata', 'abobora', 'abobrinha', 'berinjela', 'cenoura', 'palmito'],
        options: [
          {
            name: 'Batata-doce ou Inhame cozido',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Textura cremosa e aveludada, ideal para purês, sopas e assados.',
            preparationTip: 'Cozinhe até amaciar bem e amasse ainda quente com um fio de azeite.',
          },
          {
            name: 'Abóbora cabotiá ou Cenoura cozida',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Leve, nutritiva e com excelente consistência.',
            preparationTip: 'Cozinhe no vapor ou com pouca água para não soltar excesso de líquido.',
          },
          {
            name: 'Couve-flor cozida no vapor (opção baixo carboidrato)',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Textura leve e suave com menos calorias.',
            preparationTip: 'Processe ou amasse bem com alho assado e azeite.',
          },
        ],
        advice: `Para "${recipeContext}", a batata-doce ou abóbora cabotiá substitui ${targetIngredient} na mesma medida de 1:1.`,
      },
      {
        keywords: ['azeite', 'oleo', 'dende'],
        options: [
          {
            name: 'Óleo de abacate ou óleo de coco sem sabor',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Mantém a suculência e resiste bem a altas temperaturas.',
            preparationTip: 'Aqueça levemente na frigideira antes de grelhar ou refogar.',
          },
          {
            name: 'Manteiga ghee (ou manteiga vegetal sem lactose)',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Adiciona aroma amanteigado e dourado uniforme.',
            preparationTip: 'Derreta em fogo médio para não queimar.',
          },
          {
            name: 'Caldo de legumes morno (para refogar sem gordura)',
            ratio: '2 colheres (sopa) aos poucos',
            textureImpact: 'Preparo super leve com menos calorias.',
            preparationTip: 'Pingue o caldo na panela quente conforme os ingredientes dourarem.',
          },
        ],
        advice: `Em "${recipeContext}", o óleo de abacate ou óleo de coco substitui ${targetIngredient} mantendo o ponto de cocção.`,
      },
      {
        keywords: ['alho', 'cebola', 'limao', 'gengibre', 'curcuma', 'acafrao', 'paprica', 'coentro', 'salsinha', 'ervas', 'pimenta', 'sal', 'shoyu', 'aminos', 'caldo', 'tomate', 'pimentao', 'pepino'],
        options: [
          {
            name: 'Alho-poró fatiado e ervas frescas (salsinha, tomilho e cebolinha)',
            ratio: '1:1 (mesma proporção)',
            textureImpact: 'Aroma suave, digestivo e excelente para dietas Baixo FODMAP.',
            preparationTip: 'Refogue rapidamente apenas a parte verde ou as ervas frescas no início.',
          },
          {
            name: 'Suco de laranja com toque de vinagre de maçã (ou raspas cítricas)',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Equilibra a acidez e realça o sabor natural dos ingredientes.',
            preparationTip: 'Adicione na marinada ou na finalização do prato.',
          },
          {
            name: 'Cúrcuma com páprica doce e pitada de cominho',
            ratio: '1 colher (chá)',
            textureImpact: 'Cor dourada vibrante e perfil aromático equilibrado.',
            preparationTip: 'Adicione junto ao fio de azeite para liberar os compostos aromáticos.',
          },
        ],
        advice: `Em "${recipeContext}", ervas frescas ou alho-poró substituem ${targetIngredient} preservando o aroma sem pesar na digestão.`,
      },
      {
        keywords: ['arroz', 'quinoa', 'aveia', 'feijao', 'grao-de-bico', 'grao de bico', 'lentilha', 'granola', 'macarrao', 'pao'],
        options: [
          {
            name: 'Quinoa em grãos cozida ou Arroz integral',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Textura soltinha, alto teor de fibras e aminoácidos completos.',
            preparationTip: 'Cozinhe com o dobro de água e temperos naturais por 15 minutos.',
          },
          {
            name: 'Lentilha cozida ao dente ou Ervilha fresca',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Macia, proteica e de cozimento rápido.',
            preparationTip: 'Escorra bem após cozinhar para manter a textura firme.',
          },
          {
            name: 'Flocos de amaranto ou Castanhas picadas tostadas (para crocância)',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Mantém a crocância sem glúten e sem açúcar.',
            preparationTip: 'Toste rapidamente na frigideira seca por 2 minutos.',
          },
        ],
        advice: `Para "${recipeContext}", a quinoa ou lentilha substitui ${targetIngredient} na proporção exata de 1:1.`,
      },
      {
        keywords: ['banana', 'morango', 'frutas', 'manga', 'abacate', 'acai', 'cacau', 'chocolate', 'amendoim', 'amendoas', 'castanha', 'chia', 'linhaca', 'girassol', 'gergelim', 'coco'],
        options: [
          {
            name: 'Manga madura em cubos ou Mamão congelado',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Garante cremosidade natural e doçura equilibrada.',
            preparationTip: 'Use bem gelado para manter a consistência firme.',
          },
          {
            name: 'Pasta de castanha-de-caju ou Tahine (pasta de gergelim)',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Gordura boa, textura aveludada e alto valor nutricional.',
            preparationTip: 'Misture bem antes de incorporar ao preparo.',
          },
          {
            name: 'Sementes de linhaça dourada ou abóbora tostada',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Rico em ômega-3, fibras e crocância natural.',
            preparationTip: 'Polvilhe na finalização ou bata junto à base.',
          },
        ],
        advice: `Em "${recipeContext}", esta alternativa substitui ${targetIngredient} na medida 1:1 mantendo cremosidade e nutrientes.`,
      },
    ];

    const matched = catalog.find((entry) =>
      entry.keywords.some((kw) => norm.includes(kw))
    );

    if (matched) {
      return {
        targetIngredient,
        foundInRecipe: true,
        options: matched.options,
        nanoAdvice: matched.advice,
        spokenSummary: this.buildSpokenSubstitutionSummary(targetIngredient, matched.options, recipeContext),
      };
    }

    // Fallback inteligente genérico para qualquer tempero, legume ou ingrediente específico
    const genericOptions = [
      {
        name: `Substituto equivalente para ${targetIngredient} (versão leve/vegetal)`,
        ratio: '1:1 (mesma proporção da receita)',
        textureImpact: 'Mantém o equilíbrio de volume e umidade da receita original.',
        preparationTip: `Incorpore na mesma etapa indicada para ${targetIngredient}.`,
      },
      {
        name: 'Base neutra compatível (aveia, azeite, batata-doce ou tofu conforme o prato)',
        ratio: '1:1 (mesma medida)',
        textureImpact: 'Absorve os aromas do prato sem alterar a estrutura.',
        preparationTip: 'Adicione gradualmente ajustando o tempero ao seu gosto.',
      },
      {
        name: 'Omitir o ingrediente e realçar ervas frescas com azeite',
        ratio: 'A gosto',
        textureImpact: 'Preserva o preparo principal com aroma natural.',
        preparationTip: 'Finalize com azeite extravirgem e ervas aromáticas.',
      },
    ];

    return {
      targetIngredient,
      foundInRecipe: true,
      options: genericOptions,
      nanoAdvice: `Analisei a receita "${recipeContext}": você pode substituir "${targetIngredient}" na proporção 1:1 sem comprometer o resultado.`,
      spokenSummary: this.buildSpokenSubstitutionSummary(targetIngredient, genericOptions, recipeContext),
    };
  }

  public buildSpokenSubstitutionSummary(
    targetIngredient: string,
    options: Array<{ name: string }>,
    recipeContext?: string
  ): string {
    if (!options || options.length === 0) {
      return `Não encontrei opções para ${targetIngredient}.`;
    }
    const optionPhrases = options
      .map((opt, idx) => `Opção ${idx + 1}, ${opt.name}`)
      .join('. ');
    return `Para substituir ${targetIngredient}, encontrei ${options.length} ${
      options.length === 1 ? 'opção' : 'opções'
    }: ${optionPhrases}. Já apliquei a opção 1 na receita. Diga opção 2 ou 3 para mudar, ou diga fechar quando terminar.`;
  }

  /**
   * Motor de Substituições Inclusivas: Sugere substitutos saudáveis e práticos para ingredientes alergênicos
   * ou indisponíveis, considerando a receita atual como contexto.
   */
  async substituteIngredient(
    dto: SubstituteIngredientDTO,
    profile?: UserProfile | null
  ): Promise<SubstitutionOutput> {
    const start = Date.now();
    const userContext = this.buildUserContext(profile);
    const context = sanitizeIngredientForAi(dto.recipeContext) || 'esta receita';
    const cleanRawTarget = this.stripConversationalPrefix(dto.targetIngredient);
    const hasRecipeList = Boolean(dto.recipeIngredients && dto.recipeIngredients.length > 0);
    const matchedInRecipe = this.findMatchingRecipeIngredient(dto.targetIngredient, dto.recipeIngredients);

    // Se o usuário está em uma receita e pediu um ingrediente que NÃO existe nela
    if (hasRecipeList && !matchedInRecipe) {
      return {
        targetIngredient: cleanRawTarget,
        foundInRecipe: false,
        options: [],
        nanoAdvice: `A receita "${context}" não leva "${cleanRawTarget}". Escolha ou fale um dos ingredientes da receita abaixo para substituir.`,
        spokenSummary: `A receita de ${context} não leva ${cleanRawTarget}. Escolha ou diga o nome de um dos ingredientes da receita para trocar.`,
      };
    }

    const resolvedTarget = matchedInRecipe || cleanRawTarget || 'Ingrediente';
    const reason = sanitizeIngredientForAi(dto.reason);
    const ingredientsListText =
      dto.recipeIngredients && dto.recipeIngredients.length > 0
        ? dto.recipeIngredients.map((i) => `- ${i.quantity ? `${i.quantity} de ` : ''}${i.name}`).join('\n')
        : 'Não informada detalhadamente';

    const prompt = `
Você é o Chef Nano (Mascote Nano do Tempera), especialista em gastronomia inclusiva, ciência dos alimentos e adaptações culinárias.
O usuário está visualizando a receita "${context}" e pediu ajuda (por voz ou texto) para trocar um ingrediente!

Pedido / Ingrediente alvo identificado: "${resolvedTarget}" (fala original: "${sanitizeIngredientForAi(dto.targetIngredient)}")
Motivo ou preferência: "${reason}"
Receita atual: "${context}"
Ingredientes da receita atual:
${ingredientsListText}

Perfil do Usuário:
${userContext}

Diretrizes Obrigatórias de Precisão:
1. Identifique a função culinária do ingrediente "${resolvedTarget}" dentro da receita "${context}" (ex: liga, umidade, aeração, cremosidade, proteína ou sabor).
2. Forneça até 3 alternativas viáveis e acessíveis no mercado brasileiro, indicando a proporção de substituição exata (ex: 1:1, ou 1 colher de sopa de chia hidratada por ovo).
3. Detalhe o impacto na textura e uma dica rápida de preparo.
4. No campo "nanoAdvice", responda de forma direta, objetiva (máximo 2 frases curtas) e SEM usar emojis.
5. No campo "spokenSummary", gere um resumo falado em português, natural, fluido e SEM emojis, citando brevemente as opções (ex: "Para substituir ${resolvedTarget}, encontrei 3 opções: Opção 1, ...; Opção 2, ...; Opção 3, .... Já apliquei a opção 1 na sua receita.").
6. NUNCA sugira ingredientes que violem as alergias ou restrições severas do usuário.
`;

    const abortController = new AbortController();
    let timeoutId: NodeJS.Timeout | null = null;

    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          abortController.abort();
          reject(new Error('AI substituteIngredient timed out after 4s'));
        }, 4000);
      });

      const generatePromise = generateObject({
        model: getAiModel(),
        schema: substitutionOutputSchema,
        prompt,
        maxOutputTokens: 500,
        temperature: 0.2,
        maxRetries: 0,
        abortSignal: abortController.signal,
      });

      const { object } = await Promise.race([generatePromise, timeoutPromise]);

      metricsCollector.recordAiOperation(env.AI_PROVIDER, 'substitute', 'success', Date.now() - start);
      return {
        ...object,
        targetIngredient: object.targetIngredient || resolvedTarget,
        foundInRecipe: true,
        spokenSummary:
          object.spokenSummary ||
          this.buildSpokenSubstitutionSummary(
            object.targetIngredient || resolvedTarget,
            object.options || [],
            context
          ),
      };
    } catch (err: any) {
      if (err instanceof AppError) {
        throw err;
      }
      metricsCollector.recordAiOperation(env.AI_PROVIDER, 'substitute', 'error', Date.now() - start);
      console.error('❌ Erro no serviço de IA (Substituição):', err?.message || err);

      if (dto.allowFallback !== false) {
        console.warn('⚠️ Ativando dicionário gastronômico resiliente (Fallback de Substituição) para:', resolvedTarget);
        return this.generateFallbackSubstitution(resolvedTarget, reason, context, profile);
      }

      throw new AppError(
        503,
        ErrorCode.AI_SERVICE_UNAVAILABLE,
        'O serviço de substituição inteligente está temporariamente indisponível.'
      );
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    }
  }

  /**
   * Dica do Mascote Nano: Explicação didática e simplificada para iniciantes na cozinha.
   */
  async getNanoTip(dto: NanoTipDTO, profile?: UserProfile | null): Promise<NanoTipOutput> {
    const start = Date.now();
    const userContext = this.buildUserContext(profile);
    const topic = sanitizeIngredientForAi(dto.topic);

    const prompt = `
Você é o Mascote Nano do Tempera! Um robozinho chef super amigável, didático, acolhedor e atencioso.
Responda à dúvida culinária do usuário de forma clara, precisa e prática.

Dúvida ou tema: "${topic}"

Perfil do Usuário:
${userContext}

Diretrizes de Segurança e Precisão Culinária:
1. Priorize a segurança: inclua avisos preventivos explícitos se envolver fogo alto, óleo quente, facas afiadas ou contaminação cruzada.
2. Forneça indicadores sensoriais claros (visuais, olfativos ou táteis) para identificar o ponto correto.
3. Adapte a linguagem ao nível de habilidade culinária do usuário.
`;

    try {
      const { object } = await generateObject({
        model: getAiModel(),
        schema: nanoTipOutputSchema,
        prompt,
        maxOutputTokens: 500,
        temperature: 0.2,
      });

      metricsCollector.recordAiOperation(env.AI_PROVIDER, 'tips', 'success', Date.now() - start);
      return object;
    } catch (err: any) {
      metricsCollector.recordAiOperation(env.AI_PROVIDER, 'tips', 'error', Date.now() - start);
      console.error('❌ Erro no serviço de IA (Dica do Nano):', err);
      throw new AppError(
        503,
        ErrorCode.AI_SERVICE_UNAVAILABLE,
        'O Mascote Nano está ocupado na cozinha no momento. Tente novamente em instantes.'
      );
    }
  }

  private getUserAiRecipesCollection(uid: string) {
    return getDb().collection('users').doc(uid).collection('ai_recipes');
  }

  /**
   * Salva uma receita gerada por IA no histórico do usuário no Firestore.
   */
  async saveAiRecipe(
    uid: string,
    recipe: GeneratedRecipeOutput,
    extra?: { promptIngredients?: string[]; mealType?: string }
  ): Promise<SavedAiRecipe> {
    const id = randomUUID();
    const now = new Date().toISOString();
    const saved: SavedAiRecipe = {
      ...recipe,
      id,
      promptIngredients: extra?.promptIngredients || [],
      mealType: extra?.mealType || 'refeição rápida',
      refinements: [],
      createdBy: uid,
      createdAt: now,
      updatedAt: now,
    };
    await this.getUserAiRecipesCollection(uid).doc(id).set(saved);

    // Salva também na coleção global 'recipes' para que possa ser aberta em RecipeDetail, CookingMode, etc.
    try {
      const publicRecipe: Recipe = {
        id,
        title: saved.title,
        titleLower: saved.title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
        description: saved.description || 'Receita personalizada criada pelo Chef Nano com IA.',
        ingredients: (saved.ingredients || []).map((i) => ({
          name: i.name,
          quantity: i.quantity || 'A gosto',
        })),
        steps: (saved.steps || []).map((s, idx) => ({
          order: idx + 1,
          instruction: s.instruction,
          estimatedTimeMinutes: s.estimatedTimeMinutes || 5,
        })),
        tags: saved.tags || ['IA Tempera', 'Geladeira Inteligente'],
        allergens: [],
        textureTags: [],
        difficultyLevel: (saved.difficultyLevel as any) || CulinaryLiteracyLevel.BEGINNER,
        estimatedTimeMinutes: saved.estimatedTimeMinutes || 20,
        servings: 2,
        imageUrl: (saved as any).imageUrl || null,
        images: (saved as any).images || [],
        videoUrl: (saved as any).videoUrl || null,
        videos: [],
        nutrition: saved.nutrition,
        isOfficial: false,
        authorName: 'Chef Nano (IA)',
        createdBy: uid,
        createdAt: now,
        updatedAt: now,
      };
      await getDb().collection('recipes').doc(id).set(publicRecipe);
    } catch (e) {
      console.warn('⚠️ Falha ao salvar receita de IA na coleção global recipes:', e);
    }

    return saved;
  }

  /**
   * Lista as receitas de IA salvas pelo usuário, ordenadas pelas mais recentes.
   */
  async listAiRecipes(uid: string): Promise<SavedAiRecipe[]> {
    try {
      const snapshot = await this.getUserAiRecipesCollection(uid).orderBy('createdAt', 'desc').get();
      return snapshot.docs.map((doc) => doc.data() as SavedAiRecipe);
    } catch (err: any) {
      // Fallback sem orderBy se índice não estiver criado
      const snapshot = await this.getUserAiRecipesCollection(uid).get();
      const items = snapshot.docs.map((doc) => doc.data() as SavedAiRecipe);
      return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
  }

  /**
   * Obtém uma receita de IA salva pelo ID.
   */
  async getAiRecipeById(uid: string, id: string): Promise<SavedAiRecipe> {
    const doc = await this.getUserAiRecipesCollection(uid).doc(id).get();
    if (!doc.exists) {
      throw AppError.notFound('Receita gerada por IA não encontrada no histórico.', ErrorCode.NOT_FOUND);
    }
    return doc.data() as SavedAiRecipe;
  }

  /**
   * Deleta uma receita do histórico do usuário.
   */
  async deleteAiRecipe(uid: string, id: string): Promise<{ success: boolean }> {
    const doc = await this.getUserAiRecipesCollection(uid).doc(id).get();
    if (!doc.exists) {
      throw AppError.notFound('Receita não encontrada.', ErrorCode.NOT_FOUND);
    }
    await doc.ref.delete();
    try {
      await getDb().collection('recipes').doc(id).delete();
    } catch {}
    return { success: true };
  }

  /**
   * Refina / customiza uma receita já existente gerada por IA a partir de uma instrução do usuário.
   */
  async refineAiRecipe(
    uid: string,
    id: string,
    dto: RefineAiRecipeDTO,
    profile?: UserProfile | null
  ): Promise<SavedAiRecipe> {
    const existing = await this.getAiRecipeById(uid, id);
    const start = Date.now();
    const userContext = this.buildUserContext(profile);

    const currentIngredients = existing.ingredients
      .map((i) => `- ${i.quantity} de ${i.name} (${i.isFromFridge ? 'da geladeira' : 'básico'})`)
      .join('\n');
    const currentSteps = existing.steps
      .map((s, idx) => `${s.order > 0 ? s.order : idx + 1}. ${s.instruction} (${s.estimatedTimeMinutes || 5} min)`)
      .join('\n');

    const prompt = `
Você é o Mascote Nano, robô chef assistente do aplicativo Tempera!
O usuário possui a receita a seguir salva no histórico e solicitou uma customização / alteração:

Receita Atual:
Título: ${existing.title}
Descrição: ${existing.description}
Tempo estimado: ${existing.estimatedTimeMinutes} min | Dificuldade: ${existing.difficultyLevel}
Ingredientes:
${currentIngredients}
Modo de Preparo:
${currentSteps}

Solicitação de Alteração do Usuário:
"${dto.instruction}"

Perfil e Restrições do Usuário:
${userContext}

Diretrizes Obrigatórias de Refinamento:
1. Adapte os ingredientes e os passos rigorosamente segundo a instrução de alteração do usuário (ex: trocar itens, deixar mais cremoso, picante, fit, vegano ou rápido).
2. NUNCA viole as restrições e alergias severas cadastradas no perfil do usuário.
3. Mantenha os tempos e passos ordenados de forma coerente.
4. No campo "nanoTip", inclua uma mensagem amigável explicando com emojis a mudança realizada!
`;

    const abortController = new AbortController();
    let timeoutId: NodeJS.Timeout | null = null;

    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          abortController.abort();
          reject(new Error('AI refine timed out after 40s'));
        }, 40000);
      });

      const generatePromise = generateObject({
        model: getAiModel(),
        schema: generatedRecipeOutputSchema,
        prompt,
        maxOutputTokens: 1200,
        temperature: 0.2,
        abortSignal: abortController.signal,
      });

      const { object } = await Promise.race([generatePromise, timeoutPromise]);
      const safeRecipe = this.enforceRecipeSafetyAndIntegrity(object, undefined, profile);

      const now = new Date().toISOString();
      const updated: SavedAiRecipe = {
        ...safeRecipe,
        id: existing.id,
        promptIngredients: existing.promptIngredients,
        mealType: existing.mealType,
        createdBy: existing.createdBy,
        createdAt: existing.createdAt,
        updatedAt: now,
        refinements: [
          ...(existing.refinements || []),
          { instruction: dto.instruction, refinedAt: now },
        ],
      };

      await this.getUserAiRecipesCollection(uid).doc(id).set(updated);
      try {
        await getDb().collection('recipes').doc(id).set({
          title: updated.title,
          titleLower: updated.title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
          description: updated.description,
          ingredients: (updated.ingredients || []).map((i) => ({
            name: i.name,
            quantity: i.quantity || 'A gosto',
          })),
          steps: (updated.steps || []).map((s, idx) => ({
            order: idx + 1,
            instruction: s.instruction,
            estimatedTimeMinutes: s.estimatedTimeMinutes || 5,
          })),
          nutrition: updated.nutrition,
          updatedAt: now,
        }, { merge: true });
      } catch {}

      metricsCollector.recordAiOperation(env.AI_PROVIDER, 'refine', 'success', Date.now() - start);
      return updated;
    } catch (err: any) {
      if (err instanceof AppError) {
        throw err;
      }
      metricsCollector.recordAiOperation(env.AI_PROVIDER, 'refine', 'error', Date.now() - start);
      console.error('❌ Erro no serviço de IA (Refinamento):', err?.message || err);

      if (dto.allowFallback !== false) {
        const now = new Date().toISOString();
        const updated: SavedAiRecipe = {
          ...existing,
          title: `${existing.title} (Adaptada)`,
          nanoTip: `✨ Ajuste do Nano: Seu pedido "${dto.instruction}" foi anotado! Faça a adaptação manual no preparo enquanto nossos servidores processam novas receitas.`,
          updatedAt: now,
          refinements: [
            ...(existing.refinements || []),
            { instruction: dto.instruction, refinedAt: now },
          ],
        };
        await this.getUserAiRecipesCollection(uid).doc(id).set(updated);
        return updated;
      }

      throw new AppError(
        503,
        ErrorCode.AI_SERVICE_UNAVAILABLE,
        'Não foi possível customizar a receita com IA no momento. Tente novamente em instantes.'
      );
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    }
  }
}

export const aiService = new AiService();
