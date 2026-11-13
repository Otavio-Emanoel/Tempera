import type { FastifyInstance } from 'fastify';
import {
  registerHandler,
  loginHandler,
  refreshTokenHandler,
  getMeHandler,
  updateMeHandler,
  uploadAvatarHandler,
  removeAvatarHandler,
  exportMyDataHandler,
  deleteMyAccountHandler,
  getMyConsentHandler,
  updateMyConsentHandler,
} from './auth.controller.js';

export async function authRoutes(app: FastifyInstance) {
  // Configuração de Rate Limit estrito para rotas sensíveis de autenticação (proteção contra brute-force)
  const authRateLimitConfig = {
    rateLimit: {
      max: 10,
      timeWindow: '1 minute',
    },
  };

  // Rotas Públicas (Sem necessidade de Token Bearer)
  app.post('/register', {
    config: authRateLimitConfig,
    schema: {
      tags: ['Auth'],
      summary: 'Realiza o cadastro de um novo usuário',
      body: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 6 },
          displayName: { type: 'string' },
          birthDate: { type: 'string', description: 'Data de nascimento no formato YYYY-MM-DD' },
          culinaryLiteracyLevel: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'], default: 'BEGINNER' },
          diseases: { type: 'array', items: { type: 'string' } },
          diets: { type: 'array', items: { type: 'string' } },
          dietaryRestrictions: { type: 'array', items: { type: 'string' } },
          textureAversions: { type: 'array', items: { type: 'string' } },
          preferredCookingTime: { type: 'string', default: '30min' },
          defaultPortions: { type: 'number', default: 2 },
          favoriteIngredients: { type: 'array', items: { type: 'string' } },
          accessibilitySettings: {
            type: 'object',
            properties: {
              voiceControlEnabled: { type: 'boolean' },
              gestureControlEnabled: { type: 'boolean' },
              highContrastMode: { type: 'boolean' },
              largeFont: { type: 'boolean' },
            },
          },
        },
      },
      response: {
        201: {
          description: 'Usuário cadastrado com sucesso',
          type: 'object',
          properties: {
            user: {
              type: 'object',
              properties: {
                uid: { type: 'string' },
                email: { type: 'string' },
                displayName: { type: 'string', nullable: true },
                photoURL: { type: 'string', nullable: true },
                birthDate: { type: 'string', nullable: true },
                culinaryLiteracyLevel: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] },
                diseases: { type: 'array', items: { type: 'string' } },
                diets: { type: 'array', items: { type: 'string' } },
                dietaryRestrictions: { type: 'array', items: { type: 'string' } },
                textureAversions: { type: 'array', items: { type: 'string' } },
                preferredCookingTime: { type: 'string' },
                defaultPortions: { type: 'number' },
                favoriteIngredients: { type: 'array', items: { type: 'string' } },
                completedRecipesCount: { type: 'number' },
                achievements: { type: 'array', items: { type: 'string' } },
                accessibilitySettings: {
                  type: 'object',
                  properties: {
                    voiceControlEnabled: { type: 'boolean' },
                    gestureControlEnabled: { type: 'boolean' },
                    highContrastMode: { type: 'boolean' },
                    largeFont: { type: 'boolean' },
                  },
                },
                createdAt: { type: 'string' },
                updatedAt: { type: 'string' },
              },
            },
            customToken: { type: 'string' },
            idToken: { type: 'string' },
            refreshToken: { type: 'string' },
          },
        },
      },
    },
  }, registerHandler);

  app.post('/login', {
    config: authRateLimitConfig,
    schema: {
      tags: ['Auth'],
      summary: 'Realiza o login com e-mail e senha',
      body: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string' },
        },
      },
      response: {
        200: {
          description: 'Login realizado com sucesso',
          type: 'object',
          properties: {
            user: {
              type: 'object',
              properties: {
                uid: { type: 'string' },
                email: { type: 'string' },
                displayName: { type: 'string', nullable: true },
                photoURL: { type: 'string', nullable: true },
                birthDate: { type: 'string', nullable: true },
                culinaryLiteracyLevel: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] },
                diseases: { type: 'array', items: { type: 'string' } },
                diets: { type: 'array', items: { type: 'string' } },
                dietaryRestrictions: { type: 'array', items: { type: 'string' } },
                textureAversions: { type: 'array', items: { type: 'string' } },
                preferredCookingTime: { type: 'string' },
                defaultPortions: { type: 'number' },
                favoriteIngredients: { type: 'array', items: { type: 'string' } },
                completedRecipesCount: { type: 'number' },
                achievements: { type: 'array', items: { type: 'string' } },
                accessibilitySettings: {
                  type: 'object',
                  properties: {
                    voiceControlEnabled: { type: 'boolean' },
                    gestureControlEnabled: { type: 'boolean' },
                    highContrastMode: { type: 'boolean' },
                    largeFont: { type: 'boolean' },
                  },
                },
                createdAt: { type: 'string' },
                updatedAt: { type: 'string' },
              },
            },
            customToken: { type: 'string' },
            idToken: { type: 'string' },
            refreshToken: { type: 'string' },
          },
        },
      },
    },
  }, loginHandler);

  app.post('/refresh', {
    schema: {
      tags: ['Auth'],
      summary: 'Renova o idToken de autenticação utilizando o refreshToken',
      body: {
        type: 'object',
        required: ['refreshToken'],
        properties: {
          refreshToken: { type: 'string' },
        },
      },
      response: {
        200: {
          description: 'Token renovado com sucesso',
          type: 'object',
          properties: {
            idToken: { type: 'string' },
            refreshToken: { type: 'string' },
          },
        },
      },
    },
  }, refreshTokenHandler);

  // Rotas Protegidas (Exigem Token Bearer no cabeçalho Authorization)
  app.register(async (protectedApp) => {
    protectedApp.addHook('onRequest', protectedApp.authenticate);

    protectedApp.get('/me', {
      schema: {
        tags: ['Auth'],
        summary: 'Retorna o perfil e preferências do usuário logado',
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            description: 'Perfil do usuário',
            type: 'object',
            properties: {
              uid: { type: 'string' },
              email: { type: 'string' },
              displayName: { type: 'string', nullable: true },
              photoURL: { type: 'string', nullable: true },
              birthDate: { type: 'string', nullable: true },
              culinaryLiteracyLevel: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] },
              diseases: { type: 'array', items: { type: 'string' } },
              diets: { type: 'array', items: { type: 'string' } },
              dietaryRestrictions: { type: 'array', items: { type: 'string' } },
              textureAversions: { type: 'array', items: { type: 'string' } },
              preferredCookingTime: { type: 'string' },
              defaultPortions: { type: 'number' },
              favoriteIngredients: { type: 'array', items: { type: 'string' } },
              completedRecipesCount: { type: 'number' },
              achievements: { type: 'array', items: { type: 'string' } },
              accessibilitySettings: {
                type: 'object',
                properties: {
                  voiceControlEnabled: { type: 'boolean' },
                  gestureControlEnabled: { type: 'boolean' },
                  highContrastMode: { type: 'boolean' },
                  largeFont: { type: 'boolean' },
                },
              },
              createdAt: { type: 'string' },
              updatedAt: { type: 'string' },
            },
          },
        },
      },
    }, getMeHandler);

    protectedApp.put('/me', {
      schema: {
        tags: ['Auth'],
        summary: 'Atualiza as preferências e perfil do usuário logado',
        security: [{ bearerAuth: [] }],
        body: {
          type: 'object',
          properties: {
            displayName: { type: 'string' },
            photoURL: { type: 'string', nullable: true },
            birthDate: { type: 'string', nullable: true, description: 'Data de nascimento no formato YYYY-MM-DD' },
            culinaryLiteracyLevel: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] },
            diseases: { type: 'array', items: { type: 'string' } },
            diets: { type: 'array', items: { type: 'string' } },
            dietaryRestrictions: { type: 'array', items: { type: 'string' } },
            textureAversions: { type: 'array', items: { type: 'string' } },
            preferredCookingTime: { type: 'string' },
            defaultPortions: { type: 'number' },
            favoriteIngredients: { type: 'array', items: { type: 'string' } },
            accessibilitySettings: {
              type: 'object',
              properties: {
                voiceControlEnabled: { type: 'boolean' },
                gestureControlEnabled: { type: 'boolean' },
                highContrastMode: { type: 'boolean' },
                largeFont: { type: 'boolean' },
              },
            },
          },
        },
        response: {
          200: {
            description: 'Perfil atualizado com sucesso',
            type: 'object',
            properties: {
              uid: { type: 'string' },
              email: { type: 'string' },
              displayName: { type: 'string', nullable: true },
              photoURL: { type: 'string', nullable: true },
              birthDate: { type: 'string', nullable: true },
              culinaryLiteracyLevel: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] },
              diseases: { type: 'array', items: { type: 'string' } },
              diets: { type: 'array', items: { type: 'string' } },
              dietaryRestrictions: { type: 'array', items: { type: 'string' } },
              textureAversions: { type: 'array', items: { type: 'string' } },
              preferredCookingTime: { type: 'string' },
              defaultPortions: { type: 'number' },
              favoriteIngredients: { type: 'array', items: { type: 'string' } },
              completedRecipesCount: { type: 'number' },
              achievements: { type: 'array', items: { type: 'string' } },
              accessibilitySettings: {
                type: 'object',
                properties: {
                  voiceControlEnabled: { type: 'boolean' },
                  gestureControlEnabled: { type: 'boolean' },
                  highContrastMode: { type: 'boolean' },
                  largeFont: { type: 'boolean' },
                },
              },
              createdAt: { type: 'string' },
              updatedAt: { type: 'string' },
            },
          },
        },
      },
    }, updateMeHandler);

    // Upload de Foto de Perfil (Avatar) com Rate Limit e Validações de Segurança
    protectedApp.post('/avatar', {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '1 minute',
        },
      },
      schema: {
        tags: ['Auth'],
        summary: 'Realiza o upload e atualização segura da foto de perfil do usuário (Avatar)',
        security: [{ bearerAuth: [] }],
        consumes: ['multipart/form-data'],
        response: {
          200: {
            description: 'Foto de perfil atualizada com sucesso',
            type: 'object',
            properties: {
              photoURL: { type: 'string' },
              user: { type: 'object', additionalProperties: true },
            },
          },
        },
      },
    }, uploadAvatarHandler);

    // Remoção da Foto de Perfil
    protectedApp.delete('/avatar', {
      schema: {
        tags: ['Auth'],
        summary: 'Remove a foto de perfil do usuário e limpa o armazenamento no Firebase Storage',
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            description: 'Foto de perfil removida com sucesso',
            type: 'object',
            properties: {
              message: { type: 'string' },
              user: { type: 'object', additionalProperties: true },
            },
          },
        },
      },
    }, removeAvatarHandler);

    // Portabilidade / Exportação de Dados Pessoais (LGPD Art. 18, II e V)
    protectedApp.get('/me/export', {
      schema: {
        tags: ['Auth', 'LGPD'],
        summary: 'Exporta todos os dados pessoais e histórico do titular em JSON (Art. 18, II e V da LGPD)',
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            description: 'Pacote completo de portabilidade de dados do usuário',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              data: { type: 'object', additionalProperties: true },
            },
          },
        },
      },
    }, exportMyDataHandler);

    // Direito de Eliminação / Exclusão em Cascata da Conta (LGPD Art. 18, VI)
    protectedApp.delete('/me', {
      schema: {
        tags: ['Auth', 'LGPD'],
        summary: 'Exclui definitivamente a conta e dados do usuário em cascata (Art. 18, VI da LGPD)',
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            description: 'Conta excluída com sucesso e registros fiscais anonimizados',
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              message: { type: 'string' },
              deletedAt: { type: 'string' },
              deletedSubcollections: { type: 'array', items: { type: 'string' } },
              deletedRecipesCount: { type: 'number' },
              anonymizedPaymentsCount: { type: 'number' },
            },
          },
        },
      },
    }, deleteMyAccountHandler);

    // Consulta e Revogação de Consentimento LGPD (Art. 18, VIII e IX)
    protectedApp.get('/me/consent', {
      schema: {
        tags: ['Auth', 'LGPD'],
        summary: 'Consulta o registro atual de consentimentos LGPD do usuário',
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            description: 'Consentimentos LGPD do titular',
            type: 'object',
            additionalProperties: true,
          },
        },
      },
    }, getMyConsentHandler);

    protectedApp.put('/me/consent', {
      schema: {
        tags: ['Auth', 'LGPD'],
        summary: 'Atualiza ou revoga consentimentos LGPD, limpando dados sensíveis quando revogados',
        security: [{ bearerAuth: [] }],
        body: {
          type: 'object',
          properties: {
            sensitiveHealthDataConsent: { type: 'boolean' },
            aiPersonalizationConsent: { type: 'boolean' },
            termsVersion: { type: 'string' },
          },
        },
        response: {
          200: {
            description: 'Consentimento atualizado e perfil resultante',
            type: 'object',
            properties: {
              lgpdConsent: { type: 'object', additionalProperties: true },
              profile: { type: 'object', additionalProperties: true },
            },
          },
        },
      },
    }, updateMyConsentHandler);
  });
}
