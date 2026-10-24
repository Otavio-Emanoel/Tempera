'use client';

import React from 'react';
import { X, Mic, ArrowRight, ArrowLeft, RotateCcw, Timer, ShoppingBag, CheckCircle, Volume2, ChefHat, Sparkles } from 'lucide-react';
import type { VoiceCommandType } from '../../services/voice/types';

interface VoiceCommandCheatSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSimulateCommand?: (type: VoiceCommandType, text: string) => void;
}

export const VoiceCommandCheatSheet: React.FC<VoiceCommandCheatSheetProps> = ({
  isOpen,
  onClose,
  onSimulateCommand,
}) => {
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const commandsList: Array<{
    type: VoiceCommandType;
    title: string;
    keywords: string[];
    icon: React.ReactNode;
    color: string;
    sample: string;
  }> = [
    {
      type: 'ASK_AI',
      title: 'Chef Nano (IA)',
      keywords: ['"Chef Nano, como substituo o ovo?"', '"Dica do chef"', '"Pergunta pra IA"'],
      icon: <ChefHat className="w-4 h-4 text-[#7E22CE]" />,
      color: 'bg-[#F3E8FF]',
      sample: 'Chef Nano, como substituo o ovo?',
    },
    {
      type: 'NEXT_STEP',
      title: 'Próximo Passo',
      keywords: ['"Próximo"', '"Avançar"', '"Continuar"', '"Seguir"'],
      icon: <ArrowRight className="w-4 h-4 text-[#15803D]" />,
      color: 'bg-[#DCFCE7]',
      sample: 'Próximo passo',
    },
    {
      type: 'PREV_STEP',
      title: 'Passo Anterior',
      keywords: ['"Voltar"', '"Anterior"', '"Retornar"'],
      icon: <ArrowLeft className="w-4 h-4 text-[#B45309]" />,
      color: 'bg-[#FEF3C7]',
      sample: 'Passo anterior',
    },
    {
      type: 'REPEAT_STEP',
      title: 'Repetir Instrução',
      keywords: ['"Repetir"', '"Ler de novo"', '"Falar de novo"', '"O que é pra fazer"'],
      icon: <RotateCcw className="w-4 h-4 text-[#1D4ED8]" />,
      color: 'bg-[#DBEAFE]',
      sample: 'Repetir instrução',
    },
    {
      type: 'TOGGLE_TIMER',
      title: 'Timer / Cronômetro',
      keywords: ['"Iniciar timer"', '"Pausar timer"', '"Timer"', '"Tempo"'],
      icon: <Timer className="w-4 h-4 text-[#C2410C]" />,
      color: 'bg-[#FFEDD5]',
      sample: 'Iniciar timer',
    },
    {
      type: 'READ_INGREDIENTS',
      title: 'Ingredientes',
      keywords: ['"Ingredientes"', '"Quais ingredientes"', '"O que preciso"'],
      icon: <ShoppingBag className="w-4 h-4 text-[#7E22CE]" />,
      color: 'bg-[#F3E8FF]',
      sample: 'Quais ingredientes',
    },
    {
      type: 'GENERATE_RECIPE',
      title: 'Buscar Receita',
      keywords: ['"Buscar receita"', '"Criar receita da geladeira"'],
      icon: <Sparkles className="w-4 h-4 text-[#B45309]" />,
      color: 'bg-[#FEF08A]',
      sample: 'Buscar receita',
    },
    {
      type: 'FINISH_RECIPE',
      title: 'Finalizar Receita',
      keywords: ['"Finalizar"', '"Concluir"', '"Terminei"', '"Pronto"'],
      icon: <CheckCircle className="w-4 h-4 text-[#15803D]" />,
      color: 'bg-[#DCFCE7]',
      sample: 'Concluir receita',
    },
  ];

  return (
    <div
      data-testid="voice-cheat-sheet-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Comandos de Voz"
      onClick={onClose}
      className="fixed z-50 bg-[#0C0A09]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      style={{ top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[85vh] bg-white rounded-3xl border-2.5 border-[#0C0A09] neo-shadow-lg overflow-hidden flex flex-col animate-spring-pop"
      >
        {/* Topo do Modal */}
        <div className="bg-[#FED74C] px-5 py-4 border-b-2.5 border-[#0C0A09] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white border-2 border-[#0C0A09] flex items-center justify-center shadow-xs">
              <Mic className="w-4 h-4 text-[#0C0A09]" />
            </div>
            <div>
              <h3 className="font-display font-black text-base text-[#0C0A09]">
                Comandos de Voz
              </h3>
              <p className="text-[11px] font-bold text-[#44403C]">
                Fale naturalmente ou clique para testar
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            data-testid="voice-close-modal-btn"
            className="w-8 h-8 rounded-xl bg-white border-2 border-[#0C0A09] hover:bg-[#F5F5F4] flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
            title="Fechar"
          >
            <X className="w-4 h-4 text-[#0C0A09]" />
          </button>
        </div>

        {/* Lista de Comandos com Scroll */}
        <div className="p-4 flex-1 min-h-0 overflow-y-auto flex flex-col gap-2.5">
          <div className="p-3 bg-[#FFF9F2] rounded-2xl border-2 border-[#0C0A09] text-xs font-bold text-[#44403C] flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-[#F57820] shrink-0" />
            <span>
              O microfone fica ouvindo continuamente. Você pode falar a qualquer momento durante o preparo.
            </span>
          </div>

          {commandsList.map((cmd) => (
            <div
              key={cmd.type}
              className={`${cmd.color} p-3 rounded-2xl border-2 border-[#0C0A09] neo-shadow-xs flex items-center justify-between gap-3`}
            >
              <div className="flex items-start gap-2.5 overflow-hidden">
                <div className="w-7 h-7 rounded-lg bg-white border-1.5 border-[#0C0A09] flex items-center justify-center shrink-0 mt-0.5">
                  {cmd.icon}
                </div>
                <div>
                  <h4 className="font-display font-black text-xs text-[#0C0A09]">
                    {cmd.title}
                  </h4>
                  <p className="text-[11px] font-medium text-[#44403C] line-clamp-1">
                    Ex: {cmd.keywords.join(' ou ')}
                  </p>
                </div>
              </div>

              {onSimulateCommand && (
                <button
                  data-testid={`voice-simulate-${cmd.type.toLowerCase().replace(/_/g, '-')}-btn`}
                  onClick={() => {
                    onSimulateCommand(cmd.type, cmd.sample);
                    onClose();
                  }}
                  className="bg-white hover:bg-[#FED74C] text-[#0C0A09] text-[10px] font-black px-2.5 py-1.5 rounded-lg border-1.5 border-[#0C0A09] neo-shadow-xs shrink-0 cursor-pointer active:scale-95 transition-all"
                  title={`Testar comando: ${cmd.sample}`}
                >
                  Testar
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Rodapé do Modal */}
        <div className="p-3 bg-[#F5F5F4] border-t-2 border-[#0C0A09] flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="w-full bg-[#0C0A09] text-white font-display font-black text-xs py-2.5 rounded-xl hover:bg-[#262626] cursor-pointer transition-colors"
          >
            Entendido, Cozinhar!
          </button>
        </div>
      </div>
    </div>
  );
};

export default VoiceCommandCheatSheet;
