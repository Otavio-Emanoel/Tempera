import { test, expect } from './helpers/patrol';

test.describe('05 - CRUD Completo de Receitas e Avaliações', () => {
  test('cria, edita, avalia, edita avaliação, apaga avaliação e apaga receita', async ({ $ }) => {
    const user = await $.createUserViaApi();

    await $.resetApp();
    await $.passSplashToAuthChoice();
    await $.loginViaUi(user.email, user.password);

    const uniqueSuffix = Date.now();
    const initialTitle = `Risoto E2E ${uniqueSuffix}`;
    const updatedTitle = `Risoto Editado E2E ${uniqueSuffix}`;

    // 1. Criar nova receita pela UI
    await $('feed-create-button').tap();
    await $('create-recipe-title').enterText(initialTitle);
    await $('create-recipe-description').enterText(
      'Receita autoral criada pelo teste automatizado Patrol E2E.'
    );
    await $('create-recipe-time').enterText('25');
    await $('create-recipe-servings').enterText('2');
    await $('create-recipe-ing-name-0').enterText('Arroz arbóreo');
    await $('create-recipe-ing-qty-0').enterText('200 g');
    await $('create-recipe-cover-template-0').tap();
    await $('create-recipe-step-0').enterText('Refogue em fogo médio com caldo quente.');
    await $('create-recipe-submit').tap();

    await $('alert-modal-primary').waitUntilVisible(15000);
    await $('alert-modal-primary').tap();

    // Deve abrir automaticamente nos detalhes da receita recém-criada
    await $('recipe-detail-screen').waitUntilVisible(15000);
    await $.text(initialTitle).expectVisible();

    // 2. Editar receita e verificar atualização automática ao voltar (useFocusEffect M2)
    await $('recipe-detail-edit-button').tap();
    await $('create-recipe-title').waitUntilVisible(10000);
    await $('create-recipe-title').enterText(updatedTitle);
    await $('create-recipe-submit').tap();

    await $('alert-modal-primary').waitUntilVisible(15000);
    await $('alert-modal-primary').tap();

    await $('recipe-detail-screen').waitUntilVisible(15000);
    await expect($.text(updatedTitle).locator).toBeVisible({ timeout: 15000 });

    // 3. Criar avaliação
    await $('recipe-detail-review-button').tap();
    await $('review-modal').expectVisible();
    await $('review-star-5').tap();
    await $('review-comment-input').enterText('Ficou cremoso e muito bem explicado!');
    await $('review-submit-button').tap();

    await $('alert-modal-primary').waitUntilVisible(15000);
    await $('alert-modal-primary').tap();
    await $('review-modal').waitUntilHidden();
    await expect($.text('Ficou cremoso e muito bem explicado!').locator).toBeVisible({
      timeout: 15000,
    });

    // 4. Editar avaliação existente
    await $('review-edit-my-btn').tap();
    await $('review-modal').expectVisible();
    await $('review-star-4').tap();
    await $('review-comment-input').enterText('Avaliação atualizada com sucesso E2E!');
    await $('review-submit-button').tap();

    await $('alert-modal-primary').waitUntilVisible(15000);
    await $('alert-modal-primary').tap();
    await $('review-modal').waitUntilHidden();
    await expect($.text('Avaliação atualizada com sucesso E2E!').locator).toBeVisible({
      timeout: 15000,
    });

    // 5. Apagar avaliação
    await $('review-delete-my-btn').tap();
    await $('alert-modal-primary').waitUntilVisible(10000);
    await $('alert-modal-primary').tap();
    await expect($.text('Avaliação atualizada com sucesso E2E!').locator).toBeHidden({
      timeout: 15000,
    });

    // 6. Apagar receita criada e validar retorno ao Feed
    await $('recipe-detail-delete-button').tap();
    await $('alert-modal-primary').waitUntilVisible(10000);
    await $('alert-modal-primary').tap();

    await $('feed-screen').waitUntilVisible(20000);
    await $('feed-search-input').enterText(updatedTitle);
    await $.text('Limpar Filtros').waitUntilVisible(10000);
  });
});
