import { test, expect } from './helpers/patrol';

test.describe('01 - Autenticação, Termos LGPD e Sessão', () => {
  test('exibe Splash, abre AuthChoice e valida erros e olhinho no Login', async ({ $ }) => {
    await $.resetApp();
    await $.passSplashToAuthChoice();

    await $('auth-choice-login').expectVisible();
    await $('auth-choice-register').expectVisible();
    await $('auth-choice-guest').expectVisible();

    await $('auth-choice-login').tap();
    await $('login-email-input').expectVisible();
    await $('login-password-input').expectVisible();

    // Tenta submeter vazio -> AlertModal deve abrir
    await $('login-submit-button').tap();
    await $('alert-modal').expectVisible();
    await $('alert-modal-primary').tap();
    await $('alert-modal').waitUntilHidden();

    // Olhinho de senha alterna tipo do input entre password e text
    await $('login-password-input').enterText('MinhaSenha123');
    await expect($('login-password-input').locator).toHaveJSProperty('type', 'password');
    await $('login-toggle-password').tap();
    await expect($('login-password-input').locator).toHaveJSProperty('type', 'text');
    await $('login-toggle-password').tap();
    await expect($('login-password-input').locator).toHaveJSProperty('type', 'password');

    // Credenciais inválidas retornam erro sem HTTP 5xx (401 esperado)
    $.allowConsoleError(/status of 401/i);
    await $('login-email-input').enterText('naoexiste@tempera.test');
    await $('login-password-input').enterText('SenhaErrada99');
    await $('login-submit-button').tap();
    await $('alert-modal').expectVisible();
    await $('alert-modal-primary').tap();
    await $('alert-modal').waitUntilHidden();
  });

  test('cadastro real valida campos, abre TermsModal LGPD e autentica no Feed', async ({ $ }) => {
    await $.resetApp();
    await $.passSplashToAuthChoice();
    await $('auth-choice-register').tap();

    await $('register-name-input').expectVisible();

    // Nome curto bloqueado pela validação M8
    await $('register-name-input').enterText('A');
    await $('register-email-input').enterText(`e2e.${Date.now()}@tempera.test`);
    await $('register-password-input').enterText('Tempera@123');
    await $('register-confirm-password-input').enterText('Tempera@123');
    await $('register-submit-button').tap();
    await $('alert-modal').expectVisible();
    await $('alert-modal-primary').tap();
    await $('alert-modal').waitUntilHidden();

    // Senhas divergentes
    const email = `e2e.reg.${Date.now()}@tempera.test`;
    await $('register-name-input').enterText('Chef E2E Auth');
    await $('register-email-input').enterText(email);
    await $('register-confirm-password-input').enterText('Diferente123');
    await $('register-submit-button').tap();
    await $('alert-modal').expectVisible();
    await $('alert-modal-primary').tap();
    await $('alert-modal').waitUntilHidden();

    // Alinha senhas e testa olhinho no Cadastro
    await $('register-confirm-password-input').enterText('Tempera@123');
    await expect($('register-password-input').locator).toHaveJSProperty('type', 'password');
    await $('register-toggle-password').tap();
    await expect($('register-password-input').locator).toHaveJSProperty('type', 'text');

    // Termos ainda não aceitos -> AlertModal -> botão "Ler Termos" já abre o TermsModal
    await $('register-submit-button').tap();
    await $('alert-modal').expectVisible();
    await $('alert-modal-primary').tap();
    await $('alert-modal').waitUntilHidden();

    // Fecha o modal uma vez e reabre diretamente pela checkbox dos termos
    await $('terms-modal').expectVisible();
    await $('terms-close-button').tap();
    await $('terms-modal').waitUntilHidden();

    await $('register-terms-checkbox').tap();
    await $('terms-modal').expectVisible();
    await $('terms-health-checkbox').tap();
    await $('terms-accept-button').tap();
    await $('terms-modal').waitUntilHidden();

    // Submete cadastro real
    await $('register-submit-button').tap();

    // Confirma o modal "Conta Criada!" -> "Bora Cozinhar!"
    await $('alert-modal-primary').waitUntilVisible(15000);
    await $('alert-modal-primary').tap();
    await $('feed-screen').waitUntilVisible(20000);

    // Recarrega para validar persistência da sessão via storage
    await $.page.reload({ waitUntil: 'domcontentloaded' });
    await $('feed-screen').waitUntilVisible(20000);

    // Faz logout pelo Perfil (actions[0] = "Sair") e realiza login novamente com a conta criada
    await $('tab-ProfileTab').tap();
    await $('profile-screen').waitUntilVisible();
    await $('profile-logout-btn').tap();

    await $('alert-modal-action-0').waitUntilVisible(10000);
    await $('alert-modal-action-0').tap();

    await $('auth-choice-screen').waitUntilVisible(20000);
    await $.loginViaUi(email, 'Tempera@123');
    await $('feed-screen').expectVisible();
  });
});
