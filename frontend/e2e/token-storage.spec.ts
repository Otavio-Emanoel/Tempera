import { test, expect, type Page } from '@playwright/test';

const TEST_USER = {
  uid: 'user-e2e-security-1',
  email: 'chef.seguro@tempera.com.br',
  displayName: 'Chef Seguro',
  culinaryLiteracyLevel: 'BEGINNER',
  diseases: [],
  diets: [],
  dietaryRestrictions: ['lactose'],
  textureAversions: [],
  preferredCookingTime: '30min',
  defaultPortions: 2,
  favoriteIngredients: ['Tomate'],
};

async function mockBaseFeedApis(page: Page) {
  await page.route('**/api/health', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ status: 'ok' }),
    });
  });

  await page.route('**/api/recipes/for-you**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        timePeriod: 'lunch',
        timeLabel: 'Almoço',
        items: [],
      }),
    });
  });

  await page.route('**/api/recipes?*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ items: [], nextCursor: null }),
    });
  });

  await page.route('**/api/recipes/favorites', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ total: 0, items: [] }),
    });
  });
}

test.describe('Segurança de Sessão, Token Storage, Logout e Modo Visitante', () => {
  test('não deve armazenar JWTs em localStorage/sessionStorage e deve purgar chaves legadas', async ({ page }) => {
    await mockBaseFeedApis(page);

    let isLoggedIn = false;
    await page.route('**/api/auth/me', async (route) => {
      if (!isLoggedIn) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Unauthorized' }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(TEST_USER),
      });
    });

    await page.route('**/api/auth/login', async (route) => {
      isLoggedIn = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          idToken: 'jwt-memory-only-access-token',
          refreshToken: 'jwt-memory-only-refresh-token',
          user: TEST_USER,
        }),
      });
    });

    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /Acesse sua conta/i })).toBeVisible();

    // Injeta chaves legadas em localStorage e recarrega para validar purga automática na inicialização
    await page.evaluate(() => {
      localStorage.setItem('tempera_auth_token', 'legacy-jwt');
      localStorage.setItem('tempera_refresh_token', 'legacy-refresh');
      localStorage.setItem('tempera_user_data', '{"legacy":true}');
      localStorage.setItem('tempera_guest_mode', 'true');
    });

    await page.reload();
    await expect(page.getByRole('heading', { name: /Acesse sua conta/i })).toBeVisible();

    const purgedState = await page.evaluate(() => ({
      auth: localStorage.getItem('tempera_auth_token'),
      refresh: localStorage.getItem('tempera_refresh_token'),
      user: localStorage.getItem('tempera_user_data'),
      guest: localStorage.getItem('tempera_guest_mode'),
    }));
    expect(purgedState).toEqual({
      auth: null,
      refresh: null,
      user: null,
      guest: null,
    });

    // Realiza login real
    await page.fill('#email', TEST_USER.email);
    await page.fill('#password', 'SenhaSegura@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/feed/, { timeout: 10000 });

    const storageSnapshot = await page.evaluate(() => ({
      localAuth: localStorage.getItem('tempera_auth_token'),
      localRefresh: localStorage.getItem('tempera_refresh_token'),
      localUser: localStorage.getItem('tempera_user_data'),
      localGuest: localStorage.getItem('tempera_guest_mode'),
      sessionAuth: sessionStorage.getItem('tempera_auth_token'),
      sessionRefresh: sessionStorage.getItem('tempera_refresh_token'),
      sessionUser: sessionStorage.getItem('tempera_user_data'),
      sessionGuest: sessionStorage.getItem('tempera_guest_mode'),
    }));

    expect(storageSnapshot.localAuth).toBeNull();
    expect(storageSnapshot.localRefresh).toBeNull();
    expect(storageSnapshot.localUser).toBeNull();
    expect(storageSnapshot.localGuest).toBeNull();
    expect(storageSnapshot.sessionAuth).toBeNull();
    expect(storageSnapshot.sessionRefresh).toBeNull();
    expect(storageSnapshot.sessionGuest).toBeNull();
    expect(JSON.parse(storageSnapshot.sessionUser || 'null')?.email).toBe(TEST_USER.email);
  });

  test('deve redirecionar /login para /feed quando sessão HttpOnly já estiver ativa', async ({ page }) => {
    await mockBaseFeedApis(page);

    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(TEST_USER),
      });
    });

    await page.goto('/login');
    await expect(page).toHaveURL(/.*\/feed/, { timeout: 10000 });
  });

  test('deve chamar POST /api/auth/logout e limpar a sessão ao sair', async ({ page }) => {
    await mockBaseFeedApis(page);

    let isLoggedIn = true;
    let logoutCallCount = 0;

    await page.route('**/api/auth/me', async (route) => {
      if (!isLoggedIn) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Unauthorized' }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(TEST_USER),
      });
    });

    await page.route('**/api/auth/logout', async (route) => {
      logoutCallCount += 1;
      isLoggedIn = false;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto('/profile');
    const logoutBtn = page.getByRole('button', { name: /Sair da Conta/i });
    await expect(logoutBtn).toBeVisible({ timeout: 10000 });

    await logoutBtn.click();
    await expect(page).toHaveURL(/.*\/login/, { timeout: 10000 });
    expect(logoutCallCount).toBeGreaterThanOrEqual(1);

    await expect(page.getByRole('heading', { name: /Acesse sua conta/i })).toBeVisible({ timeout: 10000 });

    const afterLogout = await page.evaluate(() => ({
      sessionAuth: sessionStorage.getItem('tempera_auth_token'),
      sessionRefresh: sessionStorage.getItem('tempera_refresh_token'),
      sessionUser: sessionStorage.getItem('tempera_user_data'),
      sessionGuest: sessionStorage.getItem('tempera_guest_mode'),
      localAuth: localStorage.getItem('tempera_auth_token'),
    }));

    expect(afterLogout).toEqual({
      sessionAuth: null,
      sessionRefresh: null,
      sessionUser: null,
      sessionGuest: null,
      localAuth: null,
    });
  });

  test('modo visitante deve chamar POST /api/auth/logout antes de entrar isolado no /feed', async ({ page }) => {
    await mockBaseFeedApis(page);

    let logoutCallCount = 0;

    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Unauthorized' }),
      });
    });

    await page.route('**/api/auth/logout', async (route) => {
      logoutCallCount += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.goto('/login');
    const guestBtn = page.getByRole('button', { name: /Continuar sem conta \(Modo Visitante\)/i });
    await expect(guestBtn).toBeVisible({ timeout: 10000 });

    await guestBtn.click();
    await expect(page).toHaveURL(/.*\/feed/, { timeout: 10000 });
    expect(logoutCallCount).toBe(1);

    const guestStorage = await page.evaluate(() => ({
      localAuth: localStorage.getItem('tempera_auth_token'),
      localRefresh: localStorage.getItem('tempera_refresh_token'),
      sessionAuth: sessionStorage.getItem('tempera_auth_token'),
      sessionRefresh: sessionStorage.getItem('tempera_refresh_token'),
      sessionUser: sessionStorage.getItem('tempera_user_data'),
      sessionGuest: sessionStorage.getItem('tempera_guest_mode'),
    }));

    expect(guestStorage).toEqual({
      localAuth: null,
      localRefresh: null,
      sessionAuth: null,
      sessionRefresh: null,
      sessionUser: null,
      sessionGuest: 'true',
    });

    // Visitante ainda deve poder acessar /login sem ser redirecionado para /feed
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /Acesse sua conta/i })).toBeVisible();
  });
});
