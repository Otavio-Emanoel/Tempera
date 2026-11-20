import { describe, it, expect, vi, beforeEach } from 'vitest';
import fastify, { type FastifyInstance } from 'fastify';
import { paymentRoutes } from './payment.routes.js';
import { registerAuthPlugin } from '../../plugins/auth.js';
import { paymentService } from './payment.service.js';
import * as firebaseConfig from '../../config/firebase.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

vi.mock('../../config/firebase.js', () => ({
  getFirebaseAuth: vi.fn(),
  getDb: vi.fn(),
}));

vi.mock('./payment.service.js', () => ({
  paymentService: {
    getAvailablePlans: vi.fn(),
    getSubscriptionStatus: vi.fn(),
    createPixCharge: vi.fn(),
    getPaymentStatus: vi.fn(),
    grantRewardedAdBonus: vi.fn(),
    getProvider: vi.fn(),
    approveSubscription: vi.fn(),
    processWebhook: vi.fn(),
    mockApprovePayment: vi.fn(),
  },
}));

describe('Payment Routes Integration (Fastify Inject)', () => {
  let app: FastifyInstance;

  const mockFirebaseAuth = {
    verifyIdToken: vi.fn(),
  };

  const samplePlans = [
    {
      id: 'tempera-chef-monthly',
      name: 'Tempera Chef Mensal',
      period: 'monthly',
      priceBrl: 19.9,
      description: 'Acesso total ilimitado à IA culinária.',
      features: ['Receitas ilimitadas', 'Chef Nano por voz'],
      durationDays: 30,
    },
  ];

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.mocked(firebaseConfig.getFirebaseAuth).mockReturnValue(mockFirebaseAuth as any);

    app = fastify({ logger: false });
    await app.register(registerAuthPlugin);

    app.setErrorHandler((error, request, reply) => {
      if (error instanceof AppError) {
        return reply.status(error.statusCode).send(error.toJSON());
      }
      if ('statusCode' in error && typeof error.statusCode === 'number') {
        let code = ErrorCode.BAD_REQUEST;
        if (error.statusCode === 429) {
          code = ErrorCode.RATE_LIMIT_EXCEEDED;
        } else if (error.validation || (error as { code?: string }).code === 'FST_ERR_VALIDATION') {
          code = ErrorCode.VALIDATION_ERROR;
        }
        const appError = new AppError(error.statusCode, code, error.message);
        return reply.status(error.statusCode).send(appError.toJSON());
      }
      return reply.status(500).send({ statusCode: 500, message: 'Internal Server Error' });
    });

    await app.register(paymentRoutes, { prefix: '/payments' });
    await app.ready();
  });

  describe('GET /payments/plans (Public Route)', () => {
    it('deve retornar status 200 e lista de planos sem exigir token', async () => {
      vi.mocked(paymentService.getAvailablePlans).mockReturnValue(samplePlans as any);

      const response = await app.inject({
        method: 'GET',
        url: '/payments/plans',
      });

      expect(response.statusCode).toBe(200);
      const json = response.json();
      expect(json.plans).toHaveLength(1);
      expect(json.plans[0].id).toBe('tempera-chef-monthly');
    });
  });

  describe('POST /payments/mock/approve (Sandbox Route)', () => {
    it('deve aprovar pagamento instantaneamente com status 200', async () => {
      vi.mocked(paymentService.mockApprovePayment).mockResolvedValueOnce({
        paymentId: 'pix-test-123',
        status: 'approved',
      } as any);

      const response = await app.inject({
        method: 'POST',
        url: '/payments/mock/approve',
        payload: {
          paymentId: 'pix-test-123',
        },
      });

      expect(response.statusCode).toBe(200);
      const json = response.json();
      expect(json.status).toBe('approved');
      expect(json.message).toContain('Sandbox');
    });

    it('deve retornar 400 se o paymentId não for fornecido', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/payments/mock/approve',
        payload: {},
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toHaveProperty('code', 'VALIDATION_ERROR');
    });
  });

  describe('Protected Payment Routes (Require JWT)', () => {
    it('deve rejeitar GET /payments/subscription-status sem token com 401', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/payments/subscription-status',
      });

      expect(response.statusCode).toBe(401);
      expect(response.json()).toHaveProperty('code', 'AUTH_TOKEN_MISSING');
    });

    it('deve retornar o status da assinatura com status 200 quando autenticado', async () => {
      mockFirebaseAuth.verifyIdToken.mockResolvedValueOnce({
        uid: 'user-vip-123',
        email: 'vip@tempera.app',
      });

      vi.mocked(paymentService.getSubscriptionStatus).mockResolvedValueOnce({
        isVip: true,
        planId: 'tempera-chef-monthly',
        dailyAiQuotaRemaining: 999,
      } as any);

      const response = await app.inject({
        method: 'GET',
        url: '/payments/subscription-status',
        headers: {
          authorization: 'Bearer token-vip',
        },
      });

      expect(response.statusCode).toBe(200);
      const json = response.json();
      expect(json.isVip).toBe(true);
      expect(paymentService.getSubscriptionStatus).toHaveBeenCalledWith('user-vip-123');
    });

    it('deve rejeitar POST /payments/create-pix sem token com 401', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/payments/create-pix',
        payload: {
          planId: 'tempera-chef-monthly',
        },
      });

      expect(response.statusCode).toBe(401);
      expect(response.json()).toHaveProperty('code', 'AUTH_TOKEN_MISSING');
    });

    it('deve criar cobrança PIX com status 201 quando autenticado', async () => {
      mockFirebaseAuth.verifyIdToken.mockResolvedValueOnce({
        uid: 'user-vip-123',
        email: 'vip@tempera.app',
      });

      vi.mocked(paymentService.createPixCharge).mockResolvedValueOnce({
        paymentId: 'pix-charge-999',
        qrCodeText: '00020126580014br.gov.bcb.pix...',
        qrCodeBase64: 'data:image/png;base64,...',
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
      } as any);

      const response = await app.inject({
        method: 'POST',
        url: '/payments/create-pix',
        headers: {
          authorization: 'Bearer token-vip',
        },
        payload: {
          planId: 'tempera-chef-monthly',
        },
      });

      expect(response.statusCode).toBe(201);
      const json = response.json();
      expect(json.paymentId).toBe('pix-charge-999');
      expect(paymentService.createPixCharge).toHaveBeenCalledWith(
        'user-vip-123',
        'tempera-chef-monthly'
      );
    });

    it('deve rejeitar GET /payments/:paymentId/status sem token com 401', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/payments/pay_123/status',
      });

      expect(response.statusCode).toBe(401);
      expect(response.json()).toHaveProperty('code', 'AUTH_TOKEN_MISSING');
    });

    it('deve consultar status do pagamento com status 200 quando autenticado', async () => {
      mockFirebaseAuth.verifyIdToken.mockResolvedValueOnce({
        uid: 'user-vip-123',
        email: 'vip@tempera.app',
      });

      vi.mocked(paymentService.getPaymentStatus).mockResolvedValueOnce({
        paymentId: 'pay_123',
        status: 'approved',
        provider: 'asaas',
        providerStatus: 'RECEIVED',
      });

      const response = await app.inject({
        method: 'GET',
        url: '/payments/pay_123/status',
        headers: {
          authorization: 'Bearer token-vip',
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({
        paymentId: 'pay_123',
        status: 'approved',
        provider: 'asaas',
      });
      expect(paymentService.getPaymentStatus).toHaveBeenCalledWith('user-vip-123', 'pay_123');
    });
  });

  describe('POST /payments/webhook', () => {
    it('deve delegar webhook para paymentService.processWebhook com headers', async () => {
      vi.mocked(paymentService.processWebhook).mockResolvedValueOnce({
        received: true,
        result: {
          handled: true,
          uid: 'user-vip-123',
          planId: 'tempera-chef-monthly',
          paymentId: 'pay_123',
          action: 'subscription_approved',
        },
      });

      const response = await app.inject({
        method: 'POST',
        url: '/payments/webhook',
        headers: {
          'asaas-access-token': 'token-123',
        },
        payload: {
          event: 'PAYMENT_RECEIVED',
          payment: { id: 'pay_123' },
        },
      });

      expect(response.statusCode).toBe(200);
      expect(response.json().received).toBe(true);
      expect(paymentService.processWebhook).toHaveBeenCalledWith(
        { event: 'PAYMENT_RECEIVED', payment: { id: 'pay_123' } },
        expect.objectContaining({ 'asaas-access-token': 'token-123' })
      );
    });
  });
});
