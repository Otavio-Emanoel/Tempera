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
Sua missão é criar uma receita prática, saborosa e 100% segura utilizando os ingredientes que o usuário tem na geladeira/despensa.

Ingredientes disponíveis na geladeira do usuário: [ ${ingredientsList} ]
Tipo de refeição sugerida: ${dto.mealType}
Tempo máximo desejado: ${dto.maxTimeMinutes} minutos

Perfil e Restrições do Usuário:
${userContext}

Diretrizes Obrigatórias:
1. Priorize utilizar o máximo possível dos ingredientes disponíveis. Você pode assumir temperos básicos de despensa (sal, azeite, água, pimenta suave).
2. NUNCA inclua ingredientes que violem as alergias, doenças ou restrições alimentares do usuário.
3. Se o nível do usuário for BEGINNER, divida as instruções em passos curtos e claros.
4. Forneça uma estimativa nutricional coerente e uma dica amigável e animada no campo "nanoTip".
`;

    try {
      const { object } = await generateObject({
        model: getAiModel(),
        schema: generatedRecipeOutputSchema,
        prompt,
      });

      metricsCollector.recordAiOperation(env.AI_PROVIDER, 'fridge', 'success', Date.now() - start);
      return object;
    } catch (err: any) {
      metricsCollector.recordAiOperation(env.AI_PROVIDER, 'fridge', 'error', Date.now() - start);
      console.error('❌ Erro no serviço de IA (Geladeira Inteligente):', err);
      throw new AppError(
        503,
        ErrorCode.AI_SERVICE_UNAVAILABLE,
        'O assistente de IA está temporariamente indisponível. Verifique se o modelo Ollama está rodando ou se a chave do Gemini está configurada.'
      );
    }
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
Você é o Mascote Nano do Tempera, especialista em gastronomia inclusiva e adaptações culinárias.
O usuário precisa de sugestões para substituir o ingrediente: "${target}".
Motivo da substituição: "${reason}"
Contexto do prato ou receita: "${context}"

Perfil do Usuário:
${userContext}

Forneça até 3 alternativas viáveis e acessíveis no mercado brasileiro, indicando a proporção de substituição (ex: 1:1), o impacto na textura e uma dica de uso.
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
Você é o Mascote Nano do Tempera! Um robozinho chef super amigável, acolhedor e atencioso.
Responda à dúvida culinária do usuário de forma simples, objetiva e sem termos difíceis.

Dúvida ou tema: "${topic}"

Perfil do Usuário:
${userContext}

Inclua orientações de segurança se houver manuseio de facas, superfícies quentes ou alimentos perecíveis.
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
