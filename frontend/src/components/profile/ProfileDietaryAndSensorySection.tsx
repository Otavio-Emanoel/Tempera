'use client';

import React from 'react';
import { Shield, Cookie } from 'lucide-react';
import { ALLERGEN_OPTIONS, TEXTURE_AVERSIONS } from './profileConstants';

interface ChipSelectorCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  options: string[];
  selectedItems: string[];
  selectedClassName: string;
  formatLabel: (item: string, isSelected: boolean) => string;
  onToggle: (item: string) => void;
}

function ChipSelectorCard({
  icon,
  title,
  description,
  options,
  selectedItems,
  selectedClassName,
  formatLabel,
  onToggle,
}: ChipSelectorCardProps) {
  return (
    <div className="bg-white neo-border neo-shadow-sm rounded-3xl p-6 sm:p-7 space-y-4">
      <div className="flex items-center gap-2 border-b pb-2">
        {icon}
        <h2 className="text-base font-black text-[#0C0A09] font-display">
          {title}
        </h2>
      </div>
      <p className="text-xs text-[#787878]">
        {description}
      </p>

      <div className="flex flex-wrap gap-2">
        {options.map((item) => {
          const isSelected = selectedItems.includes(item);
          return (
            <button
              key={item}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggle(item)}
              className={`px-3.5 py-2 rounded-xl neo-border-sm font-display text-xs font-black cursor-pointer transition-all active:scale-95 ${
                isSelected
                  ? selectedClassName
                  : 'bg-[#FFF9F2] text-[#0C0A09] hover:bg-white'
              }`}
            >
              {formatLabel(item, isSelected)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface ProfileDietaryAndSensorySectionProps {
  selectedRestrictions: string[];
  selectedTextures: string[];
  onToggleRestriction: (item: string) => void;
  onToggleTexture: (item: string) => void;
}

/**
 * Seções 2 e 3 do perfil: seleção de alérgenos/intolerâncias críticas
 * e matriz sensorial de aversões a texturas alimentares.
 */
export default function ProfileDietaryAndSensorySection({
  selectedRestrictions,
  selectedTextures,
  onToggleRestriction,
  onToggleTexture,
}: ProfileDietaryAndSensorySectionProps) {
  return (
    <>
      {/* 2. ALÉRGENOS & RESTRIÇÕES ALIMENTARES */}
      <ChipSelectorCard
        icon={<Shield className="w-5 h-5 text-[#DC2626]" />}
        title="2. Alérgenos & Intolerâncias Críticas"
        description="A IA do Tempera filtrará automaticamente receitas com estes ingredientes para evitar contaminação:"
        options={ALLERGEN_OPTIONS}
        selectedItems={selectedRestrictions}
        selectedClassName="bg-[#DC2626] text-white neo-shadow-sm"
        formatLabel={(item, isSelected) => (isSelected ? `✕ ${item}` : `+ ${item}`)}
        onToggle={onToggleRestriction}
      />

      {/* 3. MATRIZ DE AVERSÕES A TEXTURAS SENSORIAIS */}
      <ChipSelectorCard
        icon={<Cookie className="w-5 h-5 text-[#F57820]" />}
        title="3. Matriz Sensorial de Texturas Alimentares"
        description="Selecione as texturas que causam desconforto sensorial ou aversão na mastigação:"
        options={TEXTURE_AVERSIONS}
        selectedItems={selectedTextures}
        selectedClassName="bg-[#F57820] text-white neo-shadow-sm"
        formatLabel={(item, isSelected) => (isSelected ? `✓ ${item}` : item)}
        onToggle={onToggleTexture}
      />
    </>
  );
}
