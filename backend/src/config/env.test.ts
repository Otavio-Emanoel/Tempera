import { describe, it, expect } from 'vitest';
import { envSchema } from './env.js';

describe('Configuração de Variáveis de Ambiente (envSchema)', () => {
  it('deve aplicar valores padrão seguros quando nenhuma variável for fornecida', () => {
    const result = envSchema.safeParse({});

    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.data.NODE_ENV).toBe('development');
    expect(result.data.PORT).toBe(3333);
    expect(result.data.HOST).toBe('0.0.0.0');
    expect(result.data.CORS_ORIGIN).toBe('*');
    expect(result.data.AI_PROVIDER).toBe('ollama');
    expect(result.data.OLLAMA_MODEL).toBe('qwen2.5:1.5b');
    expect(result.data.OLLAMA_BASE_URL).toBe('http://localhost:11434/v1');
    expect(result.data.PAYMENT_ENABLED).toBe(true);
    expect(result.data.PAYMENT_PROVIDER).toBe('mock');
    expect(result.data.ASAAS_ENVIRONMENT).toBe('sandbox');
  });

  it('deve converter corretamente tipos como PORT numérico a partir de strings', () => {
    const result = envSchema.safeParse({
      PORT: '8080',
      PAYMENT_ENABLED: false,
    });

    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.data.PORT).toBe(8080);
    expect(result.data.PAYMENT_ENABLED).toBe(false);
  });

  it('deve aceitar os provedores de IA suportados (ollama e gemini)', () => {
    const ollamaResult = envSchema.safeParse({ AI_PROVIDER: 'ollama' });
    const geminiResult = envSchema.safeParse({ AI_PROVIDER: 'gemini' });

    expect(ollamaResult.success).toBe(true);
    expect(geminiResult.success).toBe(true);
  });

  it('deve rejeitar provedores de IA inválidos', () => {
    const result = envSchema.safeParse({ AI_PROVIDER: 'chatgpt' });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.errors[0].path).toContain('AI_PROVIDER');
  });

  it('deve validar e rejeitar ambientes NODE_ENV desconhecidos', () => {
    const result = envSchema.safeParse({ NODE_ENV: 'staging' });

    expect(result.success).toBe(false);
  });

  it('deve validar os provedores de pagamento suportados', () => {
    const providers = ['mock', 'asaas', 'mercadopago', 'stripe', 'revenuecat'] as const;
    for (const provider of providers) {
      const res = envSchema.safeParse({ PAYMENT_PROVIDER: provider });
      expect(res.success).toBe(true);
    }

    const emptyAsaasPlaceholders = envSchema.safeParse({
      PAYMENT_PROVIDER: 'asaas',
      ASAAS_ENVIRONMENT: 'sandbox',
      ASAAS_API_KEY: '',
      ASAAS_BASE_URL: '',
      ASAAS_WEBHOOK_TOKEN: '',
    });
    expect(emptyAsaasPlaceholders.success).toBe(true);

    const invalid = envSchema.safeParse({ PAYMENT_PROVIDER: 'paypal' });
    expect(invalid.success).toBe(false);
  });
});
