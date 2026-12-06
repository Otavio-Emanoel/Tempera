import { test, expect } from '@playwright/test';
import {
  normalizeVoiceText,
  parseVoiceCommand,
} from '../src/services/voice/voiceService';

test.describe('Testes Unitários: Normalização e Parser de Voz (voiceService)', () => {
  test.describe('normalizeVoiceText', () => {
    test('deve remover acentos e diacríticos em português', () => {
      expect(normalizeVoiceText('próximo')).toBe('proximo');
      expect(normalizeVoiceText('açúcar')).toBe('acucar');
      expect(normalizeVoiceText('feijão')).toBe('feijao');
      expect(normalizeVoiceText('orégano')).toBe('oregano');
    });

    test('deve converter todo o texto para minúsculas', () => {
      expect(normalizeVoiceText('PRÓXIMO PASSO')).toBe('proximo passo');
      expect(normalizeVoiceText('INICIAR TIMER')).toBe('iniciar timer');
    });

    test('deve remover pontuações e caracteres especiais', () => {
      expect(normalizeVoiceText('próximo!')).toBe('proximo');
      expect(normalizeVoiceText('timer...?')).toBe('timer');
      expect(normalizeVoiceText('ingredientes;')).toBe('ingredientes');
      expect(normalizeVoiceText('(pausar timer)')).toBe('pausar timer');
    });

    test('deve fazer o trim de espaços extras', () => {
      expect(normalizeVoiceText('   voltar passo   ')).toBe('voltar passo');
    });
  });

  test.describe('parseVoiceCommand', () => {
    test('deve reconhecer comandos de avanço (NEXT_STEP)', () => {
      const phrases = [
        'próximo',
        'avançar',
        'avanca',
        'proximo passo',
        'seguir',
        'passo seguinte',
        'continua',
      ];
      for (const phrase of phrases) {
        const match = parseVoiceCommand(phrase);
        expect(match.type).toBe('NEXT_STEP');
        expect(match.transcript).toBe(phrase);
      }
    });

    test('deve reconhecer comandos de recuo (PREV_STEP)', () => {
      const phrases = [
        'voltar',
        'anterior',
        'passo anterior',
        'retornar',
        'recuar',
      ];
      for (const phrase of phrases) {
        const match = parseVoiceCommand(phrase);
        expect(match.type).toBe('PREV_STEP');
      }
    });

    test('deve reconhecer comandos de repetição de instrução (REPEAT_STEP)', () => {
      const phrases = [
        'repetir',
        'repete',
        'ler de novo',
        'falar de novo',
        'o que e pra fazer',
        'repita',
      ];
      for (const phrase of phrases) {
        const match = parseVoiceCommand(phrase);
        expect(match.type).toBe('REPEAT_STEP');
      }
    });

    test('deve reconhecer comandos de controle do timer (START, PAUSE, TOGGLE)', () => {
      expect(parseVoiceCommand('iniciar timer').type).toBe('START_TIMER');
      expect(parseVoiceCommand('comecar cronometro').type).toBe('START_TIMER');
      expect(parseVoiceCommand('pausar timer').type).toBe('PAUSE_TIMER');
      expect(parseVoiceCommand('parar cronometro').type).toBe('PAUSE_TIMER');
      expect(parseVoiceCommand('timer').type).toBe('TOGGLE_TIMER');
      expect(parseVoiceCommand('cronometro').type).toBe('TOGGLE_TIMER');
    });

    test('deve reconhecer comandos de listagem de ingredientes (READ_INGREDIENTS)', () => {
      expect(parseVoiceCommand('ingredientes').type).toBe('READ_INGREDIENTS');
      expect(parseVoiceCommand('quais ingredientes').type).toBe('READ_INGREDIENTS');
      expect(parseVoiceCommand('o que preciso').type).toBe('READ_INGREDIENTS');
    });

    test('deve reconhecer comandos de conclusão da receita (FINISH_RECIPE)', () => {
      expect(parseVoiceCommand('finalizar').type).toBe('FINISH_RECIPE');
      expect(parseVoiceCommand('concluir').type).toBe('FINISH_RECIPE');
      expect(parseVoiceCommand('terminei').type).toBe('FINISH_RECIPE');
      expect(parseVoiceCommand('pronto').type).toBe('FINISH_RECIPE');
    });

    test('deve reconhecer comandos de ajuda (HELP)', () => {
      expect(parseVoiceCommand('ajuda').type).toBe('HELP');
      expect(parseVoiceCommand('comandos').type).toBe('HELP');
      expect(parseVoiceCommand('o que posso falar').type).toBe('HELP');
    });

    test('deve reconhecer perguntas e dúvidas para a IA (ASK_AI)', () => {
      const res1 = parseVoiceCommand('Chef Nano, como substituo o ovo?');
      expect(res1.type).toBe('ASK_AI');
      expect(res1.query).toContain('como substituo o ovo?');

      const res2 = parseVoiceCommand('dica do chef para este passo');
      expect(res2.type).toBe('ASK_AI');

      const res3 = parseVoiceCommand('pergunta para ia posso assar no forno');
      expect(res3.type).toBe('ASK_AI');
    });

    test('deve reconhecer adição de ingredientes por voz (ADD_INGREDIENT)', () => {
      const match = parseVoiceCommand('adicionar manjericão fresco');
      expect(match.type).toBe('ADD_INGREDIENT');
      expect(match.ingredientPayload).toContain('manjericão fresco');
    });

    test('deve reconhecer geração de receita com IA (GENERATE_RECIPE)', () => {
      expect(parseVoiceCommand('criar receita com ia').type).toBe('GENERATE_RECIPE');
      expect(parseVoiceCommand('gerar receita da geladeira').type).toBe('GENERATE_RECIPE');
    });

    test('deve classificar frases não reconhecidas como UNKNOWN', () => {
      const match = parseVoiceCommand('abracadabra piririm pompom');
      expect(match.type).toBe('UNKNOWN');
    });

    test('deve priorizar PREV_STEP para Anterior, volta passo e passo anterior mesmo com palavra passo', () => {
      expect(parseVoiceCommand('Anterior').type).toBe('PREV_STEP');
      expect(parseVoiceCommand('volta passo').type).toBe('PREV_STEP');
      expect(parseVoiceCommand('passo anterior').type).toBe('PREV_STEP');
      expect(parseVoiceCommand('avançar anterior').type).toBe('PREV_STEP');
    });

    test('deve priorizar REPEAT_STEP, timers e READ_INGREDIENTS mesmo quando a frase inclui a palavra passo', () => {
      expect(parseVoiceCommand('repetir passo').type).toBe('REPEAT_STEP');
      expect(parseVoiceCommand('repita o passo').type).toBe('REPEAT_STEP');
      expect(parseVoiceCommand('iniciar timer do passo').type).toBe('START_TIMER');
      expect(parseVoiceCommand('ingredientes do passo').type).toBe('READ_INGREDIENTS');
    });
  });
});
