import { test, expect } from '@playwright/test';

/**
 * Casos de Teste E2E de Lista de Compras - Projeto Tempera
 */
test.describe('Módulo de Lista de Compras Inteligente', () => {
  test.beforeEach(async ({ page }) => {
    // Intercepta rotas da API para fornecer estado mock consistente
    await page.route('**/api/shopping-list**', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            totalItems: 2,
            checkedItems: 1,
            pendingItems: 1,
            items: [
              { id: 'item-1', name: 'Mandioquinha fresca', quantity: '500g', category: 'produce', checked: false },
              { id: 'item-2', name: 'Tomate cereja orgânico', quantity: '1 bandeja', category: 'produce', checked: true },
            ],
            groupedByCategory: {
              produce: [
                { id: 'item-1', name: 'Mandioquinha fresca', quantity: '500g', category: 'produce', checked: false },
                { id: 'item-2', name: 'Tomate cereja orgânico', quantity: '1 bandeja', category: 'produce', checked: true },
              ],
            },
          }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true }),
        });
      }
    });

    // Navega para a página de lista de compras
    await page.goto('/shopping-list');
  });

  test('CT-04A: Deve exibir título e itens existentes na lista de compras', async ({ page }) => {
    // Valida título da página
    await expect(page.getByRole('heading', { name: /Lista de Compras Inteligente/i })).toBeVisible();

    // Valida presença dos itens mockados
    await expect(page.getByText('Mandioquinha fresca')).toBeVisible();
    await expect(page.getByText('Tomate cereja orgânico')).toBeVisible();
  });

  test('CT-04B: Deve adicionar um novo ingrediente à lista através do formulário rápido', async ({ page }) => {
    const inputName = page.getByPlaceholder(/Adicionar item/i);
    const inputQty = page.getByPlaceholder(/Qtd/i);
    const addBtn = page.getByRole('button', { name: /Adicionar/i });

    // Preenche os dados do novo item
    await inputName.fill('Azeite Trufado Especial');
    await inputQty.fill('2 vidros');

    // Clica no botão adicionar
    await addBtn.click();

    // Valida que o item aparece na interface
    await expect(page.getByText('Azeite Trufado Especial')).toBeVisible();
    await expect(page.getByText('2 vidros')).toBeVisible();

    // Valida que os campos foram limpos após submissão
    await expect(inputName).toHaveValue('');
  });

  test('CT-04C: Deve alternar o status de item comprado ao clicar no item', async ({ page }) => {
    // Localiza o item não checado
    const itemText = page.getByText('Mandioquinha fresca');
    await expect(itemText).toBeVisible();

    // Clica no item para marcar como comprado
    await itemText.click();

    // O item deve receber a classe line-through que indica conclusão
    await expect(itemText).toHaveClass(/line-through/);
  });
});
