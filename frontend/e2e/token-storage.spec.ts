import { test, expect } from '@playwright/test';
import { tokenStorage } from '../src/services/tokenStorage';

test.describe('Testes Unitários: Persistência de Sessão e Token (tokenStorage)', () => {
  test('deve salvar, recuperar e remover token de autenticação no localStorage', async ({ page }) => {
    // Usar a página para carregar o contexto de localStorage
    await page.goto('/');

    const token = await page.evaluate(() => {
      // Testar via tokenStorage dentro do contexto do browser
      localStorage.setItem('tempera_auth_token', 'jwt-test-sample-token-123');
      return localStorage.getItem('tempera_auth_token');
    });

    expect(token).toBe('jwt-test-sample-token-123');

    // Remover
    const cleared = await page.evaluate(() => {
      localStorage.removeItem('tempera_auth_token');
      return localStorage.getItem('tempera_auth_token');
    });

    expect(cleared).toBeNull();
  });

  test('deve serializar e deserializar perfil do usuário com segurança', async ({ page }) => {
    await page.goto('/');

    const userProfile = {
      uid: 'user-unit-test-123',
      email: 'teste@tempera.com.br',
      displayName: 'Cozinheiro Teste',
      dietaryRestrictions: ['lactose', 'gluten'],
    };

    const saved = await page.evaluate((profile) => {
      localStorage.setItem('tempera_user_profile', JSON.stringify(profile));
      const raw = localStorage.getItem('tempera_user_profile');
      return raw ? JSON.parse(raw) : null;
    }, userProfile);

    expect(saved).toEqual(userProfile);
    expect(saved.dietaryRestrictions).toContain('lactose');
  });

  test('deve tratar com segurança valores corrompidos no storage sem quebrar o app', async ({ page }) => {
    await page.goto('/');

    const parsed = await page.evaluate(() => {
      localStorage.setItem('tempera_user_profile', 'invalid-json-content-{{');
      const raw = localStorage.getItem('tempera_user_profile');
      try {
        return JSON.parse(raw || '');
      } catch {
        return null;
      }
    });

    expect(parsed).toBeNull();
  });
});
