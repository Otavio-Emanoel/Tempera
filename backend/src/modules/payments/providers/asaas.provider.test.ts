import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AsaasPaymentProvider } from './asaas.provider.js';
import { sanitizeAndValidateCpfCnpj } from '../payment.schema.js';
import { env } from '../../../config/env.js';
import { AppError } from '../../../errors/AppError.js';
import type { SubscriptionPlan } from '../payment.interface.js';

describe('sanitizeAndValidateCpfCnpj', () => {
  it('deve validar CPF e CNPJ corretos removendo máscara', () => {
    expect(sanitizeAndValidateCpfCnpj('111.444.777-35')).toBe('11144477735');
    expect(sanitizeAndValidateCpfCnpj('11.222.333/0001-81')).toBe('11222333000181');
  });

  it('deve rejeitar CPFs/CNPJs repetidos ou com dígitos verificadores inválidos', () => {
    expect(sanitizeAndValidateCpfCnpj('111.111.111-11')).toBeNull();
    expect(sanitizeAndValidateCpfCnpj('11144477736')).toBeNull();
    expect(sanitizeAndValidateCpfCnpj('11222333000182')).toBeNull();
    expect(sanitizeAndValidateCpfCnpj('123')).toBeNull();
  });
});

describe('AsaasPaymentProvider', () => {
  const provider = new AsaasPaymentProvider();
  const samplePlan: SubscriptionPlan = {
    id: 'tempera-chef-monthly',
    name: 'Tempera Chef Mensal',
    period: 'monthly',
    priceBrl: 9.9,
    description: 'Mensal',
    features: [],
    durationDays: 30,
  };

  let origApiKey: string | undefined;
  let origApiKeyB64: string | undefined;
  let origEnv: 'sandbox' | 'production';
  let origBaseUrl: string | undefined;
  let origWebhookToken: string | undefined;

  beforeEach(() => {
    origApiKey = env.ASAAS_API_KEY;
    origApiKeyB64 = env.ASAAS_API_KEY_B64;
    origEnv = env.ASAAS_ENVIRONMENT;
    origBaseUrl = env.ASAAS_BASE_URL;
    origWebhookToken = env.ASAAS_WEBHOOK_TOKEN;

    env.ASAAS_API_KEY = '$aact_sandbox_test_key';
    env.ASAAS_API_KEY_B64 = undefined;
    env.ASAAS_ENVIRONMENT = 'sandbox';
    env.ASAAS_BASE_URL = undefined;
    env.ASAAS_WEBHOOK_TOKEN = undefined;

    vi.restoreAllMocks();
  });

  afterEach(() => {
    env.ASAAS_API_KEY = origApiKey;
    env.ASAAS_API_KEY_B64 = origApiKeyB64;
    env.ASAAS_ENVIRONMENT = origEnv;
    env.ASAAS_BASE_URL = origBaseUrl;
    env.ASAAS_WEBHOOK_TOKEN = origWebhookToken;
    vi.unstubAllGlobals();
  });

  it('deve criar cliente, cobrança PIX e buscar QR Code no Asaas Sandbox', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'cus_123' }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'pay_999',
            value: 9.9,
            status: 'PENDING',
            invoiceUrl: 'https://sandbox.asaas.com/i/pay_999',
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            encodedImage: 'iVBORw0KGgoAAA==',
            payload: '00020126580014br.gov.bcb.pix...',
            expirationDate: '2026-11-20 23:59:59',
          }),
          { status: 200 }
        )
      );

    vi.stubGlobal('fetch', fetchMock);

    const charge = await provider.createPixCharge('user-1', samplePlan, {
      name: 'Otávio',
      email: 'otavio@tempera.com',
      cpfCnpj: '111.444.777-35',
    });

    expect(charge.paymentId).toBe('pay_999');
    expect(charge.provider).toBe('asaas');
    expect(charge.sandboxMode).toBe(true);
    expect(charge.asaasCustomerId).toBe('cus_123');
    expect(charge.invoiceUrl).toBe('https://sandbox.asaas.com/i/pay_999');
    expect(charge.pixQrCodeBase64).toBe('data:image/png;base64,iVBORw0KGgoAAA==');
    expect(charge.pixCopiaECola).toBe('00020126580014br.gov.bcb.pix...');

    expect(fetchMock).toHaveBeenCalledTimes(4);
    const firstHeaders = fetchMock.mock.calls[0][1]?.headers as Record<string, string>;
    expect(firstHeaders['access_token']).toBe('$aact_sandbox_test_key');
    expect(firstHeaders['User-Agent']).toBe('TemperaApp/1.0');
  });

  it('deve reutilizar existingCustomerId sem consultar ou criar cliente', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ id: 'pay_existing_1', value: 9.9, invoiceUrl: 'https://sandbox.asaas.com/i/1' }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ encodedImage: 'data:image/png;base64,AAA=', payload: 'PIX_PAYLOAD' }),
          { status: 200 }
        )
      );

    vi.stubGlobal('fetch', fetchMock);

    const charge = await provider.createPixCharge('user-1', samplePlan, {
      existingCustomerId: 'cus_existing_99',
    });

    expect(charge.paymentId).toBe('pay_existing_1');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain('/payments');
  });

  it('deve rejeitar com AppError quando CPF/CNPJ for ausente ou inválido', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ data: [] }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      provider.createPixCharge('user-1', samplePlan, { cpfCnpj: '000.000.000-00' })
    ).rejects.toThrow(AppError);

    await expect(
      provider.createPixCharge('user-1', samplePlan, {})
    ).rejects.toThrow(AppError);
  });

  it('deve mapear status remotos do Asaas corretamente', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'RECEIVED' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'CONFIRMED' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'RECEIVED_IN_CASH' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'OVERDUE' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'REFUNDED' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'PENDING' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    expect((await provider.getPaymentStatus('p1')).status).toBe('approved');
    expect((await provider.getPaymentStatus('p2')).status).toBe('approved');
    expect((await provider.getPaymentStatus('p3')).status).toBe('approved');
    expect((await provider.getPaymentStatus('p4')).status).toBe('expired');
    expect((await provider.getPaymentStatus('p5')).status).toBe('cancelled');
    expect((await provider.getPaymentStatus('p6')).status).toBe('pending');
  });

  it('deve validar asaas-access-token no webhook e extrair externalReference', async () => {
    env.ASAAS_WEBHOOK_TOKEN = 'secret-webhook-123';

    await expect(
      provider.handleWebhook(
        { event: 'PAYMENT_RECEIVED', payment: { id: 'pay_1' } },
        { 'asaas-access-token': 'wrong' }
      )
    ).rejects.toThrow(AppError);

    const parsed = await provider.handleWebhook(
      {
        event: 'PAYMENT_RECEIVED',
        payment: {
          id: 'pay_1',
          status: 'RECEIVED',
          externalReference: 'tempera:uid-abc:tempera-chef-annual',
        },
      },
      { 'asaas-access-token': 'secret-webhook-123' }
    );

    expect(parsed).toEqual({
      handled: true,
      uid: 'uid-abc',
      planId: 'tempera-chef-annual',
      paymentId: 'pay_1',
      providerStatus: 'RECEIVED',
      action: 'subscription_approved',
    });
  });

  it('deve confirmar recebimento no sandbox e bloquear em produção', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'pay_1' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await provider.confirmSandboxPayment('pay_1', 9.9);
    expect(fetchMock.mock.calls[0][0]).toContain('/payments/pay_1/receiveInCash');

    env.ASAAS_ENVIRONMENT = 'production';
    await expect(provider.confirmSandboxPayment('pay_1', 9.9)).rejects.toThrow(AppError);
  });

  it('deve normalizar chaves escapadas/Base64 e auto-detectar produção para chave $aact_prod_', async () => {
    env.ASAAS_ENVIRONMENT = 'sandbox';
    env.ASAAS_API_KEY = '$$aact_prod_123456';

    expect(provider.isSandboxMode()).toBe(false);

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'cus_prod_1' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'pay_prod_1', value: 9.9 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ encodedImage: 'AAA=', payload: 'PIX' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const charge = await provider.createPixCharge('user-prod', samplePlan, {
      cpfCnpj: '111.444.777-35',
    });

    expect(charge.sandboxMode).toBe(false);
    expect(fetchMock.mock.calls[0][0]).toContain('https://api.asaas.com/v3/');
    const headers = fetchMock.mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers['access_token']).toBe('$aact_prod_123456');

    env.ASAAS_API_KEY = undefined;
    env.ASAAS_API_KEY_B64 = Buffer.from('$aact_prod_b64_key', 'utf8').toString('base64');
    expect(provider.isSandboxMode()).toBe(false);
  });

  it('deve recriar cliente automaticamente se existingCustomerId antigo falhar com 400 na troca de ambiente', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ errors: [{ description: 'Cliente inválido' }] }), { status: 400 })
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'cus_new_prod' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'pay_new_1', value: 9.9 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ encodedImage: 'AAA=', payload: 'PIX' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const charge = await provider.createPixCharge('user-migrated', samplePlan, {
      existingCustomerId: 'cus_old_sandbox',
      cpfCnpj: '111.444.777-35',
    });

    expect(charge.asaasCustomerId).toBe('cus_new_prod');
    expect(charge.paymentId).toBe('pay_new_1');
  });
});
