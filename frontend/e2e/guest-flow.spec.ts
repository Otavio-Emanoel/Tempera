import { test, expect } from '@playwright/test';

/**
 * Casos de Teste E2E de Modo Visitante (Guest Mode) - Projeto Tempera
 */
test.describe('Fluxo de Usuário Visitante (Guest Mode)', () => {
  test('CT-03: Deve permitir navegar como visitante sem autenticação até o Feed', async ({ page }) => {
    // 1. Acessa a raiz
    await page.goto('/');

    // 2. Avança pelo splash se visível
    const splash = page.locator('div[aria-label*="Tela de Splash"]');
    if (await splash.isVisible()) {
      await splash.click();
    }

    // 3. Localiza e aciona o botão "Explorar como visitante" na AuthChoiceScreen
    const guestBtn = page.getByRole('button', { name: /Explorar como visitante/i });
    await expect(guestBtn).toBeVisible({ timeout: 5000 });
    await guestBtn.click();

    // 4. Deve redirecionar diretamente para o Feed de receitas
    await expect(page).toHaveURL(/.*feed/, { timeout: 10000 });

    // 5. Verifica se os componentes do Feed foram carregados
    await expect(page.getByRole('heading', { name: /Inspirações Culinárias/i, level: 2 }).or(page.getByPlaceholder(/Buscar por receita/i))).toBeVisible();
  });
});
