import { test, expect } from '@playwright/test';

test.describe('Controle de Voz Integrado e Geladeira Inteligente (Playwright)', () => {
  test('1. Modo Cozinha: Consulta ao Chef Nano por voz e exibição do card de IA', async ({ page }) => {
    // Acessar a tela de modo cozinha
    await page.goto('/recipes/1/cook');

    // 1. Verificar se o widget de voz está presente e ativo
    const voiceWidget = page.getByTestId('voice-control-widget');
    await expect(voiceWidget).toBeVisible({ timeout: 10000 });

    // 2. Verificar o botão de consulta rápida ao Chef Nano (IA) no widget
    const askAiBtn = page.getByTestId('voice-simulate-ask-ai-btn');
    await expect(askAiBtn).toBeVisible();

    // 3. Disparar comando de voz: "Chef Nano, como substituo o ovo?"
    await askAiBtn.click({ force: true });

    // 4. Verificar feedback visual do Toast para IA
    const toast = page.getByTestId('voice-feedback-toast');
    await expect(toast).toBeVisible({ timeout: 5000 });
    await expect(toast).toContainText('Chef Nano (IA)');

    // 5. Verificar que o card inteligente do Chef Nano é renderizado na tela com a resposta
    const aiCard = page.getByTestId('chef-nano-ai-card');
    await expect(aiCard).toBeVisible({ timeout: 7000 });
    await expect(aiCard).toContainText('Chef Nano (IA) Respondeu:');
    await expect(aiCard).toContainText(/substitu/i);

    // 6. Fechar o card de resposta do Chef Nano (sem force para aguardar a animação assentar)
    const closeAiCardBtn = page.getByTestId('close-ai-chef-card-btn');
    await expect(closeAiCardBtn).toBeVisible();
    await closeAiCardBtn.click();
    await expect(aiCard).not.toBeVisible();
  });

  test('2. Modo Cozinha: Executar comando de IA a partir do modal de comandos de voz', async ({ page }) => {
    await page.goto('/recipes/1/cook');

    // Abrir o guia de comandos de voz
    const helpBtn = page.getByTestId('voice-help-btn');
    await expect(helpBtn).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(300);
    await helpBtn.click({ force: true });

    const cheatSheet = page.getByTestId('voice-cheat-sheet-modal');
    await expect(cheatSheet).toBeVisible({ timeout: 7000 });

    // Clicar no botão de teste do comando ASK_AI dentro do modal
    const simulateAiInModal = cheatSheet.getByTestId('voice-simulate-ask-ai-btn');
    await expect(simulateAiInModal).toBeVisible();
    await simulateAiInModal.click({ force: true });

    // Modal fecha automaticamente e a resposta da IA é renderizada
    await expect(cheatSheet).not.toBeVisible({ timeout: 10000 });
    const aiCard = page.getByTestId('chef-nano-ai-card');
    await expect(aiCard).toBeVisible({ timeout: 10000 });
    await expect(aiCard).toContainText('Chef Nano');
  });

  test('3. Geladeira Inteligente: Busca receitas reais no catálogo por ingredientes e remove barra de teste de voz', async ({ page }) => {
    let capturedPayload: { ingredients?: string[]; limit?: number } | null = null;

    await page.route('**/api/recipes/match-ingredients', async (route) => {
      capturedPayload = route.request().postDataJSON() as { ingredients?: string[]; limit?: number };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          matchedFromDatabase: true,
          searchedIngredients: capturedPayload?.ingredients ?? ['Ovos', 'Tomate'],
          items: [
            {
              id: 'rec-db-omelete',
              title: 'Omelete Rústica de Tomate e Manjericão',
              description: 'Omelete macia preparada com tomates frescos e ervas aromáticas.',
              ingredients: [
                { name: 'Ovos', quantity: '3 unidades' },
                { name: 'Tomate', quantity: '1 unidade picada' },
                { name: 'Manjericão fresco', quantity: '1 punhado' },
              ],
              steps: [
                { order: 1, instruction: 'Bata os ovos levemente e misture o tomate picado.', estimatedTimeMinutes: 3 },
                { order: 2, instruction: 'Doure na frigideira em fogo baixo e finalize com manjericão.', estimatedTimeMinutes: 7 },
              ],
              tags: ['Sem Glúten', 'Rápida'],
              difficultyLevel: 'BEGINNER',
              estimatedTimeMinutes: 10,
              servings: 1,
              matchedIngredients: ['Ovos', 'Tomate'],
              missingIngredients: ['Manjericão fresco'],
              matchPercentage: 67,
              matchedCount: 2,
            },
          ],
        }),
      });
    });

    await page.goto('/ai-fridge');

    // 1. Verificar que a barra de teste de voz e o banner de cota/anúncio foram removidos
    await expect(page.getByTestId('fridge-voice-banner')).toHaveCount(0);
    await expect(page.getByTestId('fridge-voice-toggle')).toHaveCount(0);
    await expect(page.getByTestId('simulate-add-ingredient-btn')).toHaveCount(0);
    await expect(page.getByTestId('simulate-voice-generate-btn')).toHaveCount(0);

    // 2. Selecionar ingredientes na bancada
    await page.getByRole('button', { name: /\+ Ovos/i }).click();
    await page.getByRole('button', { name: /\+ Tomate/i }).click();

    // 3. Disparar a busca no catálogo real
    const searchBtn = page.getByTestId('fridge-search-btn');
    await expect(searchBtn).toBeVisible();
    await expect(searchBtn).toContainText('Buscar Receitas');
    await searchBtn.click();

    // 4. Verificar chamada à API e renderização do resultado do catálogo
    const resultsSection = page.getByTestId('matched-recipes-list');
    await expect(resultsSection).toBeVisible({ timeout: 10000 });
    await expect(resultsSection).toContainText('Receitas encontradas no catálogo');

    const recipeCard = page.getByTestId('matched-recipe-card').first();
    await expect(recipeCard).toBeVisible();
    await expect(recipeCard).toContainText('Omelete Rústica de Tomate e Manjericão');
    await expect(recipeCard).toContainText('67% compatível');
    await expect(recipeCard).toContainText('Manjericão fresco');
    await expect(recipeCard.locator('a[href="/recipes/rec-db-omelete"]')).toBeVisible();

    expect(capturedPayload).not.toBeNull();
    expect(capturedPayload!.ingredients).toEqual(expect.arrayContaining(['Ovos', 'Tomate']));
  });
});
