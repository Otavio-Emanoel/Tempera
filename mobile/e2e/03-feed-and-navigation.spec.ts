import { test, expect } from './helpers/patrol';

test.describe('03 - Feed, Busca, Filtros e Navegação entre Abas', () => {
  test('carrega receitas reais da API, busca, filtra e navega pelas 5 abas sem erros', async ({
    $,
  }) => {
    const user = await $.createUserViaApi();

    await $.resetApp();
    await $.passSplashToAuthChoice();
    await $.loginViaUi(user.email, user.password);

    // Feed carregado com receitas reais da API
    await $('feed-screen').expectVisible();
    await $('feed-recipe-card').waitUntilVisible(20000);
    const totalCards = await $('feed-recipe-card').count();
    expect(totalCards).toBeGreaterThan(0);

    // Seção "Para você agora" (recomendações) se houver recomendações retornadas
    const forYouCount = await $('feed-for-you-card').count();
    if (forYouCount > 0) {
      await $('feed-for-you-card').expectVisible();
    }

    // Busca sem resultados exibe estado vazio e permite limpar filtros
    await $('feed-search-input').enterText('zzzxxyyReceitaInexistente999');
    await $.text('Limpar Filtros').waitUntilVisible(10000);
    await $.text('Limpar Filtros').tap();
    await $('feed-recipe-card').waitUntilVisible(10000);

    // Busca positiva por termo comum das receitas reais semeadas
    await $('feed-search-input').enterText('frango');
    await expect(async () => {
      const count = await $('feed-recipe-card').count();
      expect(count).toBeGreaterThan(0);
    }).toPass({ timeout: 10000 });
    await $('feed-search-input').clearText();

    // Painel expansível de filtros avançados
    await $('feed-filter-toggle').tap();
    await $.text('Refinar Receitas').expectVisible();
    await $.text('Iniciante').tap();
    await $.text('Limpar tudo').expectVisible();
    await $.text('Limpar tudo').tap();
    await $('feed-filter-toggle').tap();
    await $.text('Refinar Receitas').expectHidden();

    // Navegação completa entre as 5 abas da TabBar inferior
    await $('tab-MealPlannerTab').tap();
    await $('meal-planner-screen').expectVisible();

    await $('tab-AiFridgeTab').tap();
    await $('ai-fridge-screen').expectVisible();

    await $('tab-ShoppingListTab').tap();
    await $('shopping-list-screen').expectVisible();

    await $('tab-ProfileTab').tap();
    await $('profile-screen').expectVisible();

    await $('tab-FeedTab').tap();
    await $('feed-screen').expectVisible();
  });
});
