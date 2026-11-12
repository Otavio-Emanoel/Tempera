import { test, expect } from '@playwright/test';

test.describe('Controle de Voz Integrado com Inteligência Artificial (Playwright)', () => {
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

  test('3. Geladeira Inteligente: Adição de ingredientes e geração de receitas por comandos de voz', async ({ page }) => {
    await page.goto('/ai-fridge');

    // 1. Verificar a barra de controle por voz da Geladeira Inteligente
    const voiceBanner = page.getByTestId('fridge-voice-banner');
    await expect(voiceBanner).toBeVisible({ timeout: 10000 });

    // 2. Testar ativação do microfone na Geladeira
    const voiceToggle = page.getByTestId('fridge-voice-toggle');
    await expect(voiceToggle).toBeVisible();
    await voiceToggle.click({ force: true });
    await expect(voiceToggle).toContainText('Voz');

    // 3. Simular adição de ingrediente por comando de voz: "Adicionar Manjericão"
    const addIngBtn = page.getByTestId('simulate-add-ingredient-btn');
    await expect(addIngBtn).toBeVisible();
    await addIngBtn.click({ force: true });

    // Verificar que o Toast confirma a adição do ingrediente
    const toast = page.getByTestId('voice-feedback-toast');
    await expect(toast).toBeVisible({ timeout: 5000 });
    await expect(toast).toContainText('Adicionar Ingrediente');

    // 4. Simular comando de voz para gerar receita com IA: "Gerar receita com IA"
    const generateVoiceBtn = page.getByTestId('simulate-voice-generate-btn');
    await expect(generateVoiceBtn).toBeVisible();
    await generateVoiceBtn.click({ force: true });

    // Verificar toast de geração com IA
    await expect(toast).toContainText('Gerando com IA');

    // 5. Verificar que a receita gerada pela IA é exibida na tela
    const recipeCard = page.getByTestId('generated-recipe-card');
    await expect(recipeCard).toBeVisible({ timeout: 10000 });
  });
});
