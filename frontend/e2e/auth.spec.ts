import { test, expect } from '@playwright/test';

/**
 * Casos de Teste E2E de Autenticação - Projeto Tempera
 * Cobertura de Login, Validação de Formulários e Interações de Segurança
 */
test.describe('Módulo de Autenticação (Login e Validações)', () => {
  test.beforeEach(async ({ page }) => {
    // Acessa a raiz da aplicação
    await page.goto('/');

    // Se estiver na tela de Splash, aguarda brevemente e clica para avançar para a AuthChoiceScreen
    const splash = page.locator('div[aria-label*="Tela de Splash"]');
    try {
      await splash.waitFor({ state: 'visible', timeout: 4000 });
      await splash.click({ force: true });
    } catch {
      // Splash já avançou
    }

    // Na tela de escolha, clica em "Já tenho uma conta (Login)"
    const loginButton = page.getByRole('button', { name: /Já tenho uma conta/i });
    await expect(loginButton).toBeVisible({ timeout: 10000 });
    await loginButton.click();

    // Aguarda o formulário de login carregar
    await expect(page.getByRole('heading', { name: /Acesse sua conta/i })).toBeVisible({ timeout: 10000 });
  });

  test('CT-01: Deve realizar login com sucesso e redirecionar para o Feed', async ({ page }) => {
    // Mock da rota da API Fastify /api/auth/login para garantir ambiente determinístico
    await page.route('**/api/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          token: 'mock-jwt-test-token-tempera-123456',
          idToken: 'mock-jwt-test-token-tempera-123456',
          user: {
            id: 'user-test-1',
            email: 'chef.teste@tempera.com.br',
            name: 'Chef Testador',
            role: 'user',
          },
        }),
      });
    });

    // Mock da rota do perfil para quando redirecionar
    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: {
            id: 'user-test-1',
            email: 'chef.teste@tempera.com.br',
            name: 'Chef Testador',
          },
        }),
      });
    });

    // Preenche credenciais
    await page.fill('#email', 'chef.teste@tempera.com.br');
    await page.fill('#password', 'SenhaForte@123');

    // Submete o formulário
    await page.click('button[type="submit"]');

    // Valida o redirecionamento com sucesso para a URL /feed
    await expect(page).toHaveURL(/.*feed/, { timeout: 10000 });
  });

  test('CT-02: Deve exibir modal de alerta ao submeter formulário com campos vazios', async ({ page }) => {
    // Garante que os campos estão limpos
    await page.fill('#email', '');
    await page.fill('#password', '');

    // Clica no botão de login
    await page.click('button[type="submit"]');

    // Verifica se o modal com título "Campos Incompletos!" aparece
    const alertTitle = page.locator('text=Campos Incompletos!');
    await expect(alertTitle).toBeVisible();

    // Fecha o modal clicando no botão "Corrigir Dados"
    const closeBtn = page.getByRole('button', { name: /Corrigir Dados/i });
    await expect(closeBtn).toBeVisible();
    await closeBtn.click();
    await expect(alertTitle).toBeHidden();
  });

  test('CT-02B: Deve exibir modal de alerta ao informar e-mail com formato inválido', async ({ page }) => {
    // Preenche e-mail em formato inválido
    await page.fill('#email', 'email_sem_arroba_ponto_com');
    await page.fill('#password', '123456');

    // Clica no botão de login
    await page.click('button[type="submit"]');

    // Verifica se o modal com título "E-mail Inválido!" aparece
    const alertTitle = page.locator('text=E-mail Inválido!');
    await expect(alertTitle).toBeVisible();
  });

  test('CT-07: Deve alternar a visibilidade da senha ao clicar no ícone do olho', async ({ page }) => {
    const passwordInput = page.locator('#password');
    await passwordInput.fill('SegredoCulinario99');

    // Tipo inicial deve ser password
    await expect(passwordInput).toHaveAttribute('type', 'password');

    // Clica no botão de exibir/ocultar senha
    const toggleButton = page.locator('button[title*="Exibir senha"], button[title*="senha"]');
    await toggleButton.click();

    // Tipo deve alternar para text
    await expect(passwordInput).toHaveAttribute('type', 'text');

    // Clica novamente para ocultar
    await toggleButton.click();
    await expect(passwordInput).toHaveAttribute('type', 'password');
  });
});
