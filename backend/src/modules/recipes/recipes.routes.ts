import type { FastifyInstance } from 'fastify';
import {
  createRecipeHandler,
  listRecipesHandler,
  listMyRecipesHandler,
  matchRecipesByIngredientsHandler,
  getRecipeHandler,
  updateRecipeHandler,
  deleteRecipeHandler,
  getNextStepHandler,
  getForYouHandler,
} from './recipes.controller.js';

const recipeResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    title: { type: 'string' },
    titleLower: { type: 'string' },
    description: { type: 'string' },
    ingredients: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          quantity: { type: 'string' },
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
          videoUrl: { type: 'string', nullable: true },
        },
      },
    },
    tags: { type: 'array', items: { type: 'string' } },
    allergens: { type: 'array', items: { type: 'string' } },
    textureTags: { type: 'array', items: { type: 'string' } },
    difficultyLevel: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] },
    estimatedTimeMinutes: { type: 'number' },
    servings: { type: 'number' },
    imageUrl: { type: 'string', nullable: true },
    images: { type: 'array', items: { type: 'string' } },
    videoUrl: { type: 'string', nullable: true },
    videos: { type: 'array', items: { type: 'string' } },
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
    averageRating: { type: 'number', nullable: true },
    totalReviews: { type: 'number', nullable: true },
    inclusiveHighlights: { type: 'array', items: { type: 'string' } },
    isOfficial: { type: 'boolean', description: 'True se for receita com selo oficial Tempera' },
    authorName: { type: 'string', description: 'Nome público exibido do autor' },
    createdBy: { type: 'string', description: 'UID do membro da equipe que cadastrou no Firestore' },
    matchScore: { type: 'number' },
    recommendationReason: { type: 'string' },
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' },
    gamification: {
      type: 'object',
      additionalProperties: true,
    },
  },
};

const recipeBodySchema = {
  type: 'object',
  required: ['title', 'description', 'ingredients', 'steps'],
  properties: {
    title: { type: 'string' },
    description: { type: 'string' },
    ingredients: {
      type: 'array',
      items: {
        type: 'object',
        required: ['name', 'quantity'],
        properties: {
          name: { type: 'string' },
          quantity: { type: 'string' },
        },
      },
    },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        required: ['order', 'instruction'],
        properties: {
          order: { type: 'number' },
          instruction: { type: 'string' },
          estimatedTimeMinutes: { type: 'number' },
          videoUrl: { type: 'string', nullable: true },
        },
      },
    },
    tags: { type: 'array', items: { type: 'string' } },
    allergens: { type: 'array', items: { type: 'string' } },
    textureTags: { type: 'array', items: { type: 'string' } },
    difficultyLevel: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] },
    estimatedTimeMinutes: { type: 'number' },
    servings: { type: 'number' },
    imageUrl: { type: 'string', nullable: true },
    images: { type: 'array', items: { type: 'string' } },
    videoUrl: { type: 'string', nullable: true },
    videos: { type: 'array', items: { type: 'string' } },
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
    isOfficial: { type: 'boolean', default: false },
    authorName: { type: 'string' },
  },
};

