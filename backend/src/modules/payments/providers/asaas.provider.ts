import { timingSafeEqual } from 'node:crypto';
import { env } from '../../../config/env.js';
import { AppError } from '../../../errors/AppError.js';
import { ErrorCode } from '../../../errors/errorCodes.js';
import { sanitizeAndValidateCpfCnpj } from '../payment.schema.js';
import type {
  IPaymentProvider,
  PaymentCustomerContext,
  PaymentStatusCheckResult,
  PixChargeResponse,
  SubscriptionPlan,
  WebhookResult,
} from '../payment.interface.js';

interface AsaasCustomerResponse {
  id: string;
  cpfCnpj?: string | null;
}

interface AsaasPaymentResponse {
  id: string;
  value?: number;
  status?: string;
  invoiceUrl?: string | null;
}

interface AsaasPixQrCodeResponse {
  encodedImage?: string;
  payload: string;
  expirationDate?: string;
}

const APPROVED_STATUSES = new Set(['RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH']);
const CANCELLED_STATUSES = new Set([
  'REFUNDED',
  'REFUND_REQUESTED',
  'CHARGEBACK_REQUESTED',
  'CHARGEBACK_DISPUTE',
  'DELETED',
]);

/**
 * Provedor de pagamentos PIX via Asaas API v3 (Sandbox e Produção).
 */
export class AsaasPaymentProvider implements IPaymentProvider {
  name = 'asaas';

