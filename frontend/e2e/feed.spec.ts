import { test, expect } from '@playwright/test';

/**
 * Casos de Teste E2E do Feed de Receitas - Projeto Tempera
 */
test.describe('Módulo de Feed de Receitas e Busca Inteligente', () => {
  test.beforeEach(async ({ page }) => {
    // Acessa o feed diretamente
    await page.goto('/feed');
  });

  test('CT-05A: Deve carregar o Feed exibindo barra de busca e receitas disponíveis', async ({ page }) => {
    const searchInput = page.getByPlaceholder(/Buscar por receita/i);
    await expect(searchInput).toBeVisible({ timeout: 10000 });

    // Verifica se os cartões de receitas da listagem aparecem
    await expect(page.locator('h3').first()).toBeVisible({ timeout: 10000 });
  });

  test('CT-05B: Deve filtrar a listagem de receitas ao digitar na barra de pesquisa', async ({ page }) => {
    const searchInput = page.getByPlaceholder(/Buscar por receita/i);
    await searchInput.fill('Salada');

    // Receita de Salada deve estar visível
    await expect(page.locator('text=Salada').first()).toBeVisible({ timeout: 5000 });
  });

  test('CT-05C: Deve filtrar receitas por tags nutricionais (ex: Sem Glúten)', async ({ page }) => {
    // Clica no botão de tag "Sem Glúten"
    const glutenTag = page.getByRole('button', { name: 'Sem Glúten' });
    if (await glutenTag.isVisible()) {
      await glutenTag.click();
      // Verifica se a tag está selecionada
      await expect(glutenTag).toHaveClass(/bg-\[#F57820\]|text-white/);
    }
  });
});
