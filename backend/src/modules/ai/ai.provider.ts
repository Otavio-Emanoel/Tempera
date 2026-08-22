import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { env } from '../../config/env.js';
import type { LanguageModel } from 'ai';

/**
 * Retorna a instância do modelo de linguagem de acordo com a configuração ativa
 * (Ollama localmente no PC ou Google Gemini na nuvem).
 */
export function getAiModel(): LanguageModel {
  if (env.AI_PROVIDER === 'gemini') {
    const google = createGoogleGenerativeAI({
      apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || '',
    });
    return google('gemini-1.5-flash');
  }

  // Por padrão usa Ollama local (compatível com API OpenAI na porta 11434)
  const ollama = createOpenAI({
    baseURL: env.OLLAMA_BASE_URL,
    apiKey: 'ollama',
  });
  return ollama(env.OLLAMA_MODEL);
}