  private normalizeApiKeyCandidate(value?: string): string {
    if (!value) return '';
    let normalized = value.trim().replace(/^['"]|['"]$/g, '');
    if (normalized.startsWith('\\$')) {
      normalized = normalized.slice(1);
    }
    if (normalized.startsWith('$$')) {
      normalized = normalized.slice(1);
    }
    if (/^aact_(prod|hmlg|sandbox)_/.test(normalized)) {
      normalized = `$${normalized}`;
    }
    return normalized;
  }

  private resolveConfiguredApiKey(): string {
    const direct = this.normalizeApiKeyCandidate(env.ASAAS_API_KEY);
    if (direct && (direct.startsWith('$aact_') || !env.ASAAS_API_KEY_B64)) {
      return direct;
    }

    const b64Raw = env.ASAAS_API_KEY_B64?.trim().replace(/^['"]|['"]$/g, '') || '';
    if (b64Raw) {
      try {
        const decoded = Buffer.from(b64Raw, 'base64').toString('utf8');
        const normalized = this.normalizeApiKeyCandidate(decoded);
        if (normalized) return normalized;
      } catch {
        // Ignora Base64 inválido
      }
    }

    return direct;
  }

  private getApiKey(): string {
    const raw = this.resolveConfiguredApiKey();
    if (!raw) {
      throw new AppError(
        503,
        ErrorCode.AUTH_SERVICE_UNCONFIGURED,
        'Gateway Asaas não configurado. Defina ASAAS_API_KEY no arquivo backend/.env.'
      );
    }
    return raw;
  }

  isSandboxMode(): boolean {
    if (env.ASAAS_BASE_URL) {
      return env.ASAAS_BASE_URL.includes('sandbox');
    }
    const key = this.resolveConfiguredApiKey();
    if (key.startsWith('$aact_prod_')) {
      return false;
    }
    if (key.startsWith('$aact_hmlg_')) {
      return true;
    }
    return env.ASAAS_ENVIRONMENT !== 'production';
  }

  private getBaseUrl(): string {
    if (env.ASAAS_BASE_URL) {
      return env.ASAAS_BASE_URL.replace(/\/+$/, '');
    }
    return this.isSandboxMode()
      ? 'https://api-sandbox.asaas.com/v3'
      : 'https://api.asaas.com/v3';
  }

  private getTodayBrtDate(): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  }

  private parseAsaasExpiration(raw?: string | null): string {
    if (raw) {
      const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw.trim())
        ? `${raw.trim().replace(' ', 'T')}-03:00`
        : raw.trim();
      const parsed = new Date(normalized);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toISOString();
      }
    }
    return new Date(Date.now() + 30 * 60 * 1000).toISOString();
  }

  private timingSafeCompare(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return timingSafeEqual(bufA, bufB);
  }

  private extractHeaderValue(
    headers: Record<string, string | string[] | undefined> | undefined,
    headerName: string
  ): string | undefined {
    if (!headers) return undefined;
    const target = headerName.toLowerCase();
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() === target) {
        return Array.isArray(value) ? value[0] : value;
      }
    }
    return undefined;
  }

  private mapRemoteStatus(remoteStatus?: string): PaymentStatusCheckResult['status'] {
    const normalized = String(remoteStatus || '').toUpperCase();
    if (APPROVED_STATUSES.has(normalized)) return 'approved';
    if (normalized === 'OVERDUE') return 'expired';
    if (CANCELLED_STATUSES.has(normalized)) return 'cancelled';
    return 'pending';
  }

  private async asaasRequest<T>(path: string, init?: RequestInit): Promise<T> {
    const apiKey = this.getApiKey();
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'User-Agent': 'TemperaApp/1.0',
      access_token: apiKey,
    };

    if (init?.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    let response: Response;
    try {
      response = await fetch(`${this.getBaseUrl()}${path}`, {
        ...init,
        headers,
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new AppError(
        502,
        ErrorCode.INTERNAL_SERVER_ERROR,
        'Não foi possível conectar ao gateway Asaas no momento. Tente novamente em instantes.'
      );
    }

    const rawText = await response.text();
    let data: any = null;
    try {
      data = rawText ? JSON.parse(rawText) : null;
    } catch {
      data = null;
    }

    if (!response.ok) {
      const firstError = data?.errors?.[0]?.description;
      console.error(
        `[Asaas] HTTP ${response.status} em ${init?.method || 'GET'} ${path}:`,
        firstError || rawText?.slice(0, 300) || 'sem detalhes'
      );
      if (response.status === 400 || response.status === 422) {
        throw AppError.badRequest(
          firstError || 'Dados inválidos para cobrança Asaas.',
          ErrorCode.VALIDATION_ERROR
        );
      }
      if (response.status === 401 || response.status === 403) {
        throw new AppError(
          502,
          ErrorCode.INTERNAL_SERVER_ERROR,
          'Credenciais da API Asaas inválidas ou sem permissão. Verifique ASAAS_API_KEY e ASAAS_ENVIRONMENT.'
        );
      }
      throw new AppError(
        502,
        ErrorCode.INTERNAL_SERVER_ERROR,
        firstError || 'Erro ao comunicar com o gateway Asaas.'
      );
    }

    return data as T;
  }

  private async ensureCustomer(uid: string, customer?: PaymentCustomerContext): Promise<string> {
    if (customer?.existingCustomerId) {
      return customer.existingCustomerId;
    }

    let cleanCpfCnpj: string | null = null;
    if (customer?.cpfCnpj) {
      cleanCpfCnpj = sanitizeAndValidateCpfCnpj(customer.cpfCnpj);
      if (!cleanCpfCnpj) {
        throw AppError.badRequest(
          'CPF ou CNPJ inválido. Verifique os dígitos informados.',
          ErrorCode.VALIDATION_ERROR
        );
      }
    }

    const existingList = await this.asaasRequest<{ data?: AsaasCustomerResponse[] }>(
      `/customers?externalReference=${encodeURIComponent(uid)}`
    );
    const found = existingList?.data?.[0];

    if (found?.id) {
      if (found.cpfCnpj) {
        return found.id;
      }
      if (cleanCpfCnpj) {
        await this.asaasRequest(`/customers/${encodeURIComponent(found.id)}`, {
          method: 'POST',
          body: JSON.stringify({ cpfCnpj: cleanCpfCnpj }),
        });
        return found.id;
      }
    }

    if (!cleanCpfCnpj) {
      throw AppError.badRequest(
        'Informe um CPF ou CNPJ válido para gerar a cobrança PIX via Asaas.',
        ErrorCode.VALIDATION_ERROR
      );
    }

    const created = await this.asaasRequest<AsaasCustomerResponse>('/customers', {
      method: 'POST',
      body: JSON.stringify({
        name: (customer?.name || 'Cliente Tempera').trim().slice(0, 100) || 'Cliente Tempera',
        ...(customer?.email ? { email: customer.email } : {}),
        cpfCnpj: cleanCpfCnpj,
        externalReference: uid,
        notificationDisabled: true,
      }),
    });

    return created.id;
  }

  async createPixCharge(
    uid: string,
    plan: SubscriptionPlan,
    customer?: PaymentCustomerContext
  ): Promise<PixChargeResponse> {
    let customerId = await this.ensureCustomer(uid, customer);

    const createPaymentForCustomer = (targetCustomerId: string) =>
      this.asaasRequest<AsaasPaymentResponse>('/payments', {
        method: 'POST',
        body: JSON.stringify({
          customer: targetCustomerId,
          billingType: 'PIX',
          value: plan.priceBrl,
          dueDate: this.getTodayBrtDate(),
          description: `Assinatura Tempera - ${plan.name}`,
          externalReference: `tempera:${uid}:${plan.id}`,
        }),
      });

    let payment: AsaasPaymentResponse;
    try {
      payment = await createPaymentForCustomer(customerId);
    } catch (err) {
      // Se havia customerId salvo de outro ambiente (ex.: Sandbox -> Produção), resolve novamente
      if (customer?.existingCustomerId && err instanceof AppError && err.statusCode === 400) {
        customerId = await this.ensureCustomer(uid, {
          ...customer,
          existingCustomerId: undefined,
        });
        payment = await createPaymentForCustomer(customerId);
      } else {
        throw err;
      }
    }

    const qr = await this.asaasRequest<AsaasPixQrCodeResponse>(
      `/payments/${encodeURIComponent(payment.id)}/pixQrCode`
    );

    const pixQrCodeBase64 = qr.encodedImage
      ? qr.encodedImage.startsWith('data:')
        ? qr.encodedImage
        : `data:image/png;base64,${qr.encodedImage}`
      : undefined;

    return {
      paymentId: payment.id,
      planId: plan.id,
      amountBrl: Number(payment.value ?? plan.priceBrl),
      pixQrCodeBase64,
      pixCopiaECola: qr.payload,
      invoiceUrl: payment.invoiceUrl ?? null,
      provider: 'asaas',
      sandboxMode: this.isSandboxMode(),
      asaasCustomerId: customerId,
      expiresAt: this.parseAsaasExpiration(qr.expirationDate),
      status: 'pending',
    };
  }

  async getPaymentStatus(paymentId: string): Promise<PaymentStatusCheckResult> {
    const data = await this.asaasRequest<{ status?: string }>(
      `/payments/${encodeURIComponent(paymentId)}/status`
    );
    return {
      status: this.mapRemoteStatus(data?.status),
      providerStatus: data?.status,
    };
  }

  async confirmSandboxPayment(paymentId: string, amountBrl: number): Promise<void> {
    if (!this.isSandboxMode()) {
      throw AppError.forbidden(
        'Confirmação manual só é permitida no ambiente Asaas Sandbox.',
        ErrorCode.AUTH_FORBIDDEN_ADMIN
      );
    }

    await this.asaasRequest(`/payments/${encodeURIComponent(paymentId)}/receiveInCash`, {
      method: 'POST',
      body: JSON.stringify({
        paymentDate: this.getTodayBrtDate(),
        value: amountBrl,
        notifyCustomer: false,
      }),
    });
  }

  async handleWebhook(
    payload: any,
    headers?: Record<string, string | string[] | undefined>
  ): Promise<WebhookResult> {
    const configuredToken = env.ASAAS_WEBHOOK_TOKEN?.trim();
    if (configuredToken) {
      const incomingToken = this.extractHeaderValue(headers, 'asaas-access-token') || '';
      if (!incomingToken || !this.timingSafeCompare(incomingToken, configuredToken)) {
        throw AppError.unauthorized(
          'Token de autenticação do webhook Asaas inválido.',
          ErrorCode.AUTH_UNAUTHORIZED
        );
      }
    }

    const event = String(payload?.event || '').toUpperCase();
    const payment = payload?.payment;
    const paymentId: string | undefined = payment?.id;
    const providerStatus: string | undefined = payment?.status;

    let uid: string | undefined;
    let planId: string | undefined;
    if (typeof payment?.externalReference === 'string') {
      const match = payment.externalReference.match(/^tempera:([^:]+):(.+)$/);
      if (match) {
        uid = match[1];
        planId = match[2];
      }
    }

    if (
      event === 'PAYMENT_RECEIVED' ||
      event === 'PAYMENT_CONFIRMED' ||
      event === 'PAYMENT_RECEIVED_IN_CASH'
    ) {
      return {
        handled: true,
        uid,
        planId,
        paymentId,
        providerStatus,
        action: 'subscription_approved',
      };
    }

    if (
      event === 'PAYMENT_REFUNDED' ||
      event === 'PAYMENT_DELETED' ||
      event === 'PAYMENT_CHARGEBACK_REQUESTED'
    ) {
      return {
        handled: true,
        uid,
        planId,
        paymentId,
        providerStatus,
        action: 'subscription_cancelled',
      };
    }

    if (event === 'PAYMENT_OVERDUE') {
      return {
        handled: true,
        uid,
        planId,
        paymentId,
        providerStatus,
        action: 'payment_expired',
      };
    }

    return {
      handled: false,
      paymentId,
      providerStatus,
      action: 'unknown',
    };
  }
}

export const asaasPaymentProvider = new AsaasPaymentProvider();
