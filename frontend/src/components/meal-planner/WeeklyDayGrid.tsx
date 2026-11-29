'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Clock3, Plus, Trash2 } from 'lucide-react';
import type { DayOfWeek, MealSlot, WeeklyPlan } from '../../types/api';
import {
  DAYS_OF_WEEK,
  SLOTS,
  type DaySettings,
} from './mealPlannerConstants';

interface WeeklyDayGridProps {
  weeklyPlan: WeeklyPlan | null;
  isLoading: boolean;
  daySettings: DaySettings;
  onRequestRemoveSlot: (
    day: DayOfWeek,
    slot: MealSlot,
    recipeTitle?: string,
  ) => void;
  onOpenSlotPicker: (day: DayOfWeek, slot: MealSlot) => void;
}

export default function WeeklyDayGrid({
  weeklyPlan,
  isLoading,
  daySettings,
  onRequestRemoveSlot,
  onOpenSlotPicker,
}: WeeklyDayGridProps) {
  if (isLoading || !weeklyPlan) {
    return (
      <div className="rounded-3xl border-2 border-[#0C0A09] bg-white p-12 text-center shadow-[4px_4px_0_#0C0A09]">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#0C0A09] border-t-[#FED74C]" />
        <p className="font-black">Carregando seu cardápio...</p>
        <p className="mt-1 text-sm text-[#78716C]">
          Só um instante, estamos organizando a semana.
        </p>
      </div>
    );
  }

  return (
    <section className="grid items-start gap-4 lg:grid-cols-2">
      {DAYS_OF_WEEK.map((day) => {
        const dayData = weeklyPlan[day.key] || {};
        const filledCount = SLOTS.filter((slot) =>
          Boolean(dayData[slot.key]),
        ).length;
        const settings = daySettings[day.key];

        return (
          <article
            key={day.key}
            className="overflow-hidden rounded-3xl border-2 shadow-[4px_4px_0_#0C0A09] transition"
            style={{
              backgroundColor: settings.soft,
              borderColor: settings.color,
            }}
          >
            <div className="flex items-center justify-between gap-3 border-b border-black/10 px-4 py-4 text-left sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#0C0A09] text-sm font-black"
                  style={{ backgroundColor: settings.color }}
                >
                  {day.short.toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-base font-black sm:text-lg">
                    {settings.label}
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-[#68635D]">
                    {filledCount} de 4 refeições planejadas
                  </p>
                </div>
              </div>
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#0C0A09]/15"
                style={{ backgroundColor: settings.color }}
              />
            </div>

            <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
              {SLOTS.map((slot) => {
                const meal = dayData[slot.key];
                const SlotIcon = slot.icon;

                return (
                  <div
                    key={slot.key}
                    className={`group flex min-h-[156px] flex-col rounded-2xl border p-3 transition ${
                      meal
                        ? 'border-black/10 bg-white/90 hover:border-[#0C0A09]/40'
                        : 'border-dashed border-black/20 bg-white/45'
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-wide text-[#78716C]">
                        <span
                          className="flex h-7 w-7 items-center justify-center rounded-lg"
                          style={{
                            backgroundColor: `${slot.accent}22`,
                            color: slot.accent,
                          }}
                        >
                          <SlotIcon className="h-4 w-4" />
                        </span>
                        {slot.label}
                      </span>

                      {meal && (
                        <button
                          type="button"
                          onClick={() =>
                            onRequestRemoveSlot(day.key, slot.key, meal.recipeTitle)
                          }
                          title="Remover refeição"
                          aria-label={`Remover ${meal.recipeTitle}`}
                          className="rounded-lg p-1.5 text-[#A8A29E] transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {meal ? (
                      <>
                        <div className="flex flex-1 gap-3">
                          {meal.recipeImageUrl && (
                            <div className="relative h-[66px] w-[66px] shrink-0 overflow-hidden rounded-xl bg-[#F5F0E8]">
                              <Image
                                src={meal.recipeImageUrl}
                                alt={meal.recipeTitle}
                                fill
                                sizes="66px"
                                className="object-cover"
                                referrerPolicy="no-referrer"
                                unoptimized
                              />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <h3 className="line-clamp-3 text-sm font-extrabold leading-snug">
                              {meal.recipeTitle}
                            </h3>
                            {meal.estimatedTimeMinutes && (
                              <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#78716C]">
                                <Clock3 className="h-3.5 w-3.5" />
                                {meal.estimatedTimeMinutes} min
                              </span>
                            )}
                          </div>
                        </div>

                        <Link
                          href={
                            meal.recipeId
                              ? `/recipes/${meal.recipeId}`
                              : '/feed'
                          }
                          className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-xl border border-[#0C0A09]/15 bg-[#FFF9F2] px-3 py-2 text-xs font-extrabold transition hover:border-[#0C0A09] hover:bg-[#FED74C]"
                        >
                          Ver receita <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenSlotPicker(day.key, slot.key)}
                        className="flex flex-1 flex-col items-center justify-center rounded-xl px-2 py-3 text-center transition hover:bg-white"
                      >
                        <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-full border border-[#D6CEC5] bg-white text-[#78716C] transition group-hover:border-[#0C0A09] group-hover:bg-[#FED74C] group-hover:text-[#0C0A09]">
                          <Plus className="h-4 w-4" />
                        </span>
                        <span className="text-xs font-extrabold">
                          Adicionar receita
                        </span>
                        <span className="mt-1 text-[11px] text-[#A8A29E]">
                          Escolha um prato para este horário
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </article>
        );
      })}
    </section>
  );
}
