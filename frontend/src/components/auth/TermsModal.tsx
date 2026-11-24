'use client';

import React, { useEffect, useState } from 'react';
import { LawyerNanoMascot } from '../mascot/LawyerNanoMascot';

export interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept?: (sensitiveHealthConsent?: boolean) => void;
  readOnly?: boolean;
  sensitiveHealthConsent?: boolean;
  onChangeSensitiveHealthConsent?: (value: boolean) => void;
}

const LAWYER_QUOTES = [
  'Olá, futuro chef! Antes de começarmos a cozinhar juntos, dê uma olhadinha nos nossos compromissos com a sua segurança, saúde e privacidade.',
  'Ordem na cozinha! Pela LGPD, suas restrições alimentares e dados pessoais nunca serão vendidos para terceiros.',
  'Lembrete jurídico do Nano: nossas sugestões de IA são educativas. Em alergias severas, confira sempre os rótulos!',
  'Transparência total: você pode editar preferências ou excluir sua conta com todos os dados a qualquer momento.',
];

export const TermsModal: React.FC<TermsModalProps> = ({
  isOpen,
  onClose,
  onAccept,
  readOnly = false,
  sensitiveHealthConsent = true,
  onChangeSensitiveHealthConsent,
}) => {
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [isAgreeHovered, setIsAgreeHovered] = useState(false);
  const [uncontrolledConsent, setUncontrolledConsent] = useState(sensitiveHealthConsent);
  const effectiveSensitiveConsent = onChangeSensitiveHealthConsent
    ? sensitiveHealthConsent
    : uncontrolledConsent;

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleNanoTap = () => {
    setQuoteIndex((prev) => (prev + 1) % LAWYER_QUOTES.length);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-modal-title"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        backgroundColor: 'rgba(12, 10, 9, 0.75)',
        backdropFilter: 'blur(5px)',
        WebkitBackdropFilter: 'blur(5px)',
      }}
      className="animate-fade-in"
      onClick={onClose}
    >
      {/* CARD DO MODAL NEO-BRUTALISTA */}
      <div
        className="relative w-full max-w-lg bg-[#FFFFFF] neo-border neo-shadow-lg rounded-3xl p-5 sm:p-7 flex flex-col max-h-[90vh] animate-spring-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* BOTÃO FECHAR (X) */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 bg-[#FFF9F2] hover:bg-[#FED74C] neo-border-sm rounded-full flex items-center justify-center font-black text-sm text-[#0C0A09] transition-colors cursor-pointer z-20"
          aria-label="Fechar termos de uso"
        >
          ✕
        </button>

        {/* CABEÇALHO DO NANO ADVOGADO ANIMADO */}
        <div className="flex flex-col sm:flex-row items-center gap-5 border-b-2 border-[#0C0A09] pb-4 mb-3 pt-2">
          <div className="relative w-36 h-32 bg-[#EFF6FF] neo-border rounded-2xl neo-shadow-sm flex items-center justify-center flex-shrink-0 overflow-visible">
            <LawyerNanoMascot
              onTap={handleNanoTap}
              isCelebrating={isAgreeHovered}
              scale={0.74}
            />
          </div>

          <div className="flex flex-col text-center sm:text-left">
            <div className="inline-flex items-center justify-center sm:justify-start gap-1.5 mb-1">
              <span className="bg-[#1E3A8A] text-[#FED74C] font-black text-[11px] px-2.5 py-0.5 rounded-full neo-border-sm uppercase tracking-wider">
                Assessoria do Nano • v1.0.0
              </span>
            </div>
            <h2 id="terms-modal-title" className="text-xl sm:text-2xl font-black text-[#0C0A09] font-display leading-tight">
              Termos de Uso e Privacidade
            </h2>
            <p className="text-xs font-semibold text-[#4A4A4A] mt-0.5">
              Toque no Nano para bater o martelo! Tudo transparente e sem pegadinhas.
            </p>
          </div>
        </div>

        {/* BALÃOZINHO INTERATIVO DO NANO */}
        <div className="bg-[#FFF9F2] neo-border-sm rounded-xl p-3 mb-3 text-left transition-all">
          <p className="text-xs font-bold text-[#0C0A09] leading-relaxed">
            <span className="font-black text-[#1E3A8A]">Nano Advogado diz:</span> &ldquo;{LAWYER_QUOTES[quoteIndex]}&rdquo;
          </p>
        </div>

        {/* CORPO DOS TERMOS COM SCROLL INTERNO */}
        <div className="flex-1 overflow-y-auto pr-2 text-left space-y-3.5 text-xs text-[#0C0A09] font-medium leading-relaxed border-2 border-zinc-100 rounded-xl p-3 bg-zinc-50/70 select-text">
          <div>
            <h3 className="font-black text-sm text-[#0C0A09] font-display flex items-center gap-1.5">
              <span>1.</span> Propósito Inclusivo e Aceitação
            </h3>
            <p className="mt-1 text-[#4A4A4A]">
              O <strong>Tempera</strong> é uma plataforma dedicada à culinária acessível, promovendo autonomia para pessoas iniciantes, com restrições alimentares ou necessidades motoras. Ao criar sua conta, você passa a fazer parte da nossa comunidade colaborativa.
            </p>
          </div>

          <div>
            <h3 className="font-black text-sm text-[#0C0A09] font-display flex items-center gap-1.5">
              <span>2.</span> Inteligência Artificial e Substituições
            </h3>
            <p className="mt-1 text-[#4A4A4A]">
              As sugestões do <strong>Chef Nano</strong> (receitas da despensa e trocas de ingredientes) têm caráter educativo e orientativo. Sempre verifique o estado, validade dos insumos e suas prescrições médicas para alérgenos severos antes do consumo.
            </p>
          </div>

          <div>
            <h3 className="font-black text-sm text-[#0C0A09] font-display flex items-center gap-1.5">
              <span>3.</span> Privacidade e Proteção de Dados (LGPD)
            </h3>
            <p className="mt-1 text-[#4A4A4A]">
              Seus dados pessoais (nome, e-mail, restrições alimentares e texturas) são protegidos conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018). Eles são utilizados unicamente para personalizar sua experiência no aplicativo e nunca serão comercializados.
            </p>
          </div>

          <div>
            <h3 className="font-black text-sm text-[#0C0A09] font-display flex items-center gap-1.5">
              <span>4.</span> Acessibilidade, Voz e Gestos Hands-Free
            </h3>
            <p className="mt-1 text-[#4A4A4A]">
              Os recursos de navegação por comando de voz e reconhecimento de gestos foram desenvolvidos para garantir controle da receita mesmo com as mãos ocupadas. O processamento sensorial ocorre no seu próprio dispositivo para preservar sua privacidade.
            </p>
          </div>

          <div>
            <h3 className="font-black text-sm text-[#0C0A09] font-display flex items-center gap-1.5">
              <span>5.</span> Conteúdo Compartilhado e Respeito
            </h3>
            <p className="mt-1 text-[#4A4A4A]">
              As receitas e fotos de pratos postadas por você continuam sob sua autoria. Ao compartilhá-las, você autoriza o Tempera a exibi-las para outros cozinheiros da rede. Conteúdos ofensivos, ilegais ou discriminatórios serão removidos.
            </p>
          </div>

          <div>
            <h3 className="font-black text-sm text-[#0C0A09] font-display flex items-center gap-1.5">
              <span>6.</span> Seus Direitos LGPD (Art. 18) e Exclusão de Conta
            </h3>
            <p className="mt-1 text-[#4A4A4A]">
              Em conformidade com os arts. 7º, 11, 16 e 18 da LGPD (Lei nº 13.709/2018), você pode a qualquer momento pelo menu de Perfil: <strong>confirmar e acessar</strong> seus dados, <strong>retificar</strong> preferências e restrições, <strong>revogar o consentimento</strong> para dados sensíveis de saúde ou personalização por IA, <strong>exportar</strong> seus dados em formato JSON (portabilidade) ou solicitar a <strong>eliminação definitiva</strong> da conta e dados pessoais (mantidos apenas registros fiscais de pagamento anonimizados pelo prazo legal).
            </p>
          </div>
        </div>

        {/* CONSENTIMENTO ESPECÍFICO LGPD ART. 11 (DADOS SENSÍVEIS DE SAÚDE) DENTRO DOS TERMOS */}
        {!readOnly && (
          <label
            htmlFor="termsSensitiveHealthConsent"
            className="mt-3 flex items-start gap-2.5 rounded-xl bg-[#FFF9F2] neo-border-sm p-3 cursor-pointer select-none text-left"
          >
            <input
              type="checkbox"
              id="termsSensitiveHealthConsent"
              checked={effectiveSensitiveConsent}
              onChange={(e) => {
                const nextValue = e.target.checked;
                setUncontrolledConsent(nextValue);
                onChangeSensitiveHealthConsent?.(nextValue);
              }}
              className="w-4 h-4 mt-0.5 border-2 border-[#0C0A09] rounded accent-[#FED74C] cursor-pointer flex-shrink-0"
            />
            <span className="text-[11px] font-semibold text-[#4A4A4A] leading-snug">
              Autorizo o uso de minhas restrições alimentares, condições de saúde e aversões sensoriais para personalizar receitas (LGPD Art. 11 — opcional).
            </span>
          </label>
        )}

        {/* RODAPÉ DO MODAL COM BOTÕES DE AÇÃO */}
        <div className="pt-4 flex flex-col sm:flex-row gap-2.5 mt-1 border-t-2 border-zinc-100">
          <button
            type="button"
            onClick={onClose}
            className={`${readOnly ? 'w-full' : 'w-full sm:w-1/3'} bg-[#FFFFFF] hover:bg-zinc-100 text-[#0C0A09] font-black text-sm py-2.5 px-4 rounded-xl neo-border neo-shadow-sm transition-transform active:scale-95 cursor-pointer font-display`}
          >
            Fechar
          </button>

          {!readOnly && onAccept && (
            <button
              type="button"
              onMouseEnter={() => setIsAgreeHovered(true)}
              onMouseLeave={() => setIsAgreeHovered(false)}
              onClick={() => {
                onChangeSensitiveHealthConsent?.(effectiveSensitiveConsent);
                onAccept(effectiveSensitiveConsent);
                onClose();
              }}
              className="w-full sm:w-2/3 bg-[#FED74C] hover:bg-[#E5C038] text-[#0C0A09] font-black text-sm sm:text-base py-2.5 px-4 rounded-xl neo-border neo-shadow transition-transform active:scale-95 cursor-pointer font-display flex items-center justify-center gap-2"
            >
              <span>Li e Concordo com os Termos ✓</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TermsModal;
