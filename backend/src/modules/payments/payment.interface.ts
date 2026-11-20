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
  lastPaymentId?: string | null;
  expiresAt: string | null;
  startedAt?: string;
  hasCpfCnpj?: boolean;
  paymentProvider?: string;
  sandboxMode?: boolean;
  aiQuota: {
    dailyLimit: number;
    usedToday: number;
    lastResetDate: string;
    rewardedAdBonusToday: number;
  };
}

export interface PaymentCustomerContext {
  name?: string | null;
  email?: string | null;
  cpfCnpj?: string | null;
  existingCustomerId?: string | null;
}

export interface PixChargeResponse {
  paymentId: string;
  planId: string;
  amountBrl: number;
  pixQrCodeBase64?: string;
  pixCopiaECola: string;
  invoiceUrl?: string | null;
  provider?: string;
  sandboxMode?: boolean;
  asaasCustomerId?: string | null;
  expiresAt: string;
  status: 'pending' | 'approved' | 'expired' | 'cancelled';
}

export interface PaymentStatusCheckResult {
  status: 'pending' | 'approved' | 'expired' | 'cancelled';
  providerStatus?: string;
}

export interface WebhookResult {
  handled: boolean;
  uid?: string;
  planId?: string;
  paymentId?: string;
  providerStatus?: string;
  action: 'subscription_approved' | 'subscription_cancelled' | 'payment_expired' | 'unknown';
}

/**
 * Interface Agnóstica para Provedores de Pagamento (Strategy Pattern).
 * Permite alternar entre Mock local, Asaas, Mercado Pago, Stripe ou RevenueCat com 0 acoplamento.
 */
export interface IPaymentProvider {
  name: string;
  createPixCharge(
    uid: string,
    plan: SubscriptionPlan,
    customer?: PaymentCustomerContext
  ): Promise<PixChargeResponse>;
  handleWebhook(
    payload: any,
    headers?: Record<string, string | string[] | undefined>
  ): Promise<WebhookResult>;
  getPaymentStatus?(paymentId: string): Promise<PaymentStatusCheckResult>;
  confirmSandboxPayment?(paymentId: string, amountBrl: number): Promise<void>;
}
