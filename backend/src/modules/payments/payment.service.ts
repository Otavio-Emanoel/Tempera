import { getDb } from '../../config/firebase.js';
import { env } from '../../config/env.js';
import { AVAILABLE_PLANS, sanitizeAndValidateCpfCnpj } from './payment.schema.js';
import { mockPaymentProvider } from './providers/mock.provider.js';
import { asaasPaymentProvider } from './providers/asaas.provider.js';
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

  private getRuntimeMeta(hasCpfCnpj: boolean) {
    return {
      hasCpfCnpj,
      paymentProvider: env.PAYMENT_PROVIDER,
      sandboxMode:
        env.PAYMENT_PROVIDER === 'mock' ||
        (env.PAYMENT_PROVIDER === 'asaas' ? asaasPaymentProvider.isSandboxMode() : env.ASAAS_ENVIRONMENT !== 'production'),
    };
  }

  /**
   * Retorna o provedor de pagamento ativo configurado no ambiente.
   */
  getProvider(): IPaymentProvider {
    switch (env.PAYMENT_PROVIDER) {
      case 'asaas':
        return asaasPaymentProvider;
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
      return {
        ...defaultSubscription,
        ...this.getRuntimeMeta(false),
      };
    }

    const userData = userDoc.data();
    const hasCpfCnpj = Boolean(userData?.asaasCustomerId || userData?.cpfCnpj);
    const meta = this.getRuntimeMeta(hasCpfCnpj);
    const sub = userData?.subscription as UserSubscriptionData | undefined;

    if (!sub) {
      return {
        ...defaultSubscription,
        ...meta,
      };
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

    return {
      ...sub,
      ...meta,
    };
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
    const { hasCpfCnpj: _h, paymentProvider: _p, sandboxMode: _s, ...persistedSub } = sub;
    persistedSub.aiQuota = {
      ...persistedSub.aiQuota,
      usedToday: newUsed,
      lastResetDate: today,
    };

    await this.usersCollection.doc(uid).set({ subscription: persistedSub }, { merge: true });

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

    const { hasCpfCnpj: _h, paymentProvider: _p, sandboxMode: _s, ...persistedSub } = sub;
    persistedSub.aiQuota = {
      ...persistedSub.aiQuota,
      rewardedAdBonusToday: newBonus,
      lastResetDate: today,
    };

    await this.usersCollection.doc(uid).set({ subscription: persistedSub }, { merge: true });

    const effectiveLimit = persistedSub.aiQuota.dailyLimit + newBonus;
    const remaining = Math.max(0, effectiveLimit - persistedSub.aiQuota.usedToday);

    return {
      bonusCount: newBonus,
      newRemainingToday: remaining,
    };
  }

  /**
   * Gera uma cobrança PIX para o plano escolhido usando o provedor ativo.
   */
  async createPixCharge(
    uid: string,
    planId: string,
    options?: { cpfCnpj?: string }
  ): Promise<PixChargeResponse> {
    const plan = AVAILABLE_PLANS[planId];
    if (!plan) {
      throw AppError.badRequest('Plano de assinatura inválido.', ErrorCode.BAD_REQUEST);
    }

    let cleanCpfCnpj: string | null = null;
    if (options?.cpfCnpj) {
      cleanCpfCnpj = sanitizeAndValidateCpfCnpj(options.cpfCnpj);
      if (!cleanCpfCnpj) {
        throw AppError.badRequest(
          'CPF ou CNPJ inválido. Informe 11 dígitos (CPF) ou 14 dígitos (CNPJ).',
          ErrorCode.VALIDATION_ERROR
        );
      }
    }

    const userDoc = await this.usersCollection.doc(uid).get();
    const userData = userDoc.exists ? userDoc.data() : undefined;

    const provider = this.getProvider();
    const charge = await provider.createPixCharge(uid, plan, {
      name: userData?.displayName,
      email: userData?.email,
      cpfCnpj: cleanCpfCnpj || userData?.cpfCnpj || null,
      existingCustomerId: userData?.asaasCustomerId || null,
    });

    const userUpdates: Record<string, string> = {};
    if (charge.asaasCustomerId && charge.asaasCustomerId !== userData?.asaasCustomerId) {
      userUpdates.asaasCustomerId = charge.asaasCustomerId;
    }
    if (cleanCpfCnpj && cleanCpfCnpj !== userData?.cpfCnpj) {
      userUpdates.cpfCnpj = cleanCpfCnpj;
    }
    if (Object.keys(userUpdates).length > 0) {
      await this.usersCollection.doc(uid).set(userUpdates, { merge: true });
    }

    // Salvar cobrança pendente para auditoria, polling e webhooks
    await this.paymentsCollection.doc(charge.paymentId).set({
      paymentId: charge.paymentId,
      uid,
      planId: plan.id,
      amountBrl: charge.amountBrl,
      status: 'pending',
      provider: provider.name,
      sandboxMode: charge.sandboxMode ?? provider.name === 'mock',
      invoiceUrl: charge.invoiceUrl ?? null,
      asaasCustomerId: charge.asaasCustomerId ?? null,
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
  async approveSubscription(
    uid: string,
    planId: string,
    durationDays: number,
    paymentId?: string
  ): Promise<UserSubscriptionData> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000).toISOString();

    const subscription: UserSubscriptionData = {
      tier: 'PREMIUM',
      active: true,
      planId,
      ...(paymentId ? { lastPaymentId: paymentId } : {}),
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

  private async approvePaymentRecord(
    paymentId: string,
    uid: string,
    planId: string,
    providerStatus?: string
  ): Promise<{ alreadyApproved: boolean; subscription: UserSubscriptionData }> {
    const paymentRef = this.paymentsCollection.doc(paymentId);
    const paymentDoc = await paymentRef.get();

    if (paymentDoc.exists && paymentDoc.data()?.status === 'approved') {
      return {
        alreadyApproved: true,
        subscription: await this.getSubscriptionStatus(uid),
      };
    }

    const plan = AVAILABLE_PLANS[planId] || AVAILABLE_PLANS['tempera-chef-monthly'];
    const subscription = await this.approveSubscription(uid, plan.id, plan.durationDays, paymentId);

    await paymentRef.set(
      {
        status: 'approved',
        approvedAt: new Date().toISOString(),
        ...(providerStatus ? { providerStatus } : {}),
      },
      { merge: true }
    );

    return { alreadyApproved: false, subscription };
  }

  /**
   * Consulta o status de uma cobrança PIX e sincroniza com o Asaas quando pendente.
   */
  async getPaymentStatus(uid: string, paymentId: string): Promise<{
    paymentId: string;
    status: 'pending' | 'approved' | 'expired' | 'cancelled';
    provider?: string;
    providerStatus?: string;
    approvedAt?: string;
    subscription?: UserSubscriptionData;
  }> {
    const paymentRef = this.paymentsCollection.doc(paymentId);
    const paymentDoc = await paymentRef.get();

    if (!paymentDoc.exists) {
      throw AppError.notFound('Cobrança não encontrada.', ErrorCode.NOT_FOUND);
    }

    const paymentData = paymentDoc.data()!;
    if (paymentData.uid && paymentData.uid !== uid) {
      throw AppError.forbidden(
        'Você não tem permissão para consultar esta cobrança.',
        ErrorCode.AUTH_FORBIDDEN_ADMIN
      );
    }

    if (paymentData.status === 'approved') {
      return {
        paymentId,
        status: 'approved',
        provider: paymentData.provider,
        providerStatus: paymentData.providerStatus,
        approvedAt: paymentData.approvedAt,
        subscription: await this.getSubscriptionStatus(uid),
      };
    }

    if (paymentData.status === 'pending' && paymentData.provider === 'asaas') {
      const remote = await asaasPaymentProvider.getPaymentStatus(paymentId);

      if (remote.status === 'approved') {
        const { subscription } = await this.approvePaymentRecord(
          paymentId,
          paymentData.uid,
          paymentData.planId,
          remote.providerStatus
        );
        return {
          paymentId,
          status: 'approved',
          provider: paymentData.provider,
          providerStatus: remote.providerStatus,
          approvedAt: new Date().toISOString(),
          subscription,
        };
      }

      if (remote.status === 'expired' || remote.status === 'cancelled') {
        await paymentRef.set(
          {
            status: remote.status,
            ...(remote.providerStatus ? { providerStatus: remote.providerStatus } : {}),
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
        return {
          paymentId,
          status: remote.status,
          provider: paymentData.provider,
          providerStatus: remote.providerStatus,
        };
      }

      return {
        paymentId,
        status: 'pending',
        provider: paymentData.provider,
        providerStatus: remote.providerStatus,
      };
    }

    return {
      paymentId,
      status: (paymentData.status || 'pending') as 'pending' | 'approved' | 'expired' | 'cancelled',
      provider: paymentData.provider,
      providerStatus: paymentData.providerStatus,
    };
  }

  /**
   * Processa webhooks do provedor ativo de forma idempotente.
   */
  async processWebhook(
    payload: any,
    headers?: Record<string, string | string[] | undefined>
  ) {
    const provider = this.getProvider();
    const result = await provider.handleWebhook(payload, headers);

    if (!result.handled) {
      return { received: true, result };
    }

    let uid = result.uid;
    let planId = result.planId;
    const paymentRef = result.paymentId ? this.paymentsCollection.doc(result.paymentId) : null;

    if (paymentRef) {
      const paymentDoc = await paymentRef.get();
      if (paymentDoc.exists) {
        const data = paymentDoc.data()!;
        uid = data.uid || uid;
        planId = data.planId || planId;
      }
    }

    if (result.action === 'subscription_approved' && uid && planId) {
      if (result.paymentId) {
        await this.approvePaymentRecord(result.paymentId, uid, planId, result.providerStatus);
      } else {
        const plan = AVAILABLE_PLANS[planId] || AVAILABLE_PLANS['tempera-chef-monthly'];
        await this.approveSubscription(uid, plan.id, plan.durationDays);
      }
    } else if (result.action === 'subscription_cancelled') {
      if (paymentRef) {
        await paymentRef.set(
          {
            status: 'cancelled',
            cancelledAt: new Date().toISOString(),
            ...(result.providerStatus ? { providerStatus: result.providerStatus } : {}),
          },
          { merge: true }
        );
      }

      if (uid) {
        const userDoc = await this.usersCollection.doc(uid).get();
        const userSub = userDoc.exists ? (userDoc.data()?.subscription as UserSubscriptionData | undefined) : undefined;
        if (
          userSub?.tier === 'PREMIUM' &&
          (!result.paymentId || !userSub.lastPaymentId || userSub.lastPaymentId === result.paymentId)
        ) {
          await this.usersCollection.doc(uid).set(
            {
              subscription: {
                ...userSub,
                tier: 'FREE',
                active: false,
                expiresAt: null,
              },
            },
            { merge: true }
          );
        }
      }
    } else if (result.action === 'payment_expired' && paymentRef) {
      await paymentRef.set(
        {
          status: 'expired',
          updatedAt: new Date().toISOString(),
          ...(result.providerStatus ? { providerStatus: result.providerStatus } : {}),
        },
        { merge: true }
      );
    }

    return { received: true, result };
  }

  /**
   * Endpoint Sandbox para aprovação instantânea de pagamentos de teste (Mock ou Asaas Sandbox).
   */
  async mockApprovePayment(paymentId: string): Promise<{ success: boolean; subscription: UserSubscriptionData }> {
    if (
      (env.NODE_ENV === 'production' && env.PAYMENT_PROVIDER !== 'mock') ||
      (env.PAYMENT_PROVIDER === 'asaas' && !asaasPaymentProvider.isSandboxMode())
    ) {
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
    if (paymentData.provider === 'asaas' && asaasPaymentProvider.isSandboxMode()) {
      await asaasPaymentProvider.confirmSandboxPayment(paymentId, Number(paymentData.amountBrl || 0));
    }

    const { subscription } = await this.approvePaymentRecord(
      paymentId,
      paymentData.uid,
      paymentData.planId,
      paymentData.provider === 'asaas' ? 'RECEIVED_IN_CASH' : 'MOCK_APPROVED'
    );

    return {
      success: true,
      subscription,
    };
  }
}

export const paymentService = new PaymentService();
