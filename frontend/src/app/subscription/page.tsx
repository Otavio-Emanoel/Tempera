'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Crown,
  Check,
  QrCode,
  Copy,
  Sparkles,
  Zap,
  ShieldCheck,
  ChefHat,
  X,
} from 'lucide-react';
import AppHeader from '../../components/layout/AppHeader';
import ApiStatusBanner from '../../components/layout/ApiStatusBanner';
import { api } from '../../services/api';
import type { SubscriptionPlan, PixChargeResponse, SubscriptionStatus } from '../../types/api';

export default function SubscriptionPage() {
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'annual'>('monthly');
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatus | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modal do PIX
  const [pixModalData, setPixModalData] = useState<PixChargeResponse | null>(null);
  const [isGeneratingPix, setIsGeneratingPix] = useState(false);
  const [copiedPix, setCopiedPix] = useState(false);
  const [isMockApproving, setIsMockApproving] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const [plansRes, statusRes] = await Promise.all([
          api.payments.getPlans(),
          api.payments.getSubscriptionStatus(),
        ]);
        setPlans(plansRes.plans);
        setSubscriptionStatus(statusRes);
      } catch {
        // Mock se backend offline
        setPlans([
          {
            id: 'tempera-chef-monthly',
            name: 'Tempera Chef Mensal',
            period: 'mês',
            priceBrl: 14.9,
            description: 'Acesso total a todas as inteligências artificiais sem limite',
            features: [
              'Receitas com IA da Geladeira Ilimitadas',
              'Planejador Semanal Automático com 1-Clique',
              'Modo Cozinha Hands-Free com Voz em Alta Definição',
              'Acesso Prioritário a Novas Funcionalidades',
              'Sem Anúncios',
            ],
            durationDays: 30,
          },
          {
            id: 'tempera-chef-annual',
            name: 'Tempera Chef Anual',
            period: 'ano',
            priceBrl: 119.9,
            description: 'O melhor custo-benefício com 33% de desconto garantido',
            features: [
              'Tudo do Plano Mensal',
              'Economia de R$ 58,90 no ano',
              'Badge Exclusivo de Chef Apoiador no Perfil',
              'Consultoria Personalizada de Texturas Sensoriais',
            ],
            durationDays: 365,
          },
        ]);

        setSubscriptionStatus({
          tier: 'FREE',
          isActive: true,
          aiQuotaLimit: 3,
          aiQuotaUsed: 1,
          aiQuotaRemaining: 2,
        });
      } finally {
        setIsLoading(false);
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

  // Copiar código PIX
  const handleCopyCode = () => {
    if (!pixModalData) return;
    navigator.clipboard.writeText(pixModalData.qrCodePayload);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 2500);
  };

  // Simular aprovação Sandbox
  const handleApproveSandbox = async () => {
    if (!pixModalData) return;
    setIsMockApproving(true);

    try {
      await api.payments.mockApprove(pixModalData.paymentId);
    } catch {
      // Local
    } finally {
      setIsMockApproving(false);
      setPaymentSuccess(true);
      setSubscriptionStatus({
        tier: billingPeriod === 'monthly' ? 'CHEF_MONTHLY' : 'CHEF_ANNUAL',
        isActive: true,
        aiQuotaLimit: 9999,
        aiQuotaUsed: 0,
        aiQuotaRemaining: 9999,
      });
      setTimeout(() => {
        setPixModalData(null);
        setPaymentSuccess(false);
      }, 2500);
    }
  };

  const currentPlan = plans.find((p) =>
    billingPeriod === 'monthly' ? p.id.includes('monthly') : p.id.includes('annual')
  );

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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          
          {/* PLANO GRATUITO */}
          <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xl font-black text-[#0C0A09] font-display">
                    Plano Gratuito
                  </h3>
                  <span className="text-xs text-[#787878]">
                    Para quem está começando
                  </span>
                </div>
                <span className="text-2xl font-black text-[#0C0A09] font-display">
                  R$ 0
                </span>
              </div>

              <ul className="space-y-3 mb-6 text-xs font-bold text-[#0C0A09]">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#16A34A] flex-shrink-0" />
                  <span>3 receitas com IA por dia</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#16A34A] flex-shrink-0" />
                  <span>Acesso a todo o feed da comunidade</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#16A34A] flex-shrink-0" />
                  <span>Planejador semanal manual</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#16A34A] flex-shrink-0" />
                  <span>Modo Cozinha com timer e voz</span>
                </li>
              </ul>
            </div>

            <button
              disabled
              className="w-full bg-[#FFF9F2] text-[#787878] py-3.5 rounded-2xl neo-border-sm font-display text-xs font-black text-center"
            >
              {subscriptionStatus?.tier === 'FREE' ? 'Plano Atual Ativo' : 'Plano Básico'}
            </button>
          </div>

          {/* PLANO TEMPERA CHEF */}
          <div className="bg-[#FED74C] neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-4 right-4 bg-[#F57820] text-white neo-border-sm text-[10px] font-black px-2.5 py-1 rounded-lg font-display uppercase tracking-wider">
              Recomendado
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xl font-black text-[#0C0A09] font-display flex items-center gap-1.5">
                    <Crown className="w-5 h-5 text-[#F57820]" />
                    <span>Tempera Chef</span>
                  </h3>
                  <span className="text-xs font-bold text-[#0C0A09]/70">
                    Acesso completo e ilimitado
                  </span>
                </div>
                <div>
                  <span className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
                    {billingPeriod === 'monthly' ? 'R$ 14,90' : 'R$ 119,90'}
                  </span>
                  <span className="text-xs text-[#0C0A09]/80 block text-right">
                    /{billingPeriod === 'monthly' ? 'mês' : 'ano'}
                  </span>
                </div>
              </div>

              <ul className="space-y-3 mb-6 text-xs font-black text-[#0C0A09]">
                <li className="flex items-center gap-2.5 bg-white/60 neo-border-sm p-2 rounded-xl">
                  <Sparkles className="w-4 h-4 text-[#F57820] flex-shrink-0" />
                  <span>Geração Ilimitada na Geladeira com IA</span>
                </li>
                <li className="flex items-center gap-2.5 bg-white/60 neo-border-sm p-2 rounded-xl">
                  <Zap className="w-4 h-4 text-[#F57820] flex-shrink-0" />
                  <span>Cardápio Semanal com IA com 1-Clique</span>
                </li>
                <li className="flex items-center gap-2.5 bg-white/60 neo-border-sm p-2 rounded-xl">
                  <ShieldCheck className="w-4 h-4 text-[#F57820] flex-shrink-0" />
                  <span>Consultoria de Substituições de Textura</span>
                </li>
                <li className="flex items-center gap-2.5 bg-white/60 neo-border-sm p-2 rounded-xl">
                  <Check className="w-4 h-4 text-[#16A34A] flex-shrink-0" />
                  <span>Sem anúncios ou interrupções</span>
                </li>
              </ul>
            </div>

            <button
              onClick={handleGeneratePix}
              disabled={isGeneratingPix}
              className="w-full bg-[#0C0A09] hover:bg-[#2A2725] text-white py-4 rounded-2xl neo-border font-display text-sm font-black flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform"
            >
              <QrCode className="w-4 h-4" />
              <span>
                {isGeneratingPix ? 'Gerando QR Code...' : 'Assinar com PIX Instantâneo'}
              </span>
            </button>
          </div>
        </div>

        {/* MODAL PIX */}
        {pixModalData && (
          <div
            className="fixed z-50 bg-[#0C0A09]/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
            style={{ top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }}
            onClick={() => setPixModalData(null)}
          >
            <div
              className="w-full max-w-md bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 space-y-5 animate-spring-pop text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b pb-3">
                <span className="font-display font-black text-sm text-[#0C0A09]">
                  Pagamento PIX Instantâneo
                </span>
                <button
                  onClick={() => setPixModalData(null)}
                  className="p-1 rounded-lg hover:bg-gray-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {paymentSuccess ? (
                <div className="py-8 space-y-3 animate-spring-pop">
                  <div className="w-16 h-16 bg-[#DCFCE7] text-[#16A34A] rounded-full flex items-center justify-center mx-auto neo-border-sm">
                    <Check className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-black text-[#0C0A09] font-display">
                    Pagamento Aprovado!
                  </h3>
                  <p className="text-xs text-[#787878]">
                    Você agora é um assinante <strong>Tempera Chef</strong> com IA ilimitada!
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-1">
                    <span className="text-xs text-[#787878] font-bold">Valor da Assinatura:</span>
                    <h3 className="text-3xl font-black text-[#0C0A09] font-display">
                      R$ {pixModalData.amountBrl.toFixed(2).replace('.', ',')}
                    </h3>
                  </div>

                  {checkoutNotice && (
                    <div className="bg-[#FEF08A] neo-border-sm p-2.5 rounded-xl text-[11px] font-bold text-[#0C0A09] text-left">
                      {checkoutNotice}
                    </div>
                  )}

                  {/* QR CODE ILUSTRADO */}
                  <div className="w-48 h-48 mx-auto bg-[#FFF9F2] neo-border rounded-2xl flex flex-col items-center justify-center p-3 relative">
                    <QrCode className="w-36 h-36 text-[#0C0A09]" />
                    <span className="text-[9px] font-black text-[#F57820] uppercase font-display">
                      PIX Seguro Tempera
                    </span>
                  </div>

                  {/* BOTÃO COPIA E COLA */}
                  <button
                    onClick={handleCopyCode}
                    className="w-full bg-[#FFF9F2] hover:bg-[#FED74C] text-[#0C0A09] p-3 rounded-xl neo-border-sm font-display text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                    <span>{copiedPix ? '✓ Código Copiado!' : 'Copiar Código PIX Copia-e-Cola'}</span>
                  </button>

                  {/* BOTÃO SANDBOX TCC */}
                  <div className="pt-2 border-t space-y-2">
                    <span className="text-[10px] font-bold text-[#787878] block">
                      Ambiente de Demonstração (Banca TCC):
                    </span>
                    <button
                      onClick={handleApproveSandbox}
                      disabled={isMockApproving}
                      className="w-full bg-[#16A34A] hover:bg-[#15803D] text-white py-2.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer active:scale-95 transition-transform"
                    >
                      {isMockApproving ? 'Simulando Aprovação...' : '✓ Simular Pagamento Instantâneo (Sandbox)'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
