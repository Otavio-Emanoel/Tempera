import { test, expect } from './helpers/patrol';

test.describe('06 - Geladeira Inteligente, Cardápio Semanal e Lista de Compras', () => {
  test('combina ingredientes na Geladeira, planeja refeição no Cardápio e gerencia Lista de Compras', async ({
    $,
  }) => {
    const user = await $.createUserViaApi();

    await $.resetApp();
    await $.passSplashToAuthChoice();
    await $.loginViaUi(user.email, user.password);

    // 1. Geladeira Inteligente
    await $('tab-AiFridgeTab').tap();
    await $('ai-fridge-screen').expectVisible();

    await $('fridge-custom-input').enterText('Ovos');
    await $('fridge-add-custom-btn').tap();
    await $('fridge-custom-input').enterText('Tomate');
    await $('fridge-add-custom-btn').tap();

    await $('fridge-search-btn').tap();
    await expect(async () => {
      const hasRecipes = await $('fridge-add-missing-btn').count();
      const hasPrompt = await $.text('Sugerir com IA').count();
      expect(hasRecipes + hasPrompt).toBeGreaterThan(0);
    }).toPass({ timeout: 15000 });

    if (await $('fridge-add-missing-btn').isVisible()) {
      await $('fridge-add-missing-btn').tap();
      if (await $('alert-modal-primary').isVisible()) {
        await $('alert-modal-primary').tap();
      } else {
        await $('alert-modal-primary').waitUntilVisible(10000).catch(() => {});
        if (await $('alert-modal-primary').isVisible()) {
          await $('alert-modal-primary').tap();
        }
      }
    }

    // 2. Cardápio Semanal
    await $('tab-MealPlannerTab').tap();
    await $('meal-planner-screen').expectVisible();

    const firstEmptySlot = $.page
      .locator('[data-testid^="meal-planner-slot-add-"]:visible')
      .first();
    await expect(firstEmptySlot).toBeVisible({ timeout: 15000 });
    await firstEmptySlot.click();

    await $('meal-planner-picker-modal').waitUntilVisible(10000);
    await $('meal-planner-picker-item').waitUntilVisible(15000);
    await $('meal-planner-picker-item').tap();
    await $('meal-planner-picker-modal').waitUntilHidden();

    // Exporta ingredientes do cardápio para Lista de Compras
    await $('meal-planner-export-btn').tap();
    await $('alert-modal-primary').waitUntilVisible(15000);
    await $('alert-modal-primary').tap();
    await $('alert-modal').waitUntilHidden();

    // 3. Lista de Compras: adição manual, M7 qty edit sem marcar check, limpar concluídos e persistência
    await $('tab-ShoppingListTab').tap();
    await $('shopping-list-screen').expectVisible();

    const keepItemName = `Abacate Patrol ${Date.now()}`;
    const checkItemName = `Limao Patrol ${Date.now()}`;

    await $('shopping-add-name').enterText(keepItemName);
    await $('shopping-add-qty').enterText('3 un');
    await $('shopping-add-submit').tap();
    await expect($.text(keepItemName).locator).toBeVisible({ timeout: 15000 });

    await $('shopping-add-name').enterText(checkItemName);
    await $('shopping-add-qty').enterText('2 un');
    await $('shopping-add-submit').tap();
    await expect($.text(checkItemName).locator).toBeVisible({ timeout: 15000 });

    // Valida M7: clicar no pill de quantidade abre edição inline em vez de marcar o item
    const firstQtyPill = $.page.locator('[data-testid^="shopping-item-qty-"]:visible').first();
    await firstQtyPill.click();
    await $.text('Cancelar').expectVisible();
    await $.text('Cancelar').tap();
    await expect($.text(keepItemName).locator).toBeVisible();

    // Marca um item e limpa concluídos pelo AlertModal (C2)
    const lastCheck = $.page.locator('[data-testid^="shopping-item-check-"]:visible').first();
    await lastCheck.click();

    await $('shopping-clear-checked').waitUntilVisible(15000);
    await $('shopping-clear-checked').tap();
    await $('alert-modal-primary').waitUntilVisible(10000);
    await $('alert-modal-primary').tap();
    await $.text('Lista Atualizada!').waitUntilVisible(10000);
    await $('alert-modal-primary').tap();
    await $('alert-modal').waitUntilHidden();

    await $('shopping-refresh-button').tap();

    // Recarrega a página e valida persistência real na API
    await $.page.reload({ waitUntil: 'domcontentloaded' });
    await $('feed-screen').waitUntilVisible(20000);
    await $('tab-ShoppingListTab').tap();
    await $('shopping-list-screen').expectVisible();
    const checksAfterReload = await $.page
      .locator('[data-testid^="shopping-item-check-"]:visible')
      .count();
    expect(checksAfterReload).toBeGreaterThan(0);
  });
});
