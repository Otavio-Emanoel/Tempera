import { test, expect } from '@playwright/test';

test.describe('Controle de Voz Hands-Free (Web Speech)', () => {
  test('Deve renderizar os controles de voz e responder aos comandos simulados', async ({ page }) => {
    // Acessar a tela de modo cozinha
    await page.goto('/recipes/1/cook');

    // 1. Verificar botão de controle de voz no topo
    const voiceToggle = page.getByTestId('voice-toggle-btn');
    await expect(voiceToggle).toBeVisible({ timeout: 10000 });

    // 2. Verificar que o widget flutuante de voz está visível
    const voiceWidget = page.getByTestId('voice-control-widget');
    await expect(voiceWidget).toBeVisible({ timeout: 5000 });

    // 3. Testar botão de ajuda / lista de comandos de voz
    const helpBtn = page.getByTestId('voice-help-btn');
    await expect(helpBtn).toBeVisible();
    await helpBtn.click();

    const cheatSheet = page.getByTestId('voice-cheat-sheet-modal');
    await expect(cheatSheet).toBeVisible();

    // Fechar o modal
    await page.waitForTimeout(300);
    const closeCheatSheet = page.getByTestId('voice-close-modal-btn');
    await closeCheatSheet.click({ force: true });
    await expect(cheatSheet).not.toBeVisible();

    // 4. Testar avanço de passo com o comando de voz simulado "Próximo"
    const simulateNextBtn = page.getByTestId('voice-simulate-next-btn');
    await expect(simulateNextBtn).toBeVisible();
    await simulateNextBtn.click({ force: true });

    // Deve exibir o Toast de feedback "Avançando Passo"
    const nextToast = page.getByTestId('voice-feedback-toast');
    await expect(nextToast).toBeVisible({ timeout: 5000 });
    await expect(nextToast).toContainText('Avançando Passo');

    // Aguardar o cooldown/toast
    await page.waitForTimeout(1500);

    // 5. Testar retorno de passo com o comando de voz simulado "Voltar"
    const simulatePrevBtn = page.getByTestId('voice-simulate-prev-btn');
    await expect(simulatePrevBtn).toBeVisible();
    await simulatePrevBtn.click({ force: true });

    const prevToast = page.getByTestId('voice-feedback-toast');
    await expect(prevToast).toBeVisible({ timeout: 5000 });
    await expect(prevToast).toContainText('Voltando Passo');

    // 6. Testar minimizar e re-expandir o widget de voz
    const minimizeBtn = page.getByTestId('voice-minimize-btn');
    await minimizeBtn.click({ force: true });

    const pill = page.getByTestId('voice-widget-minimized-pill');
    await expect(pill).toBeVisible();
    await pill.click({ force: true });
    await expect(voiceWidget).toBeVisible();

    // 7. Testar toggle do microfone
    const micToggleBtn = page.getByTestId('voice-toggle-mic-btn');
    await expect(micToggleBtn).toBeVisible();
    await micToggleBtn.click({ force: true });
  });
});

