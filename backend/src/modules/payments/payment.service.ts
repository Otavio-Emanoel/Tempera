import { getDb } from '../../config/firebase.js';
import { env } from '../../config/env.js';
import { AVAILABLE_PLANS } from './payment.schema.js';
import { mockPaymentProvider } from './providers/mock.provider.js';
import type {
  IPaymentProvider,
  PixChargeResponse,
  SubscriptionPlan,
  UserSubscriptionData,
} from './payment.interface.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export interface QuotaCheckResult {
  allowed: boolean;
  isPremium: boolean;
  usedToday: number;
  dailyLimit: number;
  remainingToday: number | 'unlimited';
}

export class PaymentService {
  private usersCollectionName = 'users';
  private paymentsCollectionName = 'payments';

  private get usersCollection() {
    return getDb().collection(this.usersCollectionName);
  }

  private get paymentsCollection() {
    return getDb().collection(this.paymentsCollectionName);
  }

  /**
   * Retorna o provedor de pagamento ativo configurado no ambiente.
   */
  getProvider(): IPaymentProvider {
    switch (env.PAYMENT_PROVIDER) {
      case 'mock':
      default:
        return mockPaymentProvider;
    }
  }

  /**
   * Retorna a lista de planos de assinatura disponíveis.
   */
  getAvailablePlans(): SubscriptionPlan[] {
    return Object.values(AVAILABLE_PLANS);
  }

  /**
   * Obtém os dados de assinatura e cota do usuário no Firestore.
   */
  async getSubscriptionStatus(uid: string): Promise<UserSubscriptionData> {
    const userDoc = await this.usersCollection.doc(uid).get();
    const today = new Date().toISOString().split('T')[0];

    const defaultSubscription: UserSubscriptionData = {
      tier: 'FREE',
      active: true,
      expiresAt: null,
      aiQuota: {
        dailyLimit: 3,
        usedToday: 0,
        lastResetDate: today,
        rewardedAdBonusToday: 0,
      },
    };

    if (!userDoc.exists) {
      return defaultSubscription;
    }

    const userData = userDoc.data();
    const sub = userData?.subscription as UserSubscriptionData | undefined;

    if (!sub) {
      return defaultSubscription;
    }

    // Verificar se a assinatura Premium expirou
    if (sub.tier === 'PREMIUM' && sub.expiresAt) {
      const isExpired = new Date(sub.expiresAt).getTime() < Date.now();
      if (isExpired) {
        sub.tier = 'FREE';
        sub.active = false;
        await this.usersCollection.doc(uid).set({ subscription: sub }, { merge: true });
      }
    }

    // Reset diário da cota se mudou o dia
    if (sub.aiQuota?.lastResetDate !== today) {
      sub.aiQuota = {
        dailyLimit: sub.aiQuota?.dailyLimit || 3,
        usedToday: 0,
        lastResetDate: today,
        rewardedAdBonusToday: 0,
      };
      await this.usersCollection.doc(uid).set({ subscription: sub }, { merge: true });
    }

    return sub;
  }

  /**
   * Valida e consome 1 crédito da cota diária de IA da Geladeira Inteligente.
   */
  async checkAndConsumeAiQuota(uid: string): Promise<QuotaCheckResult> {
    // Se o sistema de pagamentos estiver desativado no .env, libera ilimitado
    if (!env.PAYMENT_ENABLED) {
      return {
        allowed: true,
        isPremium: true,
        usedToday: 0,
        dailyLimit: 999,
        remainingToday: 'unlimited',
      };
    }

    const sub = await this.getSubscriptionStatus(uid);

    // Usuário Premium tem uso ilimitado
    if (sub.tier === 'PREMIUM') {
      return {
        allowed: true,
        isPremium: true,
        usedToday: sub.aiQuota.usedToday,
        dailyLimit: sub.aiQuota.dailyLimit,
        remainingToday: 'unlimited',
      };
    }

    const today = new Date().toISOString().split('T')[0];
    const effectiveLimit = sub.aiQuota.dailyLimit + (sub.aiQuota.rewardedAdBonusToday || 0);

    if (sub.aiQuota.usedToday >= effectiveLimit) {
      throw AppError.badRequest(
        `Você utilizou todos os seus ${effectiveLimit} créditos gratuitos de hoje. Desbloqueie mais 1 crédito assistindo a um vídeo curto de 15s ou assine o plano Tempera Chef Ilimitado!`,
        ErrorCode.AI_QUOTA_EXCEEDED,
        {
          usedToday: sub.aiQuota.usedToday,
          dailyLimit: effectiveLimit,
          isPremium: false,
        }
      );
    }

    // Debitar 1 crédito e persistir
    const newUsed = sub.aiQuota.usedToday + 1;
    sub.aiQuota.usedToday = newUsed;
    sub.aiQuota.lastResetDate = today;

    await this.usersCollection.doc(uid).set({ subscription: sub }, { merge: true });

    return {
      allowed: true,
      isPremium: false,
      usedToday: newUsed,
      dailyLimit: effectiveLimit,
      remainingToday: Math.max(0, effectiveLimit - newUsed),
    };
  }

