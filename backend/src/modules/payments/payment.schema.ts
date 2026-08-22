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

export const createPixChargeSchema = z.object({
  planId: z.enum(['tempera-chef-monthly', 'tempera-chef-annual']),
});

export type CreatePixChargeDTO = z.infer<typeof createPixChargeSchema>;

export const mockApprovePaymentSchema = z.object({
  paymentId: z.string().min(1, 'Payment ID é obrigatório'),
});

export type MockApprovePaymentDTO = z.infer<typeof mockApprovePaymentSchema>;
