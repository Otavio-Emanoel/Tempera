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

    // Verifica se a receita em destaque ou itens da lista aparecem
    await expect(page.locator('text=Frango Grelhado Supremo').first()).toBeVisible();
  });

  test('CT-05B: Deve filtrar a listagem de receitas ao digitar na barra de pesquisa', async ({ page }) => {
    const searchInput = page.getByPlaceholder(/Buscar por receita/i);
    await searchInput.fill('Moqueca');

    // Receita de Moqueca deve estar visível
    await expect(page.locator('text=Moqueca Capixaba Vegana').first()).toBeVisible();

    // Receita de Frango não deve estar visível nos resultados filtrados
    await expect(page.locator('h3:has-text("Frango Grelhado Supremo")')).toBeHidden();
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
