import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PaymentService } from './payment.service.js';
import * as firebaseConfig from '../../config/firebase.js';
import { AppError } from '../../errors/AppError.js';

vi.mock('../../config/firebase.js', () => ({
  getDb: vi.fn(),
}));

describe('PaymentService', () => {
  let paymentService: PaymentService;
  let mockUserDoc: any;
  let mockPaymentDoc: any;
  let mockUsersCollection: any;
  let mockPaymentsCollection: any;
  let mockDb: any;

  beforeEach(() => {
    vi.clearAllMocks();
    paymentService = new PaymentService();

    mockUserDoc = {
      exists: true,
      data: vi.fn().mockReturnValue({
        uid: 'user-test-123',
        subscription: {
          tier: 'FREE',
          active: true,
          expiresAt: null,
          aiQuota: {
            dailyLimit: 3,
            usedToday: 0,
            lastResetDate: new Date().toISOString().split('T')[0],
            rewardedAdBonusToday: 0,
          },
        },
      }),
      set: vi.fn().mockResolvedValue(undefined),
    };

    mockPaymentDoc = {
      exists: true,
      data: vi.fn().mockReturnValue({
        paymentId: 'mock-pix-123',
        uid: 'user-test-123',
        planId: 'tempera-chef-monthly',
        status: 'pending',
      }),
      set: vi.fn().mockResolvedValue(undefined),
    };

    mockUsersCollection = {
      doc: vi.fn().mockReturnValue({
        get: vi.fn().mockResolvedValue(mockUserDoc),
        set: mockUserDoc.set,
      }),
    };

    mockPaymentsCollection = {
      doc: vi.fn().mockReturnValue({
        get: vi.fn().mockResolvedValue(mockPaymentDoc),
        set: mockPaymentDoc.set,
      }),
    };

    mockDb = {
      collection: vi.fn((name: string) => {
        if (name === 'users') return mockUsersCollection;
        if (name === 'payments') return mockPaymentsCollection;
        return { doc: vi.fn() };
      }),
    };

    vi.mocked(firebaseConfig.getDb).mockReturnValue(mockDb as any);
  });

  describe('checkAndConsumeAiQuota', () => {
    it('deve permitir consumir cota de IA para usuário gratuito com créditos disponíveis', async () => {
      const result = await paymentService.checkAndConsumeAiQuota('user-test-123');

      expect(result.allowed).toBe(true);
      expect(result.isPremium).toBe(false);
      expect(result.usedToday).toBe(1);
      expect(result.remainingToday).toBe(2);
      expect(mockUserDoc.set).toHaveBeenCalled();
    });

    it('deve bloquear e lançar AppError quando o usuário gratuito atinge o limite diário de 3 receitas', async () => {
      mockUserDoc.data.mockReturnValue({
        uid: 'user-test-123',
        subscription: {
          tier: 'FREE',
          active: true,
          aiQuota: {
            dailyLimit: 3,
            usedToday: 3,
            lastResetDate: new Date().toISOString().split('T')[0],
            rewardedAdBonusToday: 0,
          },
        },
      });

      await expect(paymentService.checkAndConsumeAiQuota('user-test-123')).rejects.toThrow(AppError);
    });

    it('deve permitir uso ilimitado quando o usuário é PREMIUM', async () => {
      mockUserDoc.data.mockReturnValue({
        uid: 'user-test-123',
        subscription: {
          tier: 'PREMIUM',
          active: true,
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
          aiQuota: {
            dailyLimit: 9999,
            usedToday: 10,
            lastResetDate: new Date().toISOString().split('T')[0],
          },
        },
      });

      const result = await paymentService.checkAndConsumeAiQuota('user-test-123');
      expect(result.isPremium).toBe(true);
      expect(result.remainingToday).toBe('unlimited');
    });
  });

  describe('grantRewardedAdBonus', () => {
    it('deve adicionar +1 crédito de bônus na cota de hoje', async () => {
      const result = await paymentService.grantRewardedAdBonus('user-test-123');
      expect(result.bonusCount).toBe(1);
      expect(result.newRemainingToday).toBe(4);
    });
  });

  describe('mockApprovePayment', () => {
    it('deve aprovar pagamento no sandbox e ativar assinatura PREMIUM', async () => {
      const result = await paymentService.mockApprovePayment('mock-pix-123');
      expect(result.success).toBe(true);
      expect(result.subscription.tier).toBe('PREMIUM');
      expect(result.subscription.active).toBe(true);
      expect(mockPaymentDoc.set).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'approved' }),
        { merge: true }
      );
    });

    it('deve lançar AppError quando a cobrança não for encontrada', async () => {
      mockPaymentDoc.exists = false;
      await expect(paymentService.mockApprovePayment('non-existent')).rejects.toThrow(AppError);
    });
  });

  describe('createPixCharge', () => {
    it('deve persistir pixQrCodeBase64 e pixCopiaECola no documento da cobrança', async () => {
      const charge = await paymentService.createPixCharge('user-test-123', 'tempera-chef-monthly');

      expect(charge.paymentId).toBeTruthy();
      expect(charge.pixCopiaECola).toBeTruthy();
      expect(mockPaymentDoc.set).toHaveBeenCalledWith(
        expect.objectContaining({
          paymentId: charge.paymentId,
          uid: 'user-test-123',
          planId: 'tempera-chef-monthly',
          pixCopiaECola: charge.pixCopiaECola,
          pixQrCodeBase64: charge.pixQrCodeBase64 ?? null,
        })
      );
    });
  });
});
