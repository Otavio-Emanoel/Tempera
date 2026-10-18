'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Plus,
  Trash2,
  ChefHat,
  Sparkles,
  Clock,
  Users,
  Image as ImageIcon,
  Check,
} from 'lucide-react';
import AppHeader from '../../../components/layout/AppHeader';
import ApiStatusBanner from '../../../components/layout/ApiStatusBanner';
import { api } from '../../../services/api';
import type { DifficultyLevel } from '../../../types/api';

export default function CreateRecipePage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Estados do formulário
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficultyLevel, setDifficultyLevel] = useState<DifficultyLevel>('BEGINNER');
  const [estimatedTimeMinutes, setEstimatedTimeMinutes] = useState(25);
  const [servings, setServings] = useState(2);
  const [imageUrl, setImageUrl] = useState(
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'
  );
  const [tagsInput, setTagsInput] = useState('Sem Glúten, Zero Lactose, Rápido');

  // Ingredientes
  const [ingredients, setIngredients] = useState([
    { name: 'Peito de frango em cubos', quantity: '300g' },
    { name: 'Azeite de oliva extravirgem', quantity: '2 colheres de sopa' },
    { name: 'Alho triturado', quantity: '2 dentes' },
  ]);

  // Etapas
  const [steps, setSteps] = useState([
    { order: 1, instruction: 'Higienize bem todos os ingredientes e corte em pedaços uniformes.', estimatedTimeMinutes: 5 },
    { order: 2, instruction: 'Aqueça a frigideira com azeite e doure o alho por 1 minuto.', estimatedTimeMinutes: 2 },
    { order: 3, instruction: 'Adicione o frango e os temperos, cozinhando em fogo médio até dourar.', estimatedTimeMinutes: 10 },
  ]);

  const handleAddIngredient = () => {
    setIngredients([...ingredients, { name: '', quantity: '' }]);
  };

  const handleRemoveIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const handleAddStep = () => {
    setSteps([
      ...steps,
      { order: steps.length + 1, instruction: '', estimatedTimeMinutes: 5 },
    ]);
  };

  const handleRemoveStep = (index: number) => {
    const updated = steps
      .filter((_, i) => i !== index)
      .map((step, idx) => ({ ...step, order: idx + 1 }));
    setSteps(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!title.trim() || !description.trim()) {
      setErrorMessage('Por favor, informe o título e uma breve descrição da receita.');
      return;
    }

    const validIngredients = ingredients.filter((i) => i.name.trim() && i.quantity.trim());
    if (validIngredients.length === 0) {
      setErrorMessage('Adicione pelo menos um ingrediente com quantidade.');
      return;
    }

    const validSteps = steps.filter((s) => s.instruction.trim());
    if (validSteps.length === 0) {
      setErrorMessage('Adicione pelo menos uma etapa de preparo.');
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedTags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const created = await api.recipes.create({
        title,
        description,
        difficultyLevel,
        estimatedTimeMinutes: Number(estimatedTimeMinutes),
        servings: Number(servings),
        imageUrl: imageUrl.trim() || undefined,
        tags: parsedTags,
        ingredients: validIngredients,
        steps: validSteps,
      });

      router.push(`/recipes/${created.id || ''}`);
    } catch {
      // Se a API estiver offline, simula criação e volta para o feed
      router.push('/feed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/feed');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F2] pb-24 lg:pb-12 animate-page-enter">
      <AppHeader />
      <ApiStatusBanner />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 flex-1 w-full">
        {/* BOTÃO VOLTAR */}
        <button
          onClick={handleBack}
          className="inline-flex items-center gap-2 bg-white hover:bg-[#FED74C] text-[#0C0A09] px-4 py-2 rounded-xl neo-border-sm neo-shadow-sm font-display text-xs font-black transition-colors cursor-pointer mb-5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar</span>
        </button>

        <div className="bg-white neo-border neo-shadow-lg rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-[#FED74C] neo-border-sm flex items-center justify-center">
              <ChefHat className="w-6 h-6 text-[#0C0A09]" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#0C0A09] font-display">
                Estúdio de Criação de Receitas
              </h1>
              <p className="text-xs text-[#787878] font-medium mt-0.5">
                Compartilhe sua receita com a comunidade inclusiva do Tempera
              </p>
            </div>
          </div>

          {errorMessage && (
            <div className="bg-[#FEE2E2] text-[#DC2626] neo-border-sm p-3 rounded-xl text-xs font-bold mb-6">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* INFORMAÇÕES BÁSICAS */}
            <div className="space-y-4">
              <h2 className="text-base font-black text-[#0C0A09] font-display border-b pb-2">
                1. Informações Básicas
              </h2>

              <div>
                <label className="block text-xs font-black text-[#0C0A09] font-display mb-1">
                  Título da Receita *
                </label>
                <input
                  type="text"
                  placeholder="Ex: Frango ao Molho de Laranja e Gengibre"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-[#FFF9F2] neo-border-sm p-3 rounded-xl text-sm font-bold text-[#0C0A09] focus:outline-none focus:ring-2 focus:ring-[#0C0A09]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-black text-[#0C0A09] font-display mb-1">
                  Descrição Curta ou Dica Inclusiva *
                </label>
                <textarea
                  placeholder="Conte um pouco sobre o sabor, facilidade digestiva e para quem este prato é ideal..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full bg-[#FFF9F2] neo-border-sm p-3 rounded-xl text-xs font-medium text-[#0C0A09] focus:outline-none focus:ring-2 focus:ring-[#0C0A09]"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-black text-[#0C0A09] font-display mb-1">
                    Nível de Dificuldade
                  </label>
                  <select
                    value={difficultyLevel}
                    onChange={(e) => setDifficultyLevel(e.target.value as DifficultyLevel)}
                    className="w-full bg-[#FFF9F2] neo-border-sm p-3 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
                  >
                    <option value="BEGINNER">Iniciante / Fácil</option>
                    <option value="INTERMEDIATE">Intermediário</option>
                    <option value="ADVANCED">Avançado / Chef</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black text-[#0C0A09] font-display mb-1">
                    Tempo Estimado (minutos)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={240}
                    value={estimatedTimeMinutes}
                    onChange={(e) => setEstimatedTimeMinutes(Number(e.target.value))}
                    className="w-full bg-[#FFF9F2] neo-border-sm p-3 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-[#0C0A09] font-display mb-1">
                    Porções Padrão
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={servings}
                    onChange={(e) => setServings(Number(e.target.value))}
                    className="w-full bg-[#FFF9F2] neo-border-sm p-3 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-[#0C0A09] font-display mb-1">
                  Tags & Restrições (separadas por vírgula)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Sem Glúten, Zero Lactose, Vegano, Proteico"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="w-full bg-[#FFF9F2] neo-border-sm p-3 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-[#0C0A09] font-display mb-1">
                  URL da Foto de Capa (Opcional)
                </label>
                <div className="flex gap-3 items-center">
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/..."
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="flex-1 bg-[#FFF9F2] neo-border-sm p-3 rounded-xl text-xs font-medium text-[#0C0A09] focus:outline-none"
                  />
                  {imageUrl && (
                    <div className="w-12 h-12 rounded-xl neo-border-sm overflow-hidden relative flex-shrink-0 bg-white">
                      <Image src={imageUrl} alt="Prévia" fill className="object-cover" />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* INGREDIENTES */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b pb-2">
                <h2 className="text-base font-black text-[#0C0A09] font-display">
                  2. Ingredientes ({ingredients.length})
                </h2>
                <button
                  type="button"
                  onClick={handleAddIngredient}
                  className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-3 py-1 rounded-xl neo-border-sm font-display text-xs font-black flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar</span>
                </button>
              </div>

              <div className="space-y-2">
                {ingredients.map((ing, idx) => (
                  <div key={idx} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      placeholder="Nome do ingrediente"
                      value={ing.name}
                      onChange={(e) => {
                        const copy = [...ingredients];
                        copy[idx].name = e.target.value;
                        setIngredients(copy);
                      }}
                      className="flex-1 sm:flex-[2] min-w-0 bg-[#FFF9F2] neo-border-sm p-2.5 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
                    />
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <input
                        type="text"
                        placeholder="Qtd (ex: 2 xícaras)"
                        value={ing.quantity}
                        onChange={(e) => {
                          const copy = [...ingredients];
                          copy[idx].quantity = e.target.value;
                          setIngredients(copy);
                        }}
                        className="flex-1 min-w-0 bg-[#FFF9F2] neo-border-sm p-2.5 rounded-xl text-xs font-bold text-[#0C0A09] focus:outline-none"
                      />
                      {ingredients.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveIngredient(idx)}
                          aria-label={`Remover ingrediente ${idx + 1}`}
                          className="p-2.5 bg-[#FEE2E2] text-[#DC2626] neo-border-sm rounded-xl cursor-pointer hover:scale-105 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ETAPAS DE PREPARO */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b pb-2">
                <h2 className="text-base font-black text-[#0C0A09] font-display">
                  3. Etapas de Preparo ({steps.length})
                </h2>
                <button
                  type="button"
                  onClick={handleAddStep}
                  className="bg-[#FED74C] hover:bg-[#FFEE8B] text-[#0C0A09] px-3 py-1 rounded-xl neo-border-sm font-display text-xs font-black flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar Passo</span>
                </button>
              </div>

              <div className="space-y-3">
                {steps.map((step, idx) => (
                  <div key={idx} className="bg-[#FFF9F2] neo-border-sm p-4 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-black text-xs text-[#0C0A09]">
                        Passo {step.order}
                      </span>
                      {steps.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStep(idx)}
                          className="text-[#DC2626] hover:scale-110 cursor-pointer p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <textarea
                      placeholder={`Descreva a instrução do passo ${step.order}...`}
                      value={step.instruction}
                      onChange={(e) => {
                        const copy = [...steps];
                        copy[idx].instruction = e.target.value;
                        setSteps(copy);
                      }}
                      rows={2}
                      className="w-full bg-white neo-border-sm p-2.5 rounded-xl text-xs font-medium text-[#0C0A09] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* BOTÃO FINAL DE SUBMISSÃO */}
            <div className="pt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleBack}
                className="bg-white hover:bg-[#FFF9F2] text-[#0C0A09] px-6 py-3 rounded-2xl neo-border-sm font-display text-xs font-black cursor-pointer"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-[#F57820] hover:bg-[#D8620D] text-white px-8 py-3 rounded-2xl neo-border neo-shadow-sm font-display text-xs sm:text-sm font-black flex items-center gap-2 cursor-pointer active:scale-95 transition-transform disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isSubmitting ? 'Publicando...' : 'Publicar Receita no Tempera'}</span>
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
