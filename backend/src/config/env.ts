import 'dotenv/config';
import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3333),
  HOST: z.string().default('0.0.0.0'),
  CORS_ORIGIN: z.string().default('*'),

  // Configurações do Firebase
  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
  FIREBASE_SERVICE_ACCOUNT_PATH: z.string().optional(),
  FIREBASE_WEB_API_KEY: z.string().optional(),

  // Google OAuth 2.0 (Authorization Code com Google real)
  GOOGLE_OAUTH_CLIENT_ID: z.string().optional(),
  GOOGLE_OAUTH_CLIENT_SECRET: z.string().optional(),
  GOOGLE_OAUTH_REDIRECT_URI: z.string().url().optional(),

  // Configurações opcionais para Seed de Admin
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().min(6).optional(),

  // Configurações da Camada de IA (Ollama Local vs Google Gemini Nuvem)
  AI_PROVIDER: z.enum(['ollama', 'gemini']).default('ollama'),
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().optional(),
  OLLAMA_BASE_URL: z.string().default('http://localhost:11434/v1'),
  OLLAMA_MODEL: z.string().default('qwen2.5:1.5b'),

  // Observabilidade de Host (node_exporter somente leitura)
  HOST_METRICS_URL: z.preprocess((v) => (v === '' ? undefined : v), z.string().url().optional()),

  // Configurações do Sistema de Monetização e Pagamentos (Agnóstico)
  PAYMENT_ENABLED: z.coerce.boolean().default(true),
  PAYMENT_PROVIDER: z.enum(['mock', 'asaas', 'mercadopago', 'stripe', 'revenuecat']).default('mock'),

  // Configurações do Gateway Asaas (API v3)
  ASAAS_ENVIRONMENT: z.enum(['sandbox', 'production']).default('sandbox'),
  ASAAS_API_KEY: z.preprocess((v) => (v === '' ? undefined : v), z.string().optional()),
  ASAAS_API_KEY_B64: z.preprocess((v) => (v === '' ? undefined : v), z.string().optional()),
  ASAAS_BASE_URL: z.preprocess((v) => (v === '' ? undefined : v), z.string().url().optional()),
  ASAAS_WEBHOOK_TOKEN: z.preprocess((v) => (v === '' ? undefined : v), z.string().optional()),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  console.error('❌ Variáveis de ambiente inválidas:', _env.error.format());
  throw new Error('Variáveis de ambiente inválidas.');
}

export const env = _env.data;