export async function recipesRoutes(app: FastifyInstance) {
  // Rotas de leitura utilizam autenticação opcional (permite visitantes sem token)
  app.get('/', {
    onRequest: [app.optionalAuthenticate],
    schema: {
      tags: ['Recipes'],
      summary: 'Lista/busca receitas com filtro automático por restrições do usuário logado',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          search: { type: 'string', description: 'Busca por prefixo do título' },
          tags: { type: 'string', description: 'Tags separadas por vírgula (ex: vegano,sobremesa)' },
          limit: { type: 'number', default: 20 },
          cursor: { type: 'string', description: 'Cursor de paginação (retornado em nextCursor)' },
        },
      },
      response: {
        200: {
          description: 'Lista de receitas',
          type: 'object',
          properties: {
            items: { type: 'array', items: recipeResponseSchema },
            nextCursor: { type: 'string', nullable: true },
          },
        },
      },
    },
  }, listRecipesHandler);

  // Rota do Algoritmo ForYou (registrada antes de /:id para evitar colisão de rota)
  app.get('/for-you', {
    onRequest: [app.optionalAuthenticate],
    schema: {
      tags: ['Recipes'],
      summary: 'Retorna o Feed ForYou personalizado baseado no momento do dia e preferências do usuário',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'number', default: 20 },
          clientHour: { type: 'number', description: 'Hora local do cliente (0 a 23)' },
        },
      },
      response: {
        200: {
          description: 'Feed ForYou personalizado',
          type: 'object',
          properties: {
            timePeriod: { type: 'string' },
            timeLabel: { type: 'string' },
            items: { type: 'array', items: recipeResponseSchema },
          },
        },
      },
    },
  }, getForYouHandler);

  app.get('/mine', {
    onRequest: [app.authenticate],
    schema: {
      tags: ['Recipes'],
      summary: 'Lista todas as receitas criadas pelo usuário autenticado',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          description: 'Receitas do criador autenticado',
          type: 'object',
          properties: {
            items: { type: 'array', items: recipeResponseSchema },
          },
        },
      },
    },
  }, listMyRecipesHandler);

  app.post('/match-ingredients', {
    onRequest: [app.optionalAuthenticate],
    schema: {
      tags: ['Recipes'],
      summary: 'Busca receitas reais no banco de dados compatíveis com os ingredientes da geladeira',
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['ingredients'],
        properties: {
          ingredients: { type: 'array', items: { type: 'string' } },
          limit: { type: 'number', default: 10 },
        },
      },
      response: {
        200: {
          description: 'Receitas encontradas no banco por compatibilidade de ingredientes',
          type: 'object',
          properties: {
            matchedFromDatabase: { type: 'boolean' },
            searchedIngredients: { type: 'array', items: { type: 'string' } },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  ...recipeResponseSchema.properties,
                  matchedIngredients: { type: 'array', items: { type: 'string' } },
                  missingIngredients: { type: 'array', items: { type: 'string' } },
                  matchPercentage: { type: 'number' },
                  matchedCount: { type: 'number' },
                },
              },
            },
          },
        },
      },
    },
  }, matchRecipesByIngredientsHandler);

  app.get('/:id', {
    onRequest: [app.optionalAuthenticate],
    schema: {
      tags: ['Recipes'],
      summary: 'Busca uma receita pelo ID',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: { id: { type: 'string' } },
      },
      response: {
        200: { description: 'Receita encontrada', ...recipeResponseSchema },
      },
    },
  }, getRecipeHandler);

  app.get('/:id/next-step', {
    onRequest: [app.optionalAuthenticate],
    schema: {
      tags: ['Recipes'],
      summary: 'Retorna o próximo passo da receita (navegação por voz/gestos)',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: { id: { type: 'string' } },
      },
      querystring: {
        type: 'object',
        properties: {
          currentStep: { type: 'number', description: 'Order do passo atual (-1 para obter o primeiro passo)' },
        },
      },
      response: {
        200: {
          description: 'Próximo passo da receita',
          type: 'object',
          properties: {
            finished: { type: 'boolean' },
            step: {
              type: 'object',
              nullable: true,
              properties: {
                order: { type: 'number' },
                instruction: { type: 'string' },
                estimatedTimeMinutes: { type: 'number' },
                videoUrl: { type: 'string', nullable: true },
              },
            },
            totalSteps: { type: 'number' },
          },
        },
      },
    },
  }, getNextStepHandler);

  app.post('/', {
    onRequest: [app.authenticate],
    schema: {
      tags: ['Recipes'],
      summary: 'Cadastra uma nova receita (Comunidade ou Oficial)',
      security: [{ bearerAuth: [] }],
      body: recipeBodySchema,
      response: { 201: recipeResponseSchema },
    },
  }, createRecipeHandler);

  app.patch('/:id', {
    onRequest: [app.authenticate],
    schema: {
      tags: ['Recipes'],
      summary: 'Atualiza uma receita existente (Apenas autor ou Admin)',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: { id: { type: 'string' } },
      },
      body: { ...recipeBodySchema, required: [] },
      response: { 200: recipeResponseSchema },
    },
  }, updateRecipeHandler);

  app.delete('/:id', {
    onRequest: [app.authenticate],
    schema: {
      tags: ['Recipes'],
      summary: 'Remove uma receita (Apenas autor ou Admin)',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: { id: { type: 'string' } },
      },
      response: { 204: { description: 'Receita removida com sucesso', type: 'null' } },
    },
  }, deleteRecipeHandler);
}
