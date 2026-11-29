import { test, expect } from './helpers/patrol';

test.describe('02 - Modo Visitante e Onboarding Completo', () => {
  test('percorre onboarding de 4 etapas com retorno e bloqueios de visitante', async ({ $ }) => {
    await $.resetApp();
    await $.passSplashToAuthChoice();

    // Entra como visitante e confirma modal de aviso local
    await $('auth-choice-guest').tap();
    await $('guest-warning-modal').expectVisible();
    await $('guest-warning-confirm').tap();

    // Tela de oferta do questionário -> aceita personalizar
    await $('guest-offer-accept').waitUntilVisible(15000);
    await $('guest-offer-accept').tap();

    // Etapa 1.1: Doenças
    await $.text('Diabetes').tap();
    await $('onboarding-next-button').tap();

    // Etapa 1.2: Dietas
    await $.text('Vegano').tap();
    await $('onboarding-next-button').tap();

    // Etapa 1.3: Alergias
    await $.text('Amendoim e Nozes').tap();
    await $('onboarding-next-button').tap();

    // Etapa 1.4: Texturas -> avança para Habilidade
    await $.text('Sensibilidade a Texturas').expectVisible();
    await $('onboarding-next-button').tap();

    // Etapa 2: Habilidade -> volta uma etapa e avança novamente para validar preservação
    await $('onboarding-back-button').waitUntilVisible();
    await $('onboarding-back-button').tap();
    await $.text('Sensibilidade a Texturas').expectVisible();
    await $('onboarding-next-button').tap();

    // Etapa 2 -> Etapa 3 (Preferências) -> Etapa 4 (Acessibilidade)
    await $('onboarding-next-button').waitUntilVisible();
    await $('onboarding-next-button').tap();

    await $('onboarding-next-button').waitUntilVisible();
    await $('onboarding-next-button').tap();

    await $('onboarding-finish-button').waitUntilVisible();
    await $('onboarding-finish-button').tap();

    // Chega no Feed como visitante
    await $('feed-screen').waitUntilVisible(20000);

    // Survey persistido no AsyncStorage/localStorage sem sentinelas none_*
    const savedSurveyRaw = await $.page.evaluate(() =>
      window.localStorage.getItem('tempera_guest_survey_v1')
    );
    expect(savedSurveyRaw).toBeTruthy();
    const savedSurvey = JSON.parse(savedSurveyRaw || '{}');
    expect(JSON.stringify(savedSurvey)).not.toContain('none_disease');
    expect(JSON.stringify(savedSurvey)).not.toContain('none_diet');
    expect(JSON.stringify(savedSurvey)).not.toContain('none_allergy');

    // Criar receita como visitante abre modal explicativo (GuestCreateRecipeModal)
    await $('feed-create-button').tap();
    await $('guest-create-modal').expectVisible();
    await $('guest-create-close').tap();
    await $('guest-create-modal').waitUntilHidden();

    // Abas autenticadas (Cardápio e Compras) exibem GuestLockView em vez de quebrar ou vazar API
    await $('tab-MealPlannerTab').tap();
    await $('guest-lock-view').expectVisible();
    await $.text('Cardápio Semanal Sob Medida').expectVisible();

    await $('tab-ShoppingListTab').tap();
    await $('guest-lock-view').expectVisible();

    // Perfil visitante exibe tela dedicada + botão de saída do modo visitante
    await $('tab-ProfileTab').tap();
    await $('profile-screen').expectVisible();
    await $.text('Modo Visitante (Sem Conta)').expectVisible();
    await $.text('Recursos Bloqueados para Visitantes').expectVisible();
    await $('profile-logout-btn').expectVisible();
  });

  test('visitante pode pular questionário direto para o Feed', async ({ $ }) => {
    await $.resetApp();
    await $.passSplashToAuthChoice();

    await $('auth-choice-guest').tap();
    await $('guest-warning-modal').expectVisible();
    await $('guest-warning-confirm').tap();

    await $('guest-offer-skip').waitUntilVisible(15000);
    await $('guest-offer-skip').tap();

    await $('feed-screen').waitUntilVisible(20000);
  });
});
