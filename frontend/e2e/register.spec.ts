import { test, expect } from '@playwright/test';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333/api';

test.describe('Cadastro e Modal de Termos com Nano Advogado', () => {
  test('CT-REG-01: Deve abrir modal com Nano Advogado ao tentar marcar termos e aprovar a checkbox', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.clear();
      sessionStorage.clear();
    });

    await page.goto('/register');

    const checkbox = page.getByRole('checkbox', {
      name: /Li e concordo com os Termos de Uso e Privacidade/i,
    });
    await expect(checkbox).toBeVisible();
    await expect(checkbox).not.toBeChecked();

    // Tentar marcar a checkbox deve abrir o modal sem marcar imediatamente
    await checkbox.click();
    await expect(page.getByText('Termos de Uso e Privacidade').first()).toBeVisible();
    await expect(page.getByText(/Nano Advogado diz:/i)).toBeVisible();
    await expect(checkbox).not.toBeChecked();

    // Fechar sem concordar mantém desmarcada
    await page.getByRole('button', { name: 'Fechar' }).first().click();
    await expect(page.getByText(/Nano Advogado diz:/i)).toBeHidden();
    await expect(checkbox).not.toBeChecked();

    // Abrir novamente e verificar checkbox opcional de restrições dentro dos Termos (desmarcada por padrão)
    await checkbox.click();
    const sensitiveCheckbox = page.locator('#termsSensitiveHealthConsent');
    await expect(sensitiveCheckbox).toBeVisible();
    await expect(sensitiveCheckbox).not.toBeChecked();

    // Deve permitir avançar nos termos mantendo a checkbox opcional desmarcada
    const approveBtn = page.getByRole('button', { name: /Li e Concordo com os Termos/i });
    await expect(approveBtn).toBeVisible();
    await approveBtn.click();

    await expect(page.getByText(/Nano Advogado diz:/i)).toBeHidden();
    await expect(checkbox).toBeChecked();
  });

  test('CT-REG-02: Deve cadastrar nova conta real na API após aceitar os Termos', async ({
    page,
    request,
  }) => {
    const healthCheck = await request.get(`${API_URL}/health`).catch(() => null);
    test.skip(!healthCheck || !healthCheck.ok(), 'Backend API offline para cadastro real.');

    const uniqueSuffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const email = `e2e.chef.${uniqueSuffix}@tempera.app`;

    await page.addInitScript(() => {
      localStorage.clear();
      sessionStorage.clear();
    });

    await page.goto('/register');

    await page.locator('#register-name').fill('Chef Playwright');
    await page.locator('#register-email').fill(email);
    await page.locator('#new-password').fill('SenhaForte123!');
    await page.locator('#confirm-password').fill('SenhaForte123!');

    await page.locator('#acceptTerms').click();
    await page.getByRole('button', { name: /Li e Concordo com os Termos/i }).click();
    await expect(page.locator('#acceptTerms')).toBeChecked();

    const registerResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/auth/register') && res.request().method() === 'POST'
    );

    await page.getByRole('button', { name: /Criar Minha Conta Grátis/i }).click();

    const registerResponse = await registerResponsePromise;
    expect(registerResponse.status()).toBe(201);

    await expect(page).toHaveURL(/\/feed/, { timeout: 15000 });
  });

  test('CT-REG-03: Deve alternar visibilidade de senha e confirmação de senha sem perder foco', async ({
    page,
  }) => {
    await page.goto('/register');

    const newPassword = page.locator('#new-password');
    const confirmPassword = page.locator('#confirm-password');

    await newPassword.fill('SenhaSegura123!');
    await confirmPassword.fill('SenhaSegura123!');

    const togglePassword = page.getByRole('button', { name: 'Exibir senha' });
    const toggleConfirm = page.getByRole('button', { name: 'Exibir confirmação de senha' });

    await expect(newPassword).toHaveAttribute('type', 'password');
    await expect(confirmPassword).toHaveAttribute('type', 'password');

    await newPassword.focus();
    await togglePassword.click();
    await expect(newPassword).toHaveAttribute('type', 'text');
    await expect(newPassword).toBeFocused();
    await expect(confirmPassword).toHaveAttribute('type', 'password');

    await page.getByRole('button', { name: 'Ocultar senha' }).click();
    await expect(newPassword).toHaveAttribute('type', 'password');

    await confirmPassword.focus();
    await toggleConfirm.click();
    await expect(confirmPassword).toHaveAttribute('type', 'text');
    await expect(confirmPassword).toBeFocused();

    await page.getByRole('button', { name: 'Ocultar confirmação de senha' }).click();
    await expect(confirmPassword).toHaveAttribute('type', 'password');
  });
});

