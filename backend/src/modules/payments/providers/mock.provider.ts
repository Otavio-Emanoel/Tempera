import { randomUUID } from 'node:crypto';
import type {
  IPaymentProvider,
  PixChargeResponse,
  SubscriptionPlan,
  WebhookResult,
} from '../payment.interface.js';

export class MockPaymentProvider implements IPaymentProvider {
  name = 'mock';

  async createPixCharge(uid: string, plan: SubscriptionPlan): Promise<PixChargeResponse> {
    const paymentId = `mock-pix-${Date.now()}-${randomUUID().slice(0, 8)}`;
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 minutos

    // Chave PIX copia e cola simulada no formato padrão EMVCo do Banco Central
    const pixCopiaECola = `00020126580014br.gov.bcb.pix0136${paymentId}520400005303986540${plan.priceBrl.toFixed(2)}5802BR5913TemperaApp6009SaoPaulo62070503***6304MOCK`;

    // QR Code simulado em SVG Base64 leve
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="100%" height="100%" fill="#fff"/><text x="50%" y="45%" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#FF7043">⚡ PIX TEMPERA CHEF</text><text x="50%" y="60%" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#666">R$ ${plan.priceBrl.toFixed(2)}</text><text x="50%" y="75%" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#999">Sandbox Teste Local</text></svg>`;
    const pixQrCodeBase64 = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

    return {
      paymentId,
      planId: plan.id,
      amountBrl: plan.priceBrl,
      pixQrCodeBase64,
      pixCopiaECola,
      provider: 'mock',
      sandboxMode: true,
      expiresAt,
      status: 'pending',
    };
  }

  async handleWebhook(payload: any): Promise<WebhookResult> {
    if (payload?.event === 'payment.approved' && payload?.uid && payload?.planId) {
      return {
        handled: true,
        uid: payload.uid,
        planId: payload.planId,
        action: 'subscription_approved',
      };
    }

    return {
      handled: false,
      action: 'unknown',
    };
  }
}

export const mockPaymentProvider = new MockPaymentProvider();
