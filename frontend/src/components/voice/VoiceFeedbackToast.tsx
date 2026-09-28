'use client';

import React, { useEffect, useState } from 'react';
import { Mic, ArrowRight, ArrowLeft, RotateCcw, Timer, ShoppingBag, CheckCircle, HelpCircle, Sparkles, Plus, ChefHat } from 'lucide-react';
import type { VoiceCommandMatch } from '../../services/voice/types';

interface VoiceFeedbackToastProps {
  command: VoiceCommandMatch | null;
  timestamp: number;
}

export const VoiceFeedbackToast: React.FC<VoiceFeedbackToastProps> = ({
  command,
  timestamp,
}) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!command || timestamp === 0 || command.type === 'UNKNOWN') return;

    setVisible(true);
    const timer = setTimeout(() => {
      setVisible(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, [command, timestamp]);

  if (!visible || !command || command.type === 'UNKNOWN') {
    return null;
  }

  let title = 'Comando Reconhecido';
  let desc = `"${command.transcript}"`;
  let bgColor = 'bg-[#FED74C]';
  let IconComponent = <Mic className="w-5 h-5 text-[#0C0A09]" />;

  switch (command.type) {
    case 'NEXT_STEP':
      title = 'Avançando Passo';
      desc = `Voz: "${command.transcript}"`;
      bgColor = 'bg-[#86EFAC]';
      IconComponent = <ArrowRight className="w-5 h-5 text-[#0C0A09]" />;
      break;
    case 'PREV_STEP':
      title = 'Voltando Passo';
      desc = `Voz: "${command.transcript}"`;
      bgColor = 'bg-[#FED74C]';
      IconComponent = <ArrowLeft className="w-5 h-5 text-[#0C0A09]" />;
      break;
    case 'REPEAT_STEP':
      title = 'Lendo Instrução Novamente';
      desc = `Voz: "${command.transcript}"`;
      bgColor = 'bg-[#93C5FD]';
      IconComponent = <RotateCcw className="w-5 h-5 text-[#0C0A09]" />;
      break;
    case 'TOGGLE_TIMER':
    case 'START_TIMER':
    case 'PAUSE_TIMER':
      title = 'Timer de Cozimento';
      desc = `Voz: "${command.transcript}"`;
      bgColor = 'bg-[#FDBA74]';
      IconComponent = <Timer className="w-5 h-5 text-[#0C0A09]" />;
      break;
    case 'READ_INGREDIENTS':
      title = 'Ingredientes da Receita';
      desc = `Voz: "${command.transcript}"`;
      bgColor = 'bg-[#E9D5FF]';
      IconComponent = <ShoppingBag className="w-5 h-5 text-[#0C0A09]" />;
      break;
    case 'FINISH_RECIPE':
      title = 'Finalizando Preparo!';
      desc = `Voz: "${command.transcript}"`;
      bgColor = 'bg-[#86EFAC]';
      IconComponent = <CheckCircle className="w-5 h-5 text-[#0C0A09]" />;
      break;
    case 'ASK_AI':
      title = 'Chef Nano (IA)';
      desc = `Consultando: "${command.transcript}"`;
      bgColor = 'bg-[#D8B4FE]';
      IconComponent = <ChefHat className="w-5 h-5 text-[#0C0A09]" />;
      break;
    case 'ADD_INGREDIENT':
      title = 'Adicionar Ingrediente';
      desc = `Ingrediente: "${command.ingredientPayload || command.transcript}"`;
      bgColor = 'bg-[#BBF7D0]';
      IconComponent = <Plus className="w-5 h-5 text-[#0C0A09]" />;
      break;
    case 'GENERATE_RECIPE':
      title = 'Gerando com IA';
      desc = `Voz: "${command.transcript}"`;
      bgColor = 'bg-[#FDE047]';
      IconComponent = <Sparkles className="w-5 h-5 text-[#0C0A09]" />;
      break;
    case 'HELP':
      title = 'Comandos de Voz Disponíveis';
      desc = `Voz: "${command.transcript}"`;
      bgColor = 'bg-[#FED74C]';
      IconComponent = <HelpCircle className="w-5 h-5 text-[#0C0A09]" />;
      break;
  }

  return (
    <div
      data-testid="voice-feedback-toast"
      className="fixed top-24 left-1/2 -translate-x-1/2 z-50 pointer-events-none animate-spring-pop"
    >
      <div
        className={`${bgColor} flex items-center gap-3.5 px-5 py-3 rounded-2xl border-2.5 border-[#0C0A09] neo-shadow-md`}
      >
        <div className="w-9 h-9 rounded-full bg-white border-2 border-[#0C0A09] flex items-center justify-center shrink-0">
          {IconComponent}
        </div>
        <div>
          <h4 className="font-display font-black text-sm text-[#0C0A09] tracking-tight">
            {title}
          </h4>
          <p className="text-xs font-bold text-[#1C1917] line-clamp-1">{desc}</p>
        </div>
      </div>
    </div>
  );
};

export default VoiceFeedbackToast;
