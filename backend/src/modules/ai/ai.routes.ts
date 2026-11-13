import type { FastifyInstance } from 'fastify';
import {
  generateFromFridgeHandler,
  substituteIngredientHandler,
  getNanoTipHandler,
  listAiHistoryHandler,
  getAiRecipeHandler,
  refineAiRecipeHandler,
  deleteAiRecipeHandler,
} from './ai.controller.js';

export async function aiRoutes(app: FastifyInstance) {
  // Rotas de substituição e dicas usam autenticação opcional (funcionam com perfil logado ou visitante);
  // as demais rotas de histórico/geração exigem autenticação.
  app.addHook('onRequest', async (request, reply) => {
    if (request.url.includes('/substitute') || request.url.includes('/nano-tip')) {
      return app.optionalAuthenticate(request, reply);
    }
    return app.authenticate(request, reply);
  });

  const aiRateLimit = {
    rateLimit: {
      max: 20,
      timeWindow: '1 minute',
    },
  };

  // Gerar receita a partir da Geladeira Inteligente (salva automaticamente no histórico)
  app.post('/generate-from-fridge', {
    config: aiRateLimit,
    schema: {
      tags: ['AI'],
      summary: 'Gera uma receita personalizada e segura a partir dos ingredientes informados pelo usuário',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['ingredients'],
        properties: {
          ingredients: {
            type: 'array',
            items: { type: 'string' },
            description: 'Lista de ingredientes disponíveis na despensa ou geladeira',
          },
          mealType: { type: 'string', default: 'refeição rápida' },
          maxTimeMinutes: { type: 'number', default: 30 },
        },
      },
      response: {
        200: {
          description: 'Receita gerada com sucesso pela IA',
          type: 'object',
          additionalProperties: true,
          properties: {
            id: { type: 'string' },
            title: { type: 'string' },
            description: { type: 'string' },
            ingredients: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  quantity: { type: 'string' },
                  isFromFridge: { type: 'boolean' },
                },
              },
            },
            steps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  order: { type: 'number' },
                  instruction: { type: 'string' },
                  estimatedTimeMinutes: { type: 'number' },
                },
              },
            },
            estimatedTimeMinutes: { type: 'number' },
            difficultyLevel: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] },
            tags: { type: 'array', items: { type: 'string' } },
            nutrition: {
              type: 'object',
              properties: {
                calories: { type: 'string' },
                carbs: { type: 'string' },
                protein: { type: 'string' },
                fat: { type: 'string' },
                fiber: { type: 'string' },
              },
            },
            nanoTip: { type: 'string' },
            promptIngredients: { type: 'array', items: { type: 'string' } },
            mealType: { type: 'string' },
            createdBy: { type: 'string' },
            createdAt: { type: 'string' },
            updatedAt: { type: 'string' },
            quota: {
              type: 'object',
              properties: {
                allowed: { type: 'boolean' },
                isPremium: { type: 'boolean' },
                usedToday: { type: 'number' },
                dailyLimit: { type: 'number' },
                remainingToday: { type: ['number', 'string'] },
                remaining: { type: 'number' },
                isUnlimited: { type: 'boolean' },
              },
            },
          },
        },
      },
    },
  }, generateFromFridgeHandler);

  // Listar histórico de receitas geradas por IA do usuário
  app.get('/history', {
    schema: {
      tags: ['AI'],
      summary: 'Lista as receitas geradas por IA salvas no histórico do usuário',
      security: [{ bearerAuth: [] }],
    },
  }, listAiHistoryHandler);

  // Obter receita gerada por IA pelo ID
  app.get('/history/:id', {
    schema: {
      tags: ['AI'],
      summary: 'Obtém os detalhes de uma receita de IA salva no histórico do usuário',
      security: [{ bearerAuth: [] }],
    },
  }, getAiRecipeHandler);

  // Refinar / customizar receita com IA usando créditos/cota
  app.post('/history/:id/refine', {
    config: aiRateLimit,
    schema: {
      tags: ['AI'],
      summary: 'Customiza ou ajusta uma receita existente de IA consumindo 1 cota/crédito',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['instruction'],
        properties: {
          instruction: { type: 'string', description: 'Instrução de alteração desejada' },
          allowFallback: { type: 'boolean', default: true },
        },
      },
    },
  }, refineAiRecipeHandler);

  // Deletar receita do histórico
  app.delete('/history/:id', {
    schema: {
      tags: ['AI'],
      summary: 'Exclui uma receita de IA do histórico do usuário',
      security: [{ bearerAuth: [] }],
    },
  }, deleteAiRecipeHandler);

  // Sugestões de substituição inteligente (funciona autenticado com perfil inclusivo ou em modo visitante)
  app.post('/substitute', {
    config: aiRateLimit,
    schema: {
      tags: ['AI'],
      summary: 'Sugere alternativas saudáveis e inclusivas para substituir um ingrediente alergênico ou indisponível',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['targetIngredient'],
        properties: {
          targetIngredient: { type: 'string', description: 'Ingrediente a ser substituído ou frase falada pelo usuário (ex: leite, quero trocar o ovo)' },
          reason: { type: 'string', description: 'Motivo (ex: intolerância à lactose, vegano, não tenho em casa)' },
          recipeContext: { type: 'string', description: 'Prato ou contexto da receita atual (ex: Bolo de Cenoura)' },
          recipeIngredients: {
            type: 'array',
            description: 'Lista de ingredientes da receita atual para contexto da IA',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                quantity: { type: 'string' },
              },
            },
          },
          allowFallback: { type: 'boolean', description: 'Permite usar dicionário gastronômico resiliente caso o provedor LLM falhe' },
        },
      },
      response: {
        200: {
          description: 'Substituições sugeridas',
          type: 'object',
          properties: {
            targetIngredient: { type: 'string' },
            foundInRecipe: { type: 'boolean' },
            spokenSummary: { type: 'string' },
            options: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  ratio: { type: 'string' },
                  textureImpact: { type: 'string' },
                  preparationTip: { type: 'string' },
                },
              },
            },
            nanoAdvice: { type: 'string' },
          },
        },
      },
    },
  }, substituteIngredientHandler);

  // Dica rápida do Mascote Nano
  app.post('/nano-tip', {
    config: aiRateLimit,
    schema: {
      tags: ['AI'],
      summary: 'Solicita uma dica didática ou orientação de segurança ao Mascote Nano',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['topic'],
        properties: {
          topic: { type: 'string', description: 'Dúvida ou tema culinário' },
        },
      },
      response: {
        200: {
          description: 'Dica do Mascote Nano',
          type: 'object',
          properties: {
            topic: { type: 'string' },
            tip: { type: 'string' },
            safetyWarning: { type: 'string', nullable: true },
          },
        },
      },
    },
  }, getNanoTipHandler);
}
