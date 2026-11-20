'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Check, QrCode, Copy, X, RefreshCw, ExternalLink } from 'lucide-react';
import { api } from '../../services/api';
import type { PixChargeResponse } from '../../types/api';

interface PixCheckoutModalProps {
  pixModalData: PixChargeResponse;
  checkoutNotice: string | null;
  onClose: () => void;
  onPaymentApproved: () => void;
}

/**
 * Modal de checkout PIX com QR Code real do Asaas, polling automático e link da fatura.
 */
export default function PixCheckoutModal({
  pixModalData,
  checkoutNotice,
  onClose,
  onPaymentApproved,
}: PixCheckoutModalProps) {
  const [copiedPix, setCopiedPix] = useState(false);
  const [qrLoadError, setQrLoadError] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [isMockApproving, setIsMockApproving] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [terminalStatus, setTerminalStatus] = useState<'expired' | 'cancelled' | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setQrLoadError(false);
    setPaymentSuccess(false);
    setTerminalStatus(null);
    setStatusFeedback(null);
  }, [pixModalData.paymentId]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const triggerApprovalSuccess = useCallback(() => {
    setPaymentSuccess(true);
    setStatusFeedback(null);
    onPaymentApproved();
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setPaymentSuccess(false);
      onClose();
    }, 2500);
  }, [onPaymentApproved, onClose]);

  const checkPaymentStatus = useCallback(
    async (manual: boolean) => {
      if (paymentSuccess || terminalStatus) return;
      if (manual) {
        setIsCheckingStatus(true);
        setStatusFeedback(null);
      }

      try {
        const res = await api.payments.getPaymentStatus(pixModalData.paymentId);
        if (res.status === 'approved') {
          triggerApprovalSuccess();
        } else if (res.status === 'expired' || res.status === 'cancelled') {
          setTerminalStatus(res.status);
          setStatusFeedback(
            res.status === 'expired'
              ? 'Este código PIX expirou. Feche e gere uma nova cobrança.'
              : 'Esta cobrança PIX foi cancelada ou estornada.'
          );
        } else if (manual) {
          setStatusFeedback('Pagamento ainda pendente. Assim que compensar, liberaremos automaticamente.');
        }
      } catch (err: any) {
        if (manual) {
          setStatusFeedback(err?.message || 'Não foi possível verificar o status agora.');
        }
      } finally {
        if (manual) setIsCheckingStatus(false);
      }
    },
    [pixModalData.paymentId, paymentSuccess, terminalStatus, triggerApprovalSuccess]
  );

  // Polling automático a cada 4 segundos enquanto o pagamento estiver pendente
  useEffect(() => {
    if (paymentSuccess || terminalStatus || !pixModalData.paymentId) return;

    const intervalId = setInterval(() => {
      checkPaymentStatus(false);
    }, 4000);

    return () => clearInterval(intervalId);
  }, [pixModalData.paymentId, paymentSuccess, terminalStatus, checkPaymentStatus]);

  // Copiar código PIX
  const handleCopyCode = () => {
    const code = pixModalData.pixCopiaECola || pixModalData.qrCodePayload;
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopiedPix(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedPix(false), 2500);
  };

  // Simular aprovação Sandbox (Mock ou Asaas Sandbox)
  const handleApproveSandbox = async () => {
    setIsMockApproving(true);
    setStatusFeedback(null);

    try {
      await api.payments.mockApprove(pixModalData.paymentId);
      triggerApprovalSuccess();
    } catch (err: any) {
      setStatusFeedback(err?.message || 'Falha ao simular aprovação no Sandbox.');
    } finally {
      setIsMockApproving(false);
    }
  };

  const rawQrBase64 = pixModalData.pixQrCodeBase64 || pixModalData.qrCodeBase64 || '';
  const qrImageSrc = rawQrBase64
    ? rawQrBase64.startsWith('data:')
      ? rawQrBase64
      : `data:image/png;base64,${rawQrBase64}`
    : '';

  return (
    <div
      className="fixed z-50 bg-[#0C0A09]/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
      style={{ top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8 space-y-4 animate-spring-pop text-center max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b pb-3">
          <span className="font-display font-black text-sm text-[#0C0A09]">
            Pagamento PIX Instantâneo
          </span>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-gray-100 cursor-pointer"
            aria-label="Fechar modal PIX"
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

            {/* QR CODE REAL OU FALLBACK */}
            <div className="w-48 h-48 mx-auto bg-[#FFF9F2] neo-border rounded-2xl flex flex-col items-center justify-center p-2 relative overflow-hidden">
              {qrImageSrc && !qrLoadError ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrImageSrc}
                  alt="QR Code PIX Asaas"
                  className="w-44 h-44 object-contain rounded-lg"
                  onError={() => setQrLoadError(true)}
                />
              ) : (
                <>
                  <QrCode className="w-36 h-36 text-[#0C0A09]" />
                  <span className="text-[9px] font-black text-[#F57820] uppercase font-display">
                    PIX Seguro Tempera
                  </span>
                </>
              )}
            </div>

            {/* BOTÃO COPIA E COLA */}
            <button
              onClick={handleCopyCode}
              className="w-full bg-[#FFF9F2] hover:bg-[#FED74C] text-[#0C0A09] p-3 rounded-xl neo-border-sm font-display text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Copy className="w-4 h-4" />
              <span>{copiedPix ? '✓ Código Copiado!' : 'Copiar Código PIX Copia-e-Cola'}</span>
            </button>

            {/* VERIFICAR PAGAMENTO & LINK DA FATURA */}
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => checkPaymentStatus(true)}
                disabled={isCheckingStatus || Boolean(terminalStatus)}
                className="w-full bg-[#FED74C] hover:bg-[#F5C52C] text-[#0C0A09] py-2.5 px-3 rounded-xl neo-border-sm font-display text-xs font-black flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-transform disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${isCheckingStatus ? 'animate-spin' : ''}`} />
                <span>{isCheckingStatus ? 'Verificando...' : 'Já paguei — Verificar agora'}</span>
              </button>

              {pixModalData.invoiceUrl && (
                <a
                  href={pixModalData.invoiceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-white hover:bg-[#FFF9F2] text-[#0C0A09] py-2.5 px-3 rounded-xl neo-border-sm font-display text-xs font-black flex items-center justify-center gap-2 transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-[#F57820]" />
                  <span>Abrir Fatura no Asaas</span>
                </a>
              )}
            </div>

            {statusFeedback && (
              <div
                className={`${
                  terminalStatus ? 'bg-[#FEE2E2] text-[#991B1B]' : 'bg-[#EFF6FF] text-[#1E3A8A]'
                } neo-border-sm p-2.5 rounded-xl text-[11px] font-bold text-left`}
              >
                {statusFeedback}
              </div>
            )}

            {/* BOTÃO SANDBOX (EXIBIDO APENAS EM AMBIENTE SANDBOX / MOCK) */}
            {pixModalData.sandboxMode && !terminalStatus && (
              <div className="pt-2 border-t space-y-2">
                <span className="text-[10px] font-bold text-[#787878] block">
                  Ambiente de Testes (Sandbox):
                </span>
                <button
                  onClick={handleApproveSandbox}
                  disabled={isMockApproving}
                  className="w-full bg-[#16A34A] hover:bg-[#15803D] text-white py-2.5 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer active:scale-95 transition-transform disabled:opacity-60"
                >
                  {isMockApproving ? 'Confirmando no Sandbox...' : '✓ Simular Pagamento Aprovado (Sandbox)'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
