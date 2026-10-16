import { generateObject } from 'ai';
import { getAiModel } from './ai.provider.js';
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
} from './ai.schema.js';
import type { UserProfile } from '../auth/auth.schema.js';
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
   * 2. Assegura orientações de segurança biológica para aves e carnes suínas (anti-Salmonella).
   * 3. Garante indexação sequencial rigorosa dos passos (0, 1, 2, ...).
   */
  private enforceRecipeSafetyAndIntegrity(
    recipe: GeneratedRecipeOutput,
    profile?: UserProfile | null
  ): GeneratedRecipeOutput {
    // 1. Verificar se algum ingrediente gerado viola restrições severas do usuário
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

    // 2. Normalizar e ordenar sequencialmente os passos de preparo
    recipe.steps.forEach((step, idx) => {
      step.order = idx;
    });

    // 3. Segurança alimentar para aves e suínos (prevenção de contaminação biológica)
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
Você é o Mascote Nano, o robô chef assistente do aplicativo Tempera!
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
4. Organize os passos em sequência cronológica lógica:
   - Passo inicial: Higienização e cortes (mise en place).
   - Passos intermediários: Pré-aquecimento, tempero e cocção controlada.
   - Passo final: Finalização, verificação do ponto e sugestão de empratamento.
5. Se o nível do usuário for BEGINNER, divida as instruções em passos curtos e claros, explicando termos técnicos.
6. A soma dos tempos estimados dos passos deve ser consistente com o tempo total da receita.
7. Forneça uma estimativa nutricional coerente e uma dica amigável e animada no campo "nanoTip".
`;

    try {
      const generatePromise = generateObject({
        model: getAiModel(),
        schema: generatedRecipeOutputSchema,
        prompt,
      });

      // Timeout de segurança de 25 segundos para garantir resposta imediata ao usuário
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('AI generation timed out after 25s')), 25000)
      );

      const { object } = await Promise.race([generatePromise, timeoutPromise]);

      const safeRecipe = this.enforceRecipeSafetyAndIntegrity(object, profile);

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

    return this.enforceRecipeSafetyAndIntegrity(recipe, profile);
  }

  /**
   * Motor de Substituições Inclusivas: Sugere substitutos saudáveis e práticos para ingredientes alergênicos.
   */
  async substituteIngredient(
    dto: SubstituteIngredientDTO,
    profile?: UserProfile | null
  ): Promise<SubstitutionOutput> {
    const start = Date.now();
    const userContext = this.buildUserContext(profile);
    const target = sanitizeIngredientForAi(dto.targetIngredient);
    const reason = sanitizeIngredientForAi(dto.reason);
    const context = sanitizeIngredientForAi(dto.recipeContext);

    const prompt = `
Você é o Mascote Nano do Tempera, especialista em gastronomia inclusiva, ciência dos alimentos e adaptações culinárias.
O usuário precisa de sugestões precisas para substituir o ingrediente: "${target}".
Motivo da substituição: "${reason}"
Contexto do prato ou receita: "${context}"

Perfil do Usuário:
${userContext}

Diretrizes Obrigatórias de Precisão:
1. Identifique a função culinária do ingrediente (ex: liga, umidade, aeração, cremosidade ou sabor).
2. Forneça até 3 alternativas viáveis e acessíveis no mercado brasileiro, indicando a proporção de substituição exata (ex: 1:1, ou 1 colher de sopa de chia hidratada por ovo).
3. Detalhe o impacto na textura e tempo de cocção.
4. NUNCA sugira ingredientes que violem as alergias ou restrições severas do usuário.
`;

    try {
      const { object } = await generateObject({
        model: getAiModel(),
        schema: substitutionOutputSchema,
        prompt,
      });

      metricsCollector.recordAiOperation(env.AI_PROVIDER, 'substitute', 'success', Date.now() - start);
      return object;
    } catch (err: any) {
      if (err instanceof AppError) {
        throw err;
      }
      metricsCollector.recordAiOperation(env.AI_PROVIDER, 'substitute', 'error', Date.now() - start);
      console.error('❌ Erro no serviço de IA (Substituição):', err);
      throw new AppError(
        503,
        ErrorCode.AI_SERVICE_UNAVAILABLE,
        'O serviço de substituição inteligente está temporariamente indisponível.'
      );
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
}

export const aiService = new AiService();