test.describe('Fallback Automático para Vosk pt-BR (Erro network na Web Speech API)', () => {
  test('Deve alternar para Vosk local quando SpeechRecognition falhar com network', async ({ page }) => {
    await page.addInitScript(() => {
      class FailingSpeechRecognition {
        continuous = true;
        interimResults = true;
        lang = 'pt-BR';
        maxAlternatives = 1;
        onstart: (() => void) | null = null;
        onend: (() => void) | null = null;
        onerror: ((ev: { error: string }) => void) | null = null;
        onresult: (() => void) | null = null;

        start() {
          setTimeout(() => {
            this.onerror?.({ error: 'network' });
            this.onend?.();
          }, 30);
        }
        stop() {
          this.onend?.();
        }
        abort() {
          this.onend?.();
        }
      }

      const win = window as unknown as Record<string, unknown>;
      win.SpeechRecognition = FailingSpeechRecognition;
      win.webkitSpeechRecognition = FailingSpeechRecognition;

      // Fornece stream de áudio sintético em Chromium headless para validar todo o pipeline AudioContext + Vosk WASM
      const mediaDevices = (navigator.mediaDevices || {}) as MediaDevices;
      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: {
          ...mediaDevices,
          getUserMedia: async () => {
            const Ctx =
              window.AudioContext ||
              (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            const ctx = new Ctx();
            const dest = ctx.createMediaStreamDestination();
            return dest.stream;
          },
        },
      });
    });

    await page.goto('/recipes/1/cook');

    const micToggleBtn = page.getByTestId('voice-toggle-mic-btn');
    await expect(micToggleBtn).toBeVisible({ timeout: 10000 });
    await micToggleBtn.click();

    const voiceWidget = page.getByTestId('voice-control-widget');
    await expect(voiceWidget).not.toContainText('Sem conexão para o reconhecimento de voz');

    // Aguarda carregamento real de /voice/vosk.js + /voice/vosk-model-small-pt-0.3.tar.gz e ativação da escuta
    await expect(page.getByTestId('voice-toggle-btn')).toContainText('OUVINDO', { timeout: 30000 });
    await expect(voiceWidget).toContainText('OUVINDO...');
  });

  test('Deve executar avançar uma única vez no interim e reconhecer Anterior logo em seguida', async ({ page }) => {
    await page.addInitScript(() => {
      class StreamingMockSpeechRecognition {
        continuous = true;
        interimResults = true;
        lang = 'pt-BR';
        maxAlternatives = 1;
        onstart: (() => void) | null = null;
        onend: (() => void) | null = null;
        onerror: ((ev: { error: string }) => void) | null = null;
        onresult: ((ev: {
          resultIndex: number;
          results: {
            length: number;
            [idx: number]: { isFinal: boolean; [sub: number]: { transcript: string; confidence: number } };
          };
        }) => void) | null = null;

        start() {
          this.onstart?.();
          const emit = (transcript: string, isFinal: boolean) => {
            this.onresult?.({
              resultIndex: 0,
              results: {
                length: 1,
                0: { isFinal, 0: { transcript, confidence: 0.95 } },
              },
            });
          };
          setTimeout(() => emit('avançar', false), 150);
          setTimeout(() => emit('avançar', false), 350);
          setTimeout(() => emit('avançar', true), 650);
          setTimeout(() => emit('avançar anterior', false), 1000);
        }
        stop() {
          this.onend?.();
        }
        abort() {
          this.onend?.();
        }
      }

      const win = window as unknown as Record<string, unknown>;
      win.SpeechRecognition = StreamingMockSpeechRecognition;
      win.webkitSpeechRecognition = StreamingMockSpeechRecognition;
    });

    await page.goto('/recipes/1/cook');

    const micToggleBtn = page.getByTestId('voice-toggle-mic-btn');
    await expect(micToggleBtn).toBeVisible({ timeout: 10000 });
    await micToggleBtn.click();

    // Deve avançar para o Passo 2 sem repetir para Passo 3 e depois voltar ao Passo 1 ao ouvir Anterior
    await expect(page.getByTestId('voice-feedback-toast')).toContainText('Avançando Passo', { timeout: 3000 });
    await expect(page.locator('body')).toContainText('Passo 2 de', { timeout: 3000 });
    await expect(page.locator('body')).not.toContainText('Passo 3 de');

    await expect(page.getByTestId('voice-feedback-toast')).toContainText('Voltando Passo', { timeout: 3000 });
    await expect(page.locator('body')).toContainText('Passo 1 de', { timeout: 3000 });

    // A palavra transcrita deve sumir da interface após executar o comando
    await expect(page.getByTestId('voice-control-widget')).not.toContainText('"avançar"', { timeout: 2500 });
  });
});
