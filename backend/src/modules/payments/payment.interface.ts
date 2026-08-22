export type SubscriptionTier = 'FREE' | 'PREMIUM';

export type PlanPeriod = 'monthly' | 'annual';

export interface SubscriptionPlan {
  id: string;
  name: string;
  period: PlanPeriod;
  priceBrl: number;
  description: string;
  features: string[];
  durationDays: number;
}

export interface UserSubscriptionData {
  tier: SubscriptionTier;
  active: boolean;
  planId?: string;
  expiresAt: string | null;
  startedAt?: string;
  aiQuota: {
    dailyLimit: number;
    usedToday: number;
    lastResetDate: string;
    rewardedAdBonusToday: number;
  };
}

export interface PixChargeResponse {
  paymentId: string;
  planId: string;
  amountBrl: number;
  pixQrCodeBase64?: string;
  pixCopiaECola: string;
  expiresAt: string;
  status: 'pending' | 'approved' | 'expired';
}

export interface WebhookResult {
  handled: boolean;
  uid?: string;
  planId?: string;
  action: 'subscription_approved' | 'subscription_cancelled' | 'unknown';
}

/**
 * Interface Agnóstica para Provedores de Pagamento (Strategy Pattern).
 * Permite alternar entre Mock local, Mercado Pago, Stripe ou RevenueCat com 0 acoplamento.
 */
export interface IPaymentProvider {
  name: string;
  createPixCharge(uid: string, plan: SubscriptionPlan): Promise<PixChargeResponse>;
  handleWebhook(payload: any, headers?: Record<string, string>): Promise<WebhookResult>;
}
