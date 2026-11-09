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
   * 4. Garante indexação sequencial rigorosa dos passos (0, 1, 2, ...).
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
          order: 0,
          instruction: `Higienize e prepare os ingredientes (${ings}), cortando em porções médias e uniformes.`,
          estimatedTimeMinutes: 5,
        },
        {
          order: 1,
          instruction: `Aqueça uma panela ou frigideira em fogo médio com um fio de azeite e cozinhe os ingredientes até ficarem dourados e no ponto ideal.`,
          estimatedTimeMinutes: Math.max(5, Math.floor((recipe.estimatedTimeMinutes || 20) / 2)),
        },
        {
          order: 2,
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

    // 5. Normalizar e ordenar sequencialmente os passos de preparo
    recipe.steps.forEach((step, idx) => {
      step.order = idx;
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
          order: recipe.steps.length,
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
          order: 0,
          instruction: `Higienize ${rawMain}${otherIngs.length ? ' e os demais ingredientes' : ''} e corte em pedaços médios uniformes para cocção rápida e homogênea.`,
          estimatedTimeMinutes: 5,
        },
        {
          order: 1,
          instruction: 'Aqueça uma frigideira ou panela em fogo médio com o azeite de oliva.',
          estimatedTimeMinutes: 2,
        },
        {
          order: 2,
          instruction: `Adicione ${rawMain} e salteie por 5 a 8 minutos até amaciar e dourar levemente.`,
          estimatedTimeMinutes: 8,
        },
        {
          order: 3,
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
  private resolveTargetIngredient(
    rawInput: string,
    recipeIngredients?: Array<{ name: string; quantity?: string }>
  ): string {
    const clean = sanitizeIngredientForAi(rawInput || '');
    if (!clean) return 'Ingrediente';

    const normInput = clean
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    // Se a receita enviou a lista de ingredientes, tenta casar com um ingrediente exato da receita
    if (recipeIngredients && recipeIngredients.length > 0) {
      for (const item of recipeIngredients) {
        const itemNorm = (item.name || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .trim();
        if (!itemNorm) continue;
        // Verifica se o nome do ingrediente (ou sua palavra principal >= 3 letras) está contido na fala do usuário
        if (normInput.includes(itemNorm) || itemNorm.includes(normInput)) {
          return item.name;
        }
        const mainWords = itemNorm.split(/\s+/).filter((w) => w.length >= 3 && !['com', 'sem', 'para', 'tipo', 'em', 'de', 'do', 'da'].includes(w));
        if (mainWords.some((w) => new RegExp(`\\b${w}`, 'i').test(normInput))) {
          return item.name;
        }
      }
    }

    // Remove prefixos conversacionais comuns ("ei chef nano quero trocar o...", "substituir a...")
    const stripped = clean
      .replace(/^(ei\s+|oi\s+|ola\s+)?(chef\s+nano\s*,?\s*)?(eu\s+)?(quero|gostaria\s+de|posso|como|preciso)?\s*(trocar|substituir|mudar|tirar)\s+(o|a|os|as|um|uma)?\s*/i, '')
      .replace(/\s+(por\s+outro|por\s+algo|na\s+receita|nessa\s+receita).*$/i, '')
      .trim();

    return stripped || clean;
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
        advice: `💡 O Chef Nano analisou "${recipeContext}": para substituir ${targetIngredient}, o creme de castanha ou leite de coco mantém o molho encorpado sem lactose!`,
      },
      {
        keywords: ['leite condensado'],
        options: [
          {
            name: 'Leite condensado vegetal (coco ou aveia)',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Ponto de brigadeiro e doçura idênticos ao tradicional.',
            preparationTip: 'Cozinhe em fogo médio-baixo mexendo sempre por mais 2 minutinhos.',
          },
          {
            name: 'Leite condensado zero lactose',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Mantém a mesma estrutura e caramelização.',
            preparationTip: 'Atenção: já possui coloração levemente dourada devido à enzima lactase.',
          },
        ],
        advice: `💡 Dica do Chef Nano para "${recipeContext}": o leite condensado de aveia ou coco dá ponto perfeito de colher!`,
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
            textureImpact: 'Deixa bolos e caldos mais úmidos e aromáticos.',
            preparationTip: 'Misture bem com água filtrada morna antes de adicionar à receita.',
          },
          {
            name: 'Leite sem lactose',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Resultado idêntico em sabor, cor e estrutura.',
            preparationTip: 'Pode ser usado diretamente sem nenhuma alteração no tempo de forno.',
          },
        ],
        advice: `💡 O Chef Nano recomenda: em "${recipeContext}", o leite de aveia é o substituto mais versátil para ${targetIngredient} porque tem corpo parecido com o leite integral!`,
      },
      {
        keywords: ['manteiga', 'margarina', 'ghee'],
        options: [
          {
            name: 'Azeite de oliva extravirgem suave',
            ratio: '3/4 da medida original (ex: 3 colheres para cada 4 de manteiga)',
            textureImpact: 'Garante maciez e umidade prolongada, excelente para massas e refogados.',
            preparationTip: 'Adicione aos poucos mexendo bem para emulsionar.',
          },
          {
            name: 'Óleo de coco sem sabor',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Estrutura firme em temperatura fria e ótima umidade em bolos e tortas.',
            preparationTip: 'Utilize em estado líquido (levemente amornado) para misturar na massa.',
          },
          {
            name: 'Purê de maçã ou banana amassada (para doces/bolos)',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Reduz calorias e deixa a massa úmida e fofinha.',
            preparationTip: 'Ideal quando você quer uma versão mais leve e rica em fibras.',
          },
        ],
        advice: `💡 Dica do Chef Nano: ao trocar ${targetIngredient} em "${recipeContext}", o azeite suave ou óleo de coco mantém a suculência sem lactose!`,
      },
      {
        keywords: ['ovo', 'ovos', 'clara', 'gema'],
        options: [
          {
            name: 'Gel de linhaça ou chia ("ovo vegano")',
            ratio: '1 colher de sopa de semente + 3 colheres de sopa de água por ovo',
            textureImpact: 'Excelente poder de liga para bolos, panquecas, tortas e hambúrgueres.',
            preparationTip: 'Misture a linhaça triturada ou chia na água morna e aguarde 5 minutos até formar um gel.',
          },
          {
            name: 'Banana madura amassada ou purê de maçã',
            ratio: '1/2 banana média amassada (60g) para cada ovo',
            textureImpact: 'Deixa a massa úmida e macia, com leve toque adocicado.',
            preparationTip: 'Adicione 1/2 colher de chá extra de fermento se a massa precisar crescer bastante.',
          },
          {
            name: 'Aquafaba (água do cozimento do grão-de-bico)',
            ratio: '3 colheres de sopa de aquafaba para cada ovo (ou 2 para cada clara)',
            textureImpact: 'Perfeita para aeração, mousses, suspiros e massas leves.',
            preparationTip: 'Bata até espumar levemente antes de incorporar à receita.',
          },
        ],
        advice: `💡 O Chef Nano explica: em "${recipeContext}", o ovo atua na estrutura e liga. O gel de chia/linhaça cumpre esse papel com perfeição!`,
      },
      {
        keywords: ['farinha de trigo', 'trigo', 'farinha'],
        options: [
          {
            name: 'Mix de farinha de arroz + polvilho doce',
            ratio: '3/4 xícara de farinha de arroz + 1/4 xícara de polvilho doce para cada xícara',
            textureImpact: 'Textura leve e macia, sem glúten e sem deixar a receita seca.',
            preparationTip: 'Peneire as duas farinhas juntas para aerar bem a massa.',
          },
          {
            name: 'Farinha de aveia sem glúten',
            ratio: '1:1 (mesma medida em volume)',
            textureImpact: 'Adiciona fibras, saciedade e textura aconchegante.',
            preparationTip: 'Deixe a massa descansar por 3 minutos para a aveia absorver os líquidos.',
          },
          {
            name: 'Amido de milho (Maizena) — para engrossar molhos',
            ratio: '1/2 da medida de trigo (1 colher de sopa para cada 2 de trigo)',
            textureImpact: 'Molho brilhante, aveludado e 100% livre de glúten.',
            preparationTip: 'Dissolva sempre em um pouquinho de líquido frio antes de levar ao fogo.',
          },
        ],
        advice: `💡 Dica do Chef Nano para "${recipeContext}": combinando farinha de arroz com um toque de polvilho ou aveia, você substitui ${targetIngredient} mantendo a maciez!`,
      },
      {
        keywords: ['acucar', 'açúcar'],
        options: [
          {
            name: 'Xilitol ou Eritritol (adoçante culinário)',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Mantém o volume e a doçura com baixo índice glicêmico.',
            preparationTip: 'Bata bem com os ingredientes úmidos para dissolver completamente.',
          },
          {
            name: 'Açúcar de coco ou Mascavo',
            ratio: '1:1 (mesma medida)',
            textureImpact: 'Adiciona notas de caramelo e cor mais dourada.',
            preparationTip: 'Ótimo para bolos, cookies e molhos agridoces.',
          },
          {
            name: 'Melado de cana ou Mel',
            ratio: '3/4 de xícara para cada xícara de açúcar',
            textureImpact: 'Aumenta a umidade da receita.',
            preparationTip: 'Reduza levemente (cerca de 2 colheres de sopa) os outros líquidos da receita.',
          },
        ],
        advice: `💡 O Chef Nano sugere: para adaptar "${recipeContext}" reduzindo o índice glicêmico, o xilitol na proporção 1:1 é super fácil de usar!`,
      },
      {
        keywords: ['queijo', 'mussarela', 'parmesao', 'minas', 'requeijao'],
        options: [
          {
            name: 'Queijo sem lactose (minas ou muçarela zero lactose)',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Derretimento e sabor idênticos ao tradicional.',
            preparationTip: 'Rale na hora para derreter de maneira mais uniforme.',
          },
          {
            name: 'Tofu firme temperado ou ricota de amêndoas',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Textura macia e rica em proteínas vegetais.',
            preparationTip: 'Tempere com azeite, orégano, pitada de sal e levedura nutricional.',
          },
          {
            name: 'Levedura nutricional (Nutritional Yeast) — para finalizar',
            ratio: '2 colheres de sopa para cada 50g de queijo ralado',
            textureImpact: 'Sabor umami amanteigado parecido com parmesão.',
            preparationTip: 'Polvilhe na finalização do prato ou misture ao molho.',
          },
        ],
        advice: `💡 O Chef Nano recomenda para "${recipeContext}": você pode usar tanto uma versão zero lactose quanto tofu temperado com orégano e azeite!`,
      },
      {
        keywords: ['frango', 'carne', 'bife', 'patinho', 'acem', 'porco', 'bacon', 'linguica', 'calabresa'],
        options: [
          {
            name: 'Grão-de-bico cozido ou Lentilha firme',
            ratio: '1:1 em peso ou volume',
            textureImpact: 'Excelente fonte de proteína vegetal com textura firme que absorve bem o tempero.',
            preparationTip: 'Doure no azeite com páprica defumada e alho antes de juntar ao prato.',
          },
          {
            name: 'Cogumelos (Paris, Shimeji ou Portobello) fatiados',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Textura suculenta e carnuda com muito sabor umami.',
            preparationTip: 'Salteie em fogo alto sem mexer nos primeiros 2 minutos para dourar sem soltar água.',
          },
          {
            name: 'Tofu firme em cubos dourados (ou Proteína de Soja Texturizada)',
            ratio: '1:1 (mesma quantidade)',
            textureImpact: 'Substitui perfeitamente cubos ou tiras em refogados e estrogonofe.',
            preparationTip: 'Pressione o tofu com papel-toalha e sele na frigideira com shoyu e páprica.',
          },
        ],
        advice: `💡 Dica do Chef Nano: em "${recipeContext}", cogumelos dourados ou grão-de-bico com páprica defumada entregam muita suculência no lugar de ${targetIngredient}!`,
      },
    ];

    const matched = catalog.find((entry) =>
      entry.keywords.some((kw) => norm.includes(kw))
    );

    if (matched) {
      return {
        targetIngredient,
        options: matched.options,
        nanoAdvice: matched.advice,
      };
    }

    // Fallback inteligente genérico para qualquer tempero, legume ou ingrediente específico
    return {
      targetIngredient,
      options: [
        {
          name: `Versão adaptada ou similar suave a ${targetIngredient}`,
          ratio: '1:1 (mesma proporção da receita)',
          textureImpact: 'Mantém o equilíbrio de volume e umidade da receita original.',
          preparationTip: `Incorpore no mesmo passo indicado para ${targetIngredient}, provando o tempero ao final.`,
        },
        {
          name: 'Legume ou base neutra da estação (ex: abobrinha, batata-doce ou chuchu)',
          ratio: '1:1 em cubos ou ralado',
          textureImpact: 'Absorve os aromas do prato sem sobrepor os demais sabores.',
          preparationTip: 'Cozinhe até ficar macio ao espetar com o garfo.',
        },
        {
          name: 'Omitir o item e reforçar ervas aromáticas (orégano, salsinha e azeite)',
          ratio: 'A gosto',
          textureImpact: 'Preserva a estrutura principal do prato com aroma fresco.',
          preparationTip: 'Finalize com um fio de azeite extravirgem para realçar os sabores.',
        },
      ],
      nanoAdvice: `💡 O Chef Nano analisou a receita "${recipeContext}": você pode substituir "${targetIngredient}" na proporção 1:1 (motivo: ${reason || 'adaptação culinária'}) sem comprometer o preparo!`,
    };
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
    const resolvedTarget = this.resolveTargetIngredient(dto.targetIngredient, dto.recipeIngredients);
    const reason = sanitizeIngredientForAi(dto.reason);
    const context = sanitizeIngredientForAi(dto.recipeContext);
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
4. No campo "nanoAdvice", responda de forma acolhedora e direta conversando com o usuário sobre como a receita "${context}" ficará ótima com a troca.
5. NUNCA sugira ingredientes que violem as alergias ou restrições severas do usuário.
`;

    const abortController = new AbortController();
    let timeoutId: NodeJS.Timeout | null = null;

    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          abortController.abort();
          reject(new Error('AI substituteIngredient timed out after 25s'));
        }, 25000);
      });

      const generatePromise = generateObject({
        model: getAiModel(),
        schema: substitutionOutputSchema,
        prompt,
        maxOutputTokens: 600,
        temperature: 0.2,
        abortSignal: abortController.signal,
      });

      const { object } = await Promise.race([generatePromise, timeoutPromise]);

      metricsCollector.recordAiOperation(env.AI_PROVIDER, 'substitute', 'success', Date.now() - start);
      return {
        ...object,
        targetIngredient: object.targetIngredient || resolvedTarget,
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
          order: s.order ?? idx,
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
      .map((s) => `${s.order + 1}. ${s.instruction} (${s.estimatedTimeMinutes || 5} min)`)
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
            order: s.order ?? idx,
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
