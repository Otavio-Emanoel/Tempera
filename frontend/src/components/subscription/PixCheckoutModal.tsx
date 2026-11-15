'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Check, QrCode, Copy, X } from 'lucide-react';
import { api } from '../../services/api';
import type { PixChargeResponse } from '../../types/api';

interface PixCheckoutModalProps {
  pixModalData: PixChargeResponse;
  checkoutNotice: string | null;
  onClose: () => void;
  onSandboxApproved: () => void;
}

/**
 * Modal de checkout PIX instantâneo com código copia-e-cola e aprovação sandbox.
 */
export default function PixCheckoutModal({
  pixModalData,
  checkoutNotice,
  onClose,
  onSandboxApproved,
}: PixCheckoutModalProps) {
  const [copiedPix, setCopiedPix] = useState(false);
  const [isMockApproving, setIsMockApproving] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // Copiar código PIX
  const handleCopyCode = () => {
    navigator.clipboard.writeText(pixModalData.qrCodePayload);
    setCopiedPix(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedPix(false), 2500);
  };

  // Simular aprovação Sandbox
  const handleApproveSandbox = async () => {
    setIsMockApproving(true);

    try {
      await api.payments.mockApprove(pixModalData.paymentId);
    } catch {
      // Local
    } finally {
      setIsMockApproving(false);
      setPaymentSuccess(true);
      onSandboxApproved();
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      closeTimerRef.current = setTimeout(() => {
        setPaymentSuccess(false);
        onClose();
      }, 2500);
    }
  };

  return (
    <div
      className="fixed z-50 bg-[#0C0A09]/75 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
      style={{ top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }}
      onClick={onClose}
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
            onClick={onClose}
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
  );
}
