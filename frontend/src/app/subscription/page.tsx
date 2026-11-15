'use client';

import { useState, useEffect } from 'react';
import { ChefHat } from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import SubscriptionPlanCards from '../../components/subscription/SubscriptionPlanCards';
import PixCheckoutModal from '../../components/subscription/PixCheckoutModal';
import { api } from '../../services/api';
import type { PixChargeResponse, SubscriptionStatus } from '../../types/api';

export default function SubscriptionPage() {
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'annual'>('monthly');
  const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatus | null>(null);

  // Modal do PIX
  const [pixModalData, setPixModalData] = useState<PixChargeResponse | null>(null);
  const [isGeneratingPix, setIsGeneratingPix] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [, statusRes] = await Promise.all([
          api.payments.getPlans(),
          api.payments.getSubscriptionStatus(),
        ]);
        setSubscriptionStatus(statusRes);
      } catch {
        // Mock se backend offline
        setSubscriptionStatus({
          tier: 'FREE',
          isActive: true,
          aiQuotaLimit: 3,
          aiQuotaUsed: 1,
          aiQuotaRemaining: 2,
        });
      }
    };

    loadData();
  }, []);

  // Gerar cobrança PIX
  const handleGeneratePix = async () => {
    setIsGeneratingPix(true);
    setCheckoutNotice(null);
    const planId = billingPeriod === 'monthly' ? 'tempera-chef-monthly' : 'tempera-chef-annual';

    try {
      const pix = await Promise.race([
        api.payments.createPix(planId),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('TIMEOUT')), 10000)
        ),
      ]);
      setPixModalData(pix);
    } catch {
      // Mock de PIX para demonstração segura no TCC quando gateway estiver indisponível
      setCheckoutNotice('Modo de Demonstração (Sandbox): Gateway simulado para testes rápidos no ambiente acadêmico.');
      setPixModalData({
        paymentId: 'pix_mock_' + Date.now(),
        status: 'PENDING',
        qrCodeBase64: '',
        qrCodePayload: '00020126580014br.gov.bcb.pix0136tempera-tcc-etec-2025@tempera.app520400005303986540514.905802BR5916Tempera Gastronomia6009Sao Paulo62070503***6304ABCD',
        amountBrl: billingPeriod === 'monthly' ? 14.9 : 119.9,
        expiresInSeconds: 1800,
      });
    } finally {
      setIsGeneratingPix(false);
    }
  };

  const handleSandboxApproved = () => {
    setSubscriptionStatus({
      tier: billingPeriod === 'monthly' ? 'CHEF_MONTHLY' : 'CHEF_ANNUAL',
      isActive: true,
      aiQuotaLimit: 9999,
      aiQuotaUsed: 0,
      aiQuotaRemaining: 9999,
    });
  };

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
              Mensal (R$ 14,90/mês)
            </button>
            <button
              onClick={() => setBillingPeriod('annual')}
              className={`px-4 py-2 rounded-xl font-display text-xs font-black cursor-pointer transition-all flex items-center gap-1.5 ${
                billingPeriod === 'annual'
                  ? 'bg-[#FED74C] text-[#0C0A09] neo-shadow-sm'
                  : 'text-[#787878] hover:text-[#0C0A09]'
              }`}
            >
              <span>Anual (R$ 119,90)</span>
              <span className="bg-[#DCFCE7] text-[#16A34A] text-[10px] px-1.5 py-0.2 rounded-md font-black">
                -33%
              </span>
            </button>
          </div>
        </div>

        {/* TABELA COMPARATIVA */}
        <SubscriptionPlanCards
          billingPeriod={billingPeriod}
          subscriptionStatus={subscriptionStatus}
          isGeneratingPix={isGeneratingPix}
          onGeneratePix={handleGeneratePix}
        />

        {/* MODAL PIX */}
        {pixModalData && (
          <PixCheckoutModal
            pixModalData={pixModalData}
            checkoutNotice={checkoutNotice}
            onClose={() => setPixModalData(null)}
            onSandboxApproved={handleSandboxApproved}
          />
        )}
      </main>
    </div>
  );
}
