import { test, expect } from '@playwright/test';

test.describe('Controle de Gestos Hands-Free (Web)', () => {
  test('Deve renderizar o controle de gestos e responder a simulações de gestos', async ({ page }) => {
    // Acessar a tela de modo cozinha
    await page.goto('/recipes/1/cook');

    // 1. Verificar botão de controle de gestos no topo
    const gesturesToggle = page.getByTestId('gestures-toggle-btn');
    await expect(gesturesToggle).toBeVisible({ timeout: 10000 });

    // 2. Verificar que o widget flutuante de gestos está visível com seus botões
    const advanceBtn = page.getByRole('button', { name: /👍 Avançar/i });
    await expect(advanceBtn).toBeVisible({ timeout: 5000 });

    const backBtn = page.getByRole('button', { name: /👎 Voltar/i });
    await expect(backBtn).toBeVisible();

    const timerBtn = page.getByRole('button', { name: /✋ Timer/i });
    await expect(timerBtn).toBeVisible();

    // 3. Testar avanço de passo com o gesto simulado 👍
    await advanceBtn.click({ force: true });

    // Deve exibir o Toast de feedback "Avançando Passo"
    const toast = page.locator('text=Avançando Passo');
    await expect(toast).toBeVisible({ timeout: 5000 });

    // Aguardar o cooldown de 1200ms para o próximo gesto
    await page.waitForTimeout(1400);

    // 4. Testar timer com o gesto simulado ✋
    await timerBtn.click({ force: true });
    const timerToast = page.locator('text=Timer Alternado');
    await expect(timerToast).toBeVisible({ timeout: 5000 });

    // Aguardar cooldown
    await page.waitForTimeout(1400);

    // 5. Testar retorno de passo com o gesto simulado 👎
    await backBtn.click({ force: true });
    const backToast = page.locator('text=Voltando Passo');
    await expect(backToast).toBeVisible({ timeout: 5000 });

    // 6. Testar minimizar e re-expandir o preview
    const minimizeBtn = page.getByTitle('Minimizar janela');
    await minimizeBtn.click({ force: true });

    const pill = page.getByTitle('Expandir câmera de gestos');
    await expect(pill).toBeVisible();
    await pill.click({ force: true });
    await expect(advanceBtn).toBeVisible();
  });
});
