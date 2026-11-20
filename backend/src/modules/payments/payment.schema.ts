import { z } from 'zod';
import type { SubscriptionPlan } from './payment.interface.js';

export const AVAILABLE_PLANS: Record<string, SubscriptionPlan> = {
  'tempera-chef-monthly': {
    id: 'tempera-chef-monthly',
    name: 'Tempera Chef Mensal',
    period: 'monthly',
    priceBrl: 9.90,
    description: 'Acesso completo e ilimitado à IA e sem anúncios.',
    durationDays: 30,
    features: [
      'Gerações de IA ilimitadas na Geladeira Inteligente',
      'Zero anúncios em todo o aplicativo',
      'Planejador Semanal de Cardápios com IA',
      'Exportação da lista de compras da semana',
      'Selo dourado de apoiador no perfil',
    ],
  },
  'tempera-chef-annual': {
    id: 'tempera-chef-annual',
    name: 'Tempera Chef Anual',
    period: 'annual',
    priceBrl: 79.90,
    description: 'Melhor custo-benefício com 33% de desconto.',
    durationDays: 365,
    features: [
      'Tudo do plano mensal',
      'Desconto equivalente a 4 meses grátis',
      'Troféu exclusivo do Mascote Nano',
      'Acesso antecipado a novos recursos de acessibilidade',
    ],
  },
};

function isValidCpf(digits: string): boolean {
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
  const calcDigit = (length: number): number => {
    let sum = 0;
    for (let i = 0; i < length; i++) {
      sum += Number(digits[i]) * (length + 1 - i);
    }
    const rem = (sum * 10) % 11;
    return rem === 10 ? 0 : rem;
  };
  return calcDigit(9) === Number(digits[9]) && calcDigit(10) === Number(digits[10]);
}

function isValidCnpj(digits: string): boolean {
  if (digits.length !== 14 || /^(\d)\1{13}$/.test(digits)) return false;
  const weights = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const calcDigit = (length: number, offset: number): number => {
    let sum = 0;
    for (let i = 0; i < length; i++) {
      sum += Number(digits[i]) * weights[i + offset];
    }
    const rem = sum % 11;
    return rem < 2 ? 0 : 11 - rem;
  };
  return calcDigit(12, 1) === Number(digits[12]) && calcDigit(13, 0) === Number(digits[13]);
}

/**
 * Remove pontuação e valida os dígitos verificadores de CPF (11 dígitos) ou CNPJ (14 dígitos).
 */
export function sanitizeAndValidateCpfCnpj(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 11) return isValidCpf(digits) ? digits : null;
  if (digits.length === 14) return isValidCnpj(digits) ? digits : null;
  return null;
}

export const createPixChargeSchema = z.object({
  planId: z.enum(['tempera-chef-monthly', 'tempera-chef-annual']),
  cpfCnpj: z.string().trim().max(20).optional(),
});

export type CreatePixChargeDTO = z.infer<typeof createPixChargeSchema>;

export const mockApprovePaymentSchema = z.object({
  paymentId: z.string().min(1, 'Payment ID é obrigatório'),
});

export type MockApprovePaymentDTO = z.infer<typeof mockApprovePaymentSchema>;
