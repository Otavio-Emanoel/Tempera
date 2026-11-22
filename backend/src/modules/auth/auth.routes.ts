import type { FastifyInstance } from 'fastify';
import {
  registerHandler,
  loginHandler,
  googleAuthHandler,
  listGoogleEmulatorAccountsHandler,
  startGoogleOAuthHandler,
  googleOAuthCallbackHandler,
  getGoogleOAuthSessionHandler,
  refreshTokenHandler,
  logoutHandler,
  getMeHandler,
  updateMeHandler,
  uploadAvatarHandler,
  removeAvatarHandler,
  exportMyDataHandler,
  deleteMyAccountHandler,
  getMyConsentHandler,
  updateMyConsentHandler,
} from './auth.controller.js';

const lgpdConsentJsonSchema = {
  type: 'object',
  properties: {
    termsAccepted: { type: 'boolean' },
    privacyAccepted: { type: 'boolean' },
    sensitiveHealthDataConsent: { type: 'boolean' },
    aiPersonalizationConsent: { type: 'boolean' },
    termsVersion: { type: 'string' },
    acceptedAt: { type: 'string' },
    updatedAt: { type: 'string' },
    revokedAt: { type: 'string', nullable: true },
  },
} as const;

const subscriptionJsonSchema = {
  type: 'object',
  properties: {
    tier: { type: 'string', enum: ['FREE', 'PREMIUM'] },
    active: { type: 'boolean' },
    planId: { type: 'string', nullable: true },
    expiresAt: { type: 'string', nullable: true },
    startedAt: { type: 'string' },
    aiQuota: {
      type: 'object',
      properties: {
        dailyLimit: { type: 'number' },
        usedToday: { type: 'number' },
        lastResetDate: { type: 'string' },
        rewardedAdBonusToday: { type: 'number' },
      },
    },
  },
} as const;

const userProfileJsonSchema = {
  type: 'object',
  properties: {
    uid: { type: 'string' },
    email: { type: 'string' },
    displayName: { type: 'string', nullable: true },
    photoURL: { type: 'string', nullable: true },
    birthDate: { type: 'string', nullable: true },
    role: { type: 'string', enum: ['USER', 'ADMIN'] },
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
    subscription: subscriptionJsonSchema,
    lgpdConsent: lgpdConsentJsonSchema,
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' },
  },
} as const;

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
          lgpdConsent: {
            type: 'object',
            properties: {
              termsAccepted: { type: 'boolean' },
              privacyAccepted: { type: 'boolean' },
              sensitiveHealthDataConsent: { type: 'boolean' },
              aiPersonalizationConsent: { type: 'boolean' },
              termsVersion: { type: 'string' },
            },
          },
        },
      },
      response: {
        201: {
          description: 'Usuário cadastrado com sucesso',
          type: 'object',
          properties: {
            user: userProfileJsonSchema,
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
            user: userProfileJsonSchema,
            customToken: { type: 'string' },
            idToken: { type: 'string' },
            refreshToken: { type: 'string' },
          },
        },
      },
    },
  }, loginHandler);

  app.post('/google', {
    config: authRateLimitConfig,
    schema: {
      tags: ['Auth'],
      summary: 'Realiza login ou cadastro automático com Google Auth (idToken/accessToken ou Emulador Local)',
      body: {
        type: 'object',
        properties: {
          oauthCompletionToken: { type: 'string' },
          firebaseIdToken: { type: 'string' },
          refreshToken: { type: 'string' },
          idToken: { type: 'string' },
          accessToken: { type: 'string' },
          email: { type: 'string', format: 'email' },
          displayName: { type: 'string' },
          photoURL: { type: 'string' },
          lgpdConsent: {
            type: 'object',
            properties: {
              termsAccepted: { type: 'boolean' },
              privacyAccepted: { type: 'boolean' },
              sensitiveHealthDataConsent: { type: 'boolean' },
              aiPersonalizationConsent: { type: 'boolean' },
              termsVersion: { type: 'string' },
            },
          },
        },
      },
      response: {
        200: {
          description: 'Autenticação com Google realizada com sucesso',
          type: 'object',
          properties: {
            user: userProfileJsonSchema,
            customToken: { type: 'string' },
            idToken: { type: 'string' },
            refreshToken: { type: 'string' },
          },
        },
      },
    },
  }, googleAuthHandler);

  app.get('/google/emulator-accounts', {
    schema: {
      tags: ['Auth'],
      summary: 'Lista contas disponíveis no Firebase Auth Emulator local para seletor interativo',
      response: {
        200: {
          description: 'Contas do emulador local',
          type: 'object',
          properties: {
            emulatorActive: { type: 'boolean' },
            accounts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  uid: { type: 'string' },
                  email: { type: 'string' },
                  displayName: { type: 'string' },
                  photoURL: { type: 'string', nullable: true },
                },
              },
            },
          },
        },
      },
    },
  }, listGoogleEmulatorAccountsHandler);

  app.get('/google/oauth/start', {
    schema: {
      tags: ['Auth'],
      summary: 'Inicia fluxo real de OAuth 2.0 com Google (retorna authUrl/state ou redireciona com redirect=1)',
    },
  }, startGoogleOAuthHandler);

  app.post('/google/oauth/start', {
    config: authRateLimitConfig,
    schema: {
      tags: ['Auth'],
      summary: 'Cria sessão de autorização OAuth 2.0 com Google e retorna authUrl e state',
      body: {
        type: 'object',
        properties: {
          platform: { type: 'string', enum: ['web', 'mobile'] },
          appReturnUri: { type: 'string' },
          origin: { type: 'string' },
        },
      },
    },
  }, startGoogleOAuthHandler);

  app.get('/google/callback', {
    schema: {
      tags: ['Auth'],
      summary: 'Callback OAuth 2.0 do Google que troca o code por perfil verificado e libera completionToken',
    },
  }, googleOAuthCallbackHandler);

  app.get('/google/oauth/session/:state', {
    schema: {
      tags: ['Auth'],
      summary: 'Consulta o status de uma sessão Google OAuth pendente',
      params: {
        type: 'object',
        properties: {
          state: { type: 'string' },
        },
        required: ['state'],
      },
    },
  }, getGoogleOAuthSessionHandler);

  app.post('/refresh', {
    schema: {
      tags: ['Auth'],
      summary: 'Renova o idToken de autenticação utilizando o refreshToken ou cookie HttpOnly',
      body: {
        type: 'object',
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

  app.post('/logout', {
    schema: {
      tags: ['Auth'],
      summary: 'Encerra a sessão removendo os cookies HttpOnly e revogando tokens de atualização',
      response: {
        200: {
          description: 'Sessão encerrada com sucesso',
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
          },
        },
      },
    },
  }, logoutHandler);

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
            ...userProfileJsonSchema,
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
            ...userProfileJsonSchema,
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
