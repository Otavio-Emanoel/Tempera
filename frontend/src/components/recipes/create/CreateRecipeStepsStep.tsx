'use client';

import React, { useState } from 'react';
import { Clock, Plus, Trash2, Upload } from 'lucide-react';
import { api } from '../../../services/api';
import { resolveMediaUrl } from '../../../utils/mediaUrl';
import { sanitizeErrorMessage } from '../../../utils/friendlyError';

export interface StepDraft {
  order: number;
  instruction: string;
  estimatedTimeMinutes?: number;
  videoUrl?: string;
}

interface CreateRecipeStepsStepProps {
  steps: StepDraft[];
  onStepsChange: React.Dispatch<React.SetStateAction<StepDraft[]>>;
  inputClassName: string;
  onError: (message: string) => void;
}

/**
 * Etapa 3 do assistente de criação: lista ordenada (base 1) de etapas de preparo com tempo e vídeo por passo.
 */
export default function CreateRecipeStepsStep({
  steps,
  onStepsChange,
  inputClassName,
  onError,
}: CreateRecipeStepsStepProps) {
  const [uploadingStepIdx, setUploadingStepIdx] = useState<number | null>(null);

  const handleAddStep = () => {
    onStepsChange((current) => [
      ...current,
      { order: current.length + 1, instruction: '', estimatedTimeMinutes: 5, videoUrl: '' },
    ]);
  };

  const handleRemoveStep = (index: number) => {
    onStepsChange((current) =>
      current
        .filter((_, i) => i !== index)
        .map((step, idx) => ({ ...step, order: idx + 1 }))
    );
  };

  const handleUploadStepVideoFile = async (index: number, file: File) => {
    onError('');
    setUploadingStepIdx(index);
    try {
      const uploaded = await api.media.upload(file, 'steps');
      const finalUrl = resolveMediaUrl(uploaded.url) || uploaded.url;
      onStepsChange((current) =>
        current.map((item, itemIndex) => (itemIndex === index ? { ...item, videoUrl: finalUrl } : item))
      );
    } catch (error) {
      onError(sanitizeErrorMessage(error, `Não foi possível enviar o vídeo do passo ${index + 1}.`, 'midia'));
    } finally {
      setUploadingStepIdx(null);
    }
  };

  return (
    <div className="space-y-3">
      {steps.map((step, index) => {
        const displayOrder = index + 1;
        return (
          <article key={index} className="rounded-xl border border-[#0C0A09]/10 bg-[#FFF9F2] p-3.5 sm:p-4">
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs font-black text-[#0C0A09]">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FED74C]">
                  {displayOrder}
                </span>
                Passo {displayOrder}
              </span>
              <div className="flex items-center gap-2">
                <label className="relative flex items-center">
                  <Clock className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#8D877E]" />
                  <input
                    aria-label={`Tempo do passo ${displayOrder}`}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="5"
                    value={
                      typeof step.estimatedTimeMinutes === 'number' && step.estimatedTimeMinutes > 0
                        ? String(step.estimatedTimeMinutes)
                        : ''
                    }
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '');
                      onStepsChange((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index
                            ? {
                                ...item,
                                estimatedTimeMinutes:
                                  digits === '' ? undefined : Math.min(240, Number(digits)),
                              }
                            : item
                        )
                      );
                    }}
                    className="w-28 rounded-lg border border-[#0C0A09]/15 bg-white py-2 pl-8 pr-10 text-xs font-bold text-[#0C0A09] outline-none focus:border-[#F57820]"
                  />
                  <span className="pointer-events-none absolute right-2.5 text-[11px] font-bold text-[#8D877E]">
                    min
                  </span>
                </label>
                {steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveStep(index)}
                    aria-label={`Remover passo ${displayOrder}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9A5147] transition hover:bg-[#FEE2E2]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
            <textarea
              aria-label={`Instrução do passo ${displayOrder}`}
              placeholder="Descreva o que fazer nesta etapa..."
              value={step.instruction}
              onChange={(e) =>
                onStepsChange((current) =>
                  current.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, order: displayOrder, instruction: e.target.value } : item
                  )
                )
              }
              rows={2}
              className={`${inputClassName} resize-y bg-white`}
            />
            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                aria-label={`Vídeo do passo ${displayOrder}`}
                type="url"
                placeholder="Vídeo do passo (opcional: MP4 ou YouTube)"
                value={step.videoUrl || ''}
                onChange={(e) =>
                  onStepsChange((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, order: displayOrder, videoUrl: e.target.value } : item
                    )
                  )
                }
                className={`${inputClassName} flex-1 bg-white py-2 text-xs`}
              />
              <label className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-[#0C0A09] bg-[#FED74C] px-3 py-2 text-[11px] font-black text-[#0C0A09] transition hover:bg-[#FDE047]">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploadingStepIdx === index ? 'Enviando...' : 'Vídeo do passo'}</span>
                <input
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm"
                  disabled={uploadingStepIdx === index}
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) void handleUploadStepVideoFile(index, file);
                  }}
                />
              </label>
            </div>
          </article>
        );
      })}
      <button
        type="button"
        onClick={handleAddStep}
        className="mt-2 inline-flex items-center gap-2 rounded-lg border-2 border-dashed border-[#E1A16E] px-3.5 py-2.5 text-xs font-black text-[#A84B12] transition hover:bg-[#FFF1E0]"
      >
        <Plus className="h-4 w-4" /> Adicionar passo
      </button>
    </div>
  );
}
