import { test, expect } from './helpers/patrol';

test.describe('07 - Perfil, Preferências, LGPD, Histórico, Conquistas e Assinatura', () => {
  test('gerencia avatar, preferências, LGPD e navega pelas telas secundárias', async ({ $ }) => {
    const user = await $.createUserViaApi();

    await $.resetApp();
    await $.passSplashToAuthChoice();
    await $.loginViaUi(user.email, user.password);

    await $('tab-ProfileTab').tap();
    await $('profile-screen').expectVisible();

    // 1. AvatarActionModal: seleciona preset oficial do Nano
    await $('profile-avatar-btn').tap();
    await $('avatar-action-modal').waitUntilVisible(10000);
    await $('avatar-preset-0').tap();

    await $('alert-modal-primary').waitUntilVisible(15000);
    await $('alert-modal-primary').tap();
    await $('alert-modal').waitUntilHidden();

    // 2. EditPreferencesModal: valida tamanho mínimo (M10) e atualiza nome na API
    const updatedName = `Chef Perfil ${Date.now()}`;
    await $('profile-edit-prefs-btn').tap();
    await $('edit-prefs-modal').waitUntilVisible(10000);

    await $('edit-prefs-name-input').enterText('A');
    await $('edit-prefs-save-btn').tap();
    await $.text('O nome de exibição deve ter entre 2 e 60 caracteres.').expectVisible();

    await $('edit-prefs-name-input').enterText(updatedName);
    await $('edit-prefs-save-btn').tap();
    await $('edit-prefs-modal').waitUntilHidden();
    await expect($.text(updatedName).locator).toBeVisible({ timeout: 15000 });

    // 3. LgpdPrivacyModal: alterna consentimento (confirmando revogação se exibida), exporta JSON e cancela exclusão
    await $('profile-lgpd-btn').tap();
    await $('lgpd-modal').waitUntilVisible(10000);

    await $('lgpd-health-switch').tap();
    await $('alert-modal-primary').waitUntilVisible(3000).catch(() => {});
    if (await $('alert-modal-primary').isVisible()) {
      await $('alert-modal-primary').tap();
      await $('alert-modal').waitUntilHidden();
    }

    await $('lgpd-export-btn').tap();
    await $('alert-modal-primary').waitUntilVisible(15000);
    await $('alert-modal-primary').tap();
    await $('alert-modal').waitUntilHidden();

    await $('lgpd-delete-btn').tap();
    await $('alert-modal-secondary').waitUntilVisible(10000);
    await $('alert-modal-secondary').tap();
    await $('alert-modal').waitUntilHidden();

    await $('lgpd-close-btn').tap();
    await $('lgpd-modal').waitUntilHidden();

    // 4. Telas secundárias autenticadas: Histórico, Conquistas e Assinatura
    await $('profile-history-btn').tap();
    await $('cooking-history-screen').waitUntilVisible(15000);
    await $('history-back-btn').tap();
    await $('profile-screen').waitUntilVisible(15000);

    await $('profile-achievements-btn').tap();
    await $('achievements-screen').waitUntilVisible(15000);
    await $('achievements-back-btn').tap();
    await $('profile-screen').waitUntilVisible(15000);

    await $('profile-subscription-btn').tap();
    await $('subscription-screen').waitUntilVisible(15000);
    await $('subscription-back-btn').tap();
    await $('profile-screen').waitUntilVisible(15000);
  });
});
