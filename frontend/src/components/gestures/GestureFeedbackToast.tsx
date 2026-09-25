'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, ArrowLeft, Hand, ThumbsUp } from 'lucide-react';
import type { GestureType } from '../../services/mediapipe/types';

interface GestureFeedbackToastProps {
  gesture: GestureType | null;
  timestamp: number;
}

export const GestureFeedbackToast: React.FC<GestureFeedbackToastProps> = ({
  gesture,
  timestamp,
}) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!gesture || timestamp === 0) return;

    setVisible(true);
    const timer = setTimeout(() => {
      setVisible(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, [gesture, timestamp]);

  if (!visible || !gesture) {
    return null;
  }

  let label = '';
  let subLabel = '';
  let bgColor = 'bg-[#FED74C]';
  let IconComponent = <ThumbsUp className="w-5 h-5 text-[#0C0A09]" />;

  if (gesture === 'THUMBS_UP' || gesture === 'SWIPE_RIGHT') {
    label = 'Avançando Passo';
    subLabel = 'Gesto: Joinha (Thumbs Up) 👍';
    bgColor = 'bg-[#86EFAC]';
    IconComponent = <ArrowRight className="w-5 h-5 text-[#0C0A09]" />;
  } else if (gesture === 'THUMBS_DOWN' || gesture === 'SWIPE_LEFT') {
    label = 'Voltando Passo';
    subLabel = 'Gesto: Deslike (Thumbs Down) 👎';
    bgColor = 'bg-[#FED74C]';
    IconComponent = <ArrowLeft className="w-5 h-5 text-[#0C0A09]" />;
  } else if (gesture === 'OPEN_PALM') {
    label = 'Timer Alternado';
    subLabel = 'Gesto: Palma Aberta ✋';
    bgColor = 'bg-[#FDBA74]';
    IconComponent = <Hand className="w-5 h-5 text-[#0C0A09]" />;
  }

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none animate-spring-pop">
      <div
        className={`${bgColor} flex items-center gap-3 px-5 py-3 rounded-2xl border-2.5 border-[#0C0A09] neo-shadow-md`}
      >
        <div className="w-9 h-9 rounded-full bg-white border-2 border-[#0C0A09] flex items-center justify-center shrink-0">
          {IconComponent}
        </div>
        <div>
          <h4 className="font-display font-black text-sm text-[#0C0A09] tracking-tight">
            {label}
          </h4>
          <p className="text-xs font-bold text-[#1C1917]">{subLabel}</p>
        </div>
      </div>
    </div>
  );
};

export default GestureFeedbackToast;