  /**
   * Concede +1 receita de bônus na cota de hoje quando o usuário assiste a um anúncio premiado.
   */
  async grantRewardedAdBonus(uid: string): Promise<{ bonusCount: number; newRemainingToday: number }> {
    const sub = await this.getSubscriptionStatus(uid);
    const today = new Date().toISOString().split('T')[0];

    const currentBonus = sub.aiQuota.rewardedAdBonusToday || 0;
    const newBonus = currentBonus + 1;

    sub.aiQuota.rewardedAdBonusToday = newBonus;
    sub.aiQuota.lastResetDate = today;

    await this.usersCollection.doc(uid).set({ subscription: sub }, { merge: true });

    const effectiveLimit = sub.aiQuota.dailyLimit + newBonus;
    const remaining = Math.max(0, effectiveLimit - sub.aiQuota.usedToday);

    return {
      bonusCount: newBonus,
      newRemainingToday: remaining,
    };
  }

  /**
   * Gera uma cobrança PIX para o plano escolhido usando o provedor ativo.
   */
  async createPixCharge(uid: string, planId: string): Promise<PixChargeResponse> {
    const plan = AVAILABLE_PLANS[planId];
    if (!plan) {
      throw AppError.badRequest('Plano de assinatura inválido.', ErrorCode.BAD_REQUEST);
    }

    const provider = this.getProvider();
    const charge = await provider.createPixCharge(uid, plan);

    // Salvar cobrança pendente para auditoria e webhooks
    await this.paymentsCollection.doc(charge.paymentId).set({
      paymentId: charge.paymentId,
      uid,
      planId: plan.id,
      amountBrl: charge.amountBrl,
      status: 'pending',
      provider: provider.name,
      pixQrCodeBase64: charge.pixQrCodeBase64 ?? null,
      pixCopiaECola: charge.pixCopiaECola,
      createdAt: new Date().toISOString(),
      expiresAt: charge.expiresAt,
    });

    return charge;
  }

  /**
   * Ativa ou renova a assinatura Premium do usuário no Firestore.
   */
  async approveSubscription(uid: string, planId: string, durationDays: number): Promise<UserSubscriptionData> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000).toISOString();

    const subscription: UserSubscriptionData = {
      tier: 'PREMIUM',
      active: true,
      planId,
      startedAt: now.toISOString(),
      expiresAt,
      aiQuota: {
        dailyLimit: 9999,
        usedToday: 0,
        lastResetDate: now.toISOString().split('T')[0],
        rewardedAdBonusToday: 0,
      },
    };

    await this.usersCollection.doc(uid).set({ subscription }, { merge: true });
    return subscription;
  }

  /**
   * Endpoint Sandbox para aprovação instantânea de pagamentos de teste no ambiente local do TCC.
   */
  async mockApprovePayment(paymentId: string): Promise<{ success: boolean; subscription: UserSubscriptionData }> {
    // Regra de segurança: Bloquear aprovação de sandbox em ambiente de produção com gateway real
    if (env.NODE_ENV === 'production' && env.PAYMENT_PROVIDER !== 'mock') {
      throw AppError.forbidden(
        'O endpoint de aprovação Sandbox está desabilitado em ambiente de produção.',
        ErrorCode.AUTH_FORBIDDEN_ADMIN
      );
    }

    const paymentDoc = await this.paymentsCollection.doc(paymentId).get();

    if (!paymentDoc.exists) {
      throw AppError.notFound('Cobrança não encontrada.', ErrorCode.NOT_FOUND);
    }

    const paymentData = paymentDoc.data()!;
    const plan = AVAILABLE_PLANS[paymentData.planId] || AVAILABLE_PLANS['tempera-chef-monthly'];

    const sub = await this.approveSubscription(paymentData.uid, plan.id, plan.durationDays);

    await this.paymentsCollection.doc(paymentId).set(
      {
        status: 'approved',
        approvedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    return {
      success: true,
      subscription: sub,
    };
  }
}

export const paymentService = new PaymentService();
