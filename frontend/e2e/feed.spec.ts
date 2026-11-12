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
    await page.getByRole('button', { name: 'Filtros', exact: true }).click();

    const glutenTag = page.getByRole('button', { name: 'Sem Glúten' });
    await expect(glutenTag).toBeVisible();
    await glutenTag.click();
    await expect(glutenTag).toHaveClass(/bg-\[#F57820\]|text-white/);
  });

  test('CT-05D: Deve filtrar receitas por país de origem', async ({ page }) => {
    await page.getByRole('button', { name: 'Filtros', exact: true }).click();

    const franceFilter = page.getByRole('button', { name: /França/ });
    await expect(franceFilter).toBeVisible({ timeout: 10000 });
    await expect(franceFilter).toContainText('🇫🇷');
    await franceFilter.click();

    await expect(page.getByRole('heading', { name: 'Ratatouille Provençal' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Chana Masala de Grão-de-Bico' })).toHaveCount(0);
  });
});
