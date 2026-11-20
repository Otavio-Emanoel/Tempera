import type { FastifyInstance } from 'fastify';
import {
  getPlansHandler,
  getSubscriptionStatusHandler,
  createPixChargeHandler,
  getPaymentStatusHandler,
  rewardedAdUnlockHandler,
  webhookHandler,
  mockApprovePaymentHandler,
} from './payment.controller.js';

export async function paymentRoutes(app: FastifyInstance) {
  // 1. Rota pública: Planos de assinatura
  app.get('/plans', {
    schema: {
      tags: ['Payments'],
      summary: 'Retorna a lista de planos de assinatura disponíveis do Tempera Chef',
      response: {
        200: {
          type: 'object',
          properties: {
            plans: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  name: { type: 'string' },
                  period: { type: 'string' },
                  priceBrl: { type: 'number' },
                  description: { type: 'string' },
                  features: { type: 'array', items: { type: 'string' } },
                  durationDays: { type: 'number' },
                },
              },
            },
          },
        },
      },
    },
  }, getPlansHandler);

  // 2. Rota pública: Webhook Universal de Pagamentos
  app.post('/webhook', {
    schema: {
      tags: ['Payments'],
      summary: 'Webhook universal para confirmação de pagamentos (Asaas, Mercado Pago, Stripe, RevenueCat)',
    },
  }, webhookHandler);

  // 3. Rota pública: Sandbox para aprovação instantânea de teste local (TCC)
  app.post('/mock/approve', {
    schema: {
      tags: ['Payments'],
      summary: 'Simula a aprovação instantânea de um pagamento PIX no Sandbox local',
      body: {
        type: 'object',
        required: ['paymentId'],
        properties: {
          paymentId: { type: 'string', description: 'ID da cobrança PIX gerada' },
        },
      },
    },
  }, mockApprovePaymentHandler);

  // 4. Rotas Autenticadas (exigem JWT do usuário)
  app.register(async (protectedRoutes) => {
    protectedRoutes.addHook('onRequest', app.authenticate);

    protectedRoutes.get('/subscription-status', {
      schema: {
        tags: ['Payments'],
        summary: 'Consulta o status do plano e a cota diária de IA do usuário logado',
        security: [{ bearerAuth: [] }],
      },
    }, getSubscriptionStatusHandler);

    protectedRoutes.get('/:paymentId/status', {
      schema: {
        tags: ['Payments'],
        summary: 'Consulta e sincroniza o status de uma cobrança PIX',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['paymentId'],
          properties: {
            paymentId: { type: 'string' },
          },
        },
      },
    }, getPaymentStatusHandler);

    protectedRoutes.post('/create-pix', {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '1 minute',
        },
      },
      schema: {
        tags: ['Payments'],
        summary: 'Gera uma cobrança PIX para assinar o plano Tempera Chef',
        security: [{ bearerAuth: [] }],
        body: {
          type: 'object',
          required: ['planId'],
          properties: {
            planId: {
              type: 'string',
              enum: ['tempera-chef-monthly', 'tempera-chef-annual'],
            },
            cpfCnpj: {
              type: 'string',
              description: 'CPF ou CNPJ do pagador (obrigatório na primeira cobrança Asaas)',
            },
          },
        },
      },
    }, createPixChargeHandler);

    protectedRoutes.post('/rewarded-ad-unlock', {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '1 minute',
        },
      },
      schema: {
        tags: ['Payments'],
        summary: 'Concede +1 receita de IA após o usuário assistir a um anúncio de 15 segundos',
        security: [{ bearerAuth: [] }],
      },
    }, rewardedAdUnlockHandler);
  });
}
