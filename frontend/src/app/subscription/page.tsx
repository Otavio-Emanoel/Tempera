'use client';

import { useState, useEffect, useCallback } from 'react';
import { ChefHat } from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import SubscriptionPlanCards from '../../components/subscription/SubscriptionPlanCards';
import PixCheckoutModal from '../../components/subscription/PixCheckoutModal';
import { api } from '../../services/api';
import { ensureAuthenticatedSession } from '../../services/authSession';
import { useSessionGate } from '../../hooks/useSessionGate';
import { sanitizeErrorMessage } from '../../utils/friendlyError';
import type { PixChargeResponse, SubscriptionPlan, SubscriptionStatus } from '../../types/api';

export default function SubscriptionPage() {
  const gate = useSessionGate('auth-only');
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'annual'>('monthly');
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatus | null>(null);
  const [cpfCnpj, setCpfCnpj] = useState('');

  // Modal do PIX
  const [pixModalData, setPixModalData] = useState<PixChargeResponse | null>(null);
  const [isGeneratingPix, setIsGeneratingPix] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const loadSubscriptionData = useCallback(async () => {
    const sessionUser = await ensureAuthenticatedSession();
    const [plansRes, statusRes] = await Promise.allSettled([
      api.payments.getPlans(),
      sessionUser ? api.payments.getSubscriptionStatus() : Promise.reject(new Error('GUEST')),
    ]);

    if (plansRes.status === 'fulfilled') {
      setPlans(plansRes.value.plans || []);
    }

    if (statusRes.status === 'fulfilled') {
      setSubscriptionStatus(statusRes.value);
    } else {
      setSubscriptionStatus((prev) =>
        prev ?? {
          tier: 'FREE',
          isActive: false,
          aiQuotaLimit: 3,
          aiQuotaUsed: 0,
          aiQuotaRemaining: 3,
        }
      );
    }
  }, []);

  useEffect(() => {
    if (gate.status !== 'authenticated' && gate.status !== 'guest') return;
    void loadSubscriptionData();
  }, [loadSubscriptionData, gate.status]);

  const monthlyPlan = plans.find((p) => p.id === 'tempera-chef-monthly' || p.period === 'monthly');
  const annualPlan = plans.find((p) => p.id === 'tempera-chef-annual' || p.period === 'annual');
  const monthlyPriceLabel = `R$ ${(monthlyPlan?.priceBrl ?? 9.9).toFixed(2).replace('.', ',')}`;
  const annualPriceLabel = `R$ ${(annualPlan?.priceBrl ?? 79.9).toFixed(2).replace('.', ',')}`;

  const needsCpfCnpj = Boolean(
    subscriptionStatus?.paymentProvider === 'asaas' && !subscriptionStatus?.hasCpfCnpj
  );

  // Gerar cobrança PIX real via Asaas
  const handleGeneratePix = async () => {
    setCheckoutError(null);

    const sessionUser = await ensureAuthenticatedSession();
    if (!sessionUser) {
      setCheckoutError('Faça login ou crie sua conta para gerar a cobrança PIX e ativar sua assinatura.');
      return;
    }

    const digits = cpfCnpj.replace(/\D/g, '');
    if (needsCpfCnpj && digits.length !== 11 && digits.length !== 14) {
      setCheckoutError('Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido para emitir o PIX.');
      return;
    }

    setIsGeneratingPix(true);
    const planId = billingPeriod === 'monthly' ? 'tempera-chef-monthly' : 'tempera-chef-annual';

    try {
      const pix = await Promise.race([
        api.payments.createPix(planId, digits || undefined),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Tempo limite ao gerar cobrança PIX. Tente novamente.')), 15000)
        ),
      ]);
      setPixModalData(pix);
    } catch (err: unknown) {
      setCheckoutError(
        sanitizeErrorMessage(
          err,
          'Não foi possível gerar o código PIX agora. Tente novamente em alguns instantes.',
          'pagamento'
        )
      );
    } finally {
      setIsGeneratingPix(false);
    }
  };

  const handlePaymentApproved = useCallback(() => {
    void loadSubscriptionData();
  }, [loadSubscriptionData]);

  if (gate.status === 'checking' || gate.status === 'unauthenticated') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF9F2] text-[#0C0A09]">
        <div className="w-8 h-8 border-3 border-[#0C0A09] border-t-[#F57820] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex-1 w-full">
        {/* HEADER */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12 space-y-3">
          <span className="bg-[#FED74C] inline-flex flex-row items-center justify-center gap-1.5 neo-border-sm px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider font-display">
            <ChefHat className="w-4 h-4" />
            Seja um Tempera Chef
            <ChefHat className="w-4 h-4" />
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-[#0C0A09] font-display">
            A Culinária do Futuro sem Limites
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[#787878] leading-relaxed">
            Desbloqueie créditos de IA ilimitados, modo cozinha avançado e cardápios semanais automatizados para você e sua família.
          </p>

          {/* SELETOR DE PERÍODO (MENSAL / ANUAL) */}
          <div className="inline-flex items-center bg-white neo-border-sm p-1.5 rounded-2xl neo-shadow-sm">
            <button
              onClick={() => setBillingPeriod('monthly')}
              className={`px-4 py-2 rounded-xl font-display text-xs font-black cursor-pointer transition-all ${
                billingPeriod === 'monthly'
                  ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm'
                  : 'text-[#787878] hover:text-[#0C0A09]'
              }`}
            >
              Mensal ({monthlyPriceLabel}/mês)
            </button>
            <button
              onClick={() => setBillingPeriod('annual')}
              className={`px-4 py-2 rounded-xl font-display text-xs font-black cursor-pointer transition-all flex items-center gap-1.5 ${
                billingPeriod === 'annual'
                  ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm'
                  : 'text-[#787878] hover:text-[#0C0A09]'
              }`}
            >
              <span>Anual ({annualPriceLabel})</span>
              <span className="bg-[#DCFCE7] text-[#16A34A] text-[10px] px-1.5 py-0.2 rounded-md font-black">
                -33%
              </span>
            </button>
          </div>
        </div>

        {/* TABELA COMPARATIVA */}
        <SubscriptionPlanCards
          billingPeriod={billingPeriod}
          plans={plans}
          subscriptionStatus={subscriptionStatus}
          isGeneratingPix={isGeneratingPix}
          cpfCnpj={cpfCnpj}
          onCpfCnpjChange={setCpfCnpj}
          needsCpfCnpj={needsCpfCnpj}
          checkoutError={checkoutError}
          onGeneratePix={handleGeneratePix}
        />

        {/* MODAL PIX */}
        {pixModalData && (
          <PixCheckoutModal
            pixModalData={pixModalData}
            onClose={() => setPixModalData(null)}
            onPaymentApproved={handlePaymentApproved}
          />
        )}
      </main>
    </div>
  );
}
