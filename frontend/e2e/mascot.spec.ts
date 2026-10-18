import { test, expect } from '@playwright/test';

/**
 * Casos de Teste E2E de Interatividade e Acessibilidade do Mascote Nano
 */
test.describe('Interatividade e Feedback do Mascote Nano', () => {
  test('CT-06: Deve exibir balão de risada/interação ao clicar no Mascote Nano', async ({ page }) => {
    await page.goto('/');

    // Se estiver no splash, pula
    const splash = page.locator('div[aria-label*="Tela de Splash"]');
    if (await splash.isVisible()) {
      await splash.click();
    }

    // Na AuthChoiceScreen, localiza o mascote clicável
    const nanoBtn = page.getByRole('button', { name: /Clique no mascote Nano/i });
    await expect(nanoBtn).toBeVisible({ timeout: 5000 });

    // Clica no Nano
    await nanoBtn.click();

    // Deve exibir o balão/toast com risada/mensagem divertida do mascote
    const toastMessage = page.locator('div.animate-spring-pop');
    await expect(toastMessage).toBeVisible();
    await expect(toastMessage).toContainText(/🐥|Hahaha|Cozinhar|Huuum|Rindo|Adoro/i);
  });
});
