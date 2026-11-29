import { test, expect } from './helpers/patrol';

test.describe('04 - Detalhes da Receita, Player de Vídeo Web e Modo Preparo', () => {
  test('abre receita com vídeo, envia ingredientes às compras e conclui modo preparo', async ({
    $,
  }) => {
    const user = await $.createUserViaApi();

    await $.resetApp();
    await $.passSplashToAuthChoice();
    await $.loginViaUi(user.email, user.password);

    // Filtra receitas com vídeo para validar player Web (C1) e detalhes completos
    await $('feed-recipe-card').waitUntilVisible(20000);
    await $('feed-filter-toggle').tap();
    await $.text('Com Vídeo').tap();
    await $('feed-filter-toggle').tap();

    await $('feed-recipe-card').waitUntilVisible(15000);
    await $('feed-recipe-card').tap();

    await $('recipe-detail-screen').waitUntilVisible(15000);

    // Favoritar / desfavoritar
    await $('recipe-detail-favorite').tap();

    // Alternar abas Nutrição e Ingredientes
    await $('recipe-detail-tab-nutrition').tap();
    await $('recipe-detail-tab-ingredients').tap();

    // Marcar primeiro ingrediente como disponível e enviar os faltantes para Lista de Compras
    if (await $('recipe-ingredient-check-0').isVisible()) {
      await $('recipe-ingredient-check-0').tap();
    }
    await $('recipe-detail-send-shopping').tap();
    await $('alert-modal-primary').waitUntilVisible(15000);
    await $('alert-modal-primary').tap();
    await $('alert-modal').waitUntilHidden();

    // Abre vídeo da receita (valida fallback Web sem crash de react-native-webview)
    if (await $('recipe-detail-video-button').isVisible()) {
      await $('recipe-detail-video-button').tap();
      await $('recipe-video-modal').expectVisible();
      await $('recipe-video-close').tap();
      await $('recipe-video-modal').waitUntilHidden();
    } else if (await $('recipe-detail-video-thumb').isVisible()) {
      await $('recipe-detail-video-thumb').tap();
      await $('recipe-video-modal').expectVisible();
      await $('recipe-video-close').tap();
      await $('recipe-video-modal').waitUntilHidden();
    }

    // Inicia Modo Preparo
    await $('recipe-detail-cook-button').tap();
    await $('cooking-mode-screen').waitUntilVisible(15000);

    // Alterna Timer
    await $('cooking-mode-timer-toggle').tap();
    await $('cooking-mode-timer-toggle').tap();

    // Avança passos até concluir o prato (máx 15 passos)
    for (let i = 0; i < 15; i += 1) {
      if (await $('cooking-mode-finish').isVisible()) {
        await $('cooking-mode-finish').tap();
        break;
      }
      await $('cooking-mode-next').tap();
      if (i === 0 && (await $('cooking-mode-prev').isVisible())) {
        await $('cooking-mode-prev').tap();
        await $('cooking-mode-next').tap();
      }
    }

    // Confirma conclusão no AlertModal e retorna ao Feed
    await $('alert-modal-primary').waitUntilVisible(15000);
    await $('alert-modal-primary').tap();
    await $('feed-screen').waitUntilVisible(20000);

    // Confere na aba Compras que os ingredientes exportados foram persistidos na API
    await $('tab-ShoppingListTab').tap();
    await $('shopping-list-screen').expectVisible();
    await expect(async () => {
      const checkCount = await $.page.locator('[data-testid^="shopping-item-check-"]:visible').count();
      expect(checkCount).toBeGreaterThan(0);
    }).toPass({ timeout: 15000 });
  });
});
