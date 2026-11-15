'use client';

import React, { useState } from 'react';
import { Check, Pencil } from 'lucide-react';
import type { DayOfWeek } from '../../types/api';
import {
  DAY_COLORS,
  DAYS_OF_WEEK,
  DEFAULT_DAY_SETTINGS,
  type DaySettings,
} from './mealPlannerConstants';

interface DayPersonalizationPanelProps {
  isOpen: boolean;
  daySettings: DaySettings;
  onChangeDaySettings: React.Dispatch<React.SetStateAction<DaySettings>>;
}

export default function DayPersonalizationPanel({
  isOpen,
  daySettings,
  onChangeDaySettings,
}: DayPersonalizationPanelProps) {
  const [editingDay, setEditingDay] = useState<DayOfWeek | null>(null);
  const [draftDayLabel, setDraftDayLabel] = useState('');

  if (!isOpen) return null;

  const updateDayColor = (day: DayOfWeek, colorName: string) => {
    const color = DAY_COLORS.find((item) => item.name === colorName);
    if (!color) return;

    onChangeDaySettings((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        color: color.value,
        soft: color.soft,
      },
    }));
  };

  const saveDayName = (day: DayOfWeek) => {
    const cleanLabel = draftDayLabel.trim();

    if (cleanLabel) {
      onChangeDaySettings((prev) => ({
        ...prev,
        [day]: { ...prev[day], label: cleanLabel },
      }));
    }

    setEditingDay(null);
    setDraftDayLabel('');
  };

  const resetPersonalization = () => {
    onChangeDaySettings(DEFAULT_DAY_SETTINGS);
  };

  return (
    <section className="mb-6 rounded-3xl border-2 border-[#0C0A09] bg-white p-4 shadow-[4px_4px_0_#0C0A09] sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-black">Deixe a semana com a sua cara</h2>
          <p className="mt-1 text-xs text-[#78716C]">
            As cores e os nomes ficam salvos neste navegador.
          </p>
        </div>
        <button
          type="button"
          onClick={resetPersonalization}
          className="text-xs font-extrabold underline underline-offset-4"
        >
          Restaurar padrão
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {DAYS_OF_WEEK.map((day) => (
          <div
            key={day.key}
            className="rounded-2xl border p-3"
            style={{
              backgroundColor: daySettings[day.key].soft,
              borderColor: daySettings[day.key].color,
            }}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-extrabold">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: daySettings[day.key].color }}
                />
                {daySettings[day.key].label}
              </span>
              <button
                type="button"
                onClick={() => {
                  setEditingDay(day.key);
                  setDraftDayLabel(daySettings[day.key].label);
                }}
                aria-label={`Editar nome de ${daySettings[day.key].label}`}
                className="rounded-lg p-1.5 hover:bg-white"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </div>

            {editingDay === day.key && (
              <form
                className="mb-3 flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  saveDayName(day.key);
                }}
              >
                <input
                  value={draftDayLabel}
                  onChange={(event) => setDraftDayLabel(event.target.value)}
                  maxLength={28}
                  aria-label="Nome personalizado do dia"
                  className="min-w-0 flex-1 rounded-lg border border-[#D6CEC5] bg-white px-2 py-1.5 text-xs outline-none focus:border-[#0C0A09]"
                  autoFocus
                />
                <button
                  type="submit"
                  aria-label="Salvar nome"
                  className="rounded-lg bg-[#FED74C] p-1.5"
                >
                  <Check className="h-4 w-4" />
                </button>
              </form>
            )}

            <div
              className="flex flex-wrap gap-2"
              aria-label={`Cor de ${daySettings[day.key].label}`}
            >
              {DAY_COLORS.map((color) => (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => updateDayColor(day.key, color.name)}
                  title={color.name}
                  aria-label={`Usar cor ${color.name}`}
                  aria-pressed={daySettings[day.key].color === color.value}
                  className={`h-7 w-7 rounded-full border-2 transition ${
                    daySettings[day.key].color === color.value
                      ? 'border-[#0C0A09] ring-2 ring-[#0C0A09]/20 ring-offset-1'
                      : 'border-white hover:scale-110'
                  }`}
                  style={{ backgroundColor: color.value }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
