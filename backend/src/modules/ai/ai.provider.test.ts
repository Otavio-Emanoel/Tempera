import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getAiModel } from './ai.provider.js';
import { env } from '../../config/env.js';

describe('Provedor de Modelos de Linguagem (getAiModel)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('deve instanciar o modelo padrão via Ollama local com baseURL configurada', () => {
    const originalProvider = env.AI_PROVIDER;
    env.AI_PROVIDER = 'ollama';

    const model = getAiModel();
    expect(model).toBeDefined();
    expect(typeof model).toBe('object');
    expect((model as any).modelId).toBe(env.OLLAMA_MODEL);

    env.AI_PROVIDER = originalProvider;
  });

  it('deve selecionar o modelo Google Gemini 1.5 Flash quando AI_PROVIDER for gemini', () => {
    const originalProvider = env.AI_PROVIDER;
    env.AI_PROVIDER = 'gemini';

    const model = getAiModel();
    expect(model).toBeDefined();
    expect((model as any).modelId).toBe('gemini-1.5-flash');

    env.AI_PROVIDER = originalProvider;
  });
});
