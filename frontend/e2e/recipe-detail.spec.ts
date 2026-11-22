import { test, expect } from '@playwright/test';

const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';

test.describe('Tela de Detalhes da Receita (Redundâncias, Mídia, Passos e Avaliações)', () => {
  test('CT-REC-01: Remove badge 1/1 Foto de Capa, simplifica CTA Cozinhar, corrige passo 0 e exibe avatar e média ao avaliar', async ({
    page,
  }) => {
    const reviewsStore: Array<{
      id: string;
      recipeId: string;
      userId: string;
      userDisplayName: string;
      userPhotoURL: string | null;
      rating: number;
      comment: string;
      inclusiveTags: string[];
      photoUrl: null;
      createdAt: string;
      updatedAt: string;
    }> = [];

    await page.addInitScript(
      ({ avatarDataUrl }) => {
        sessionStorage.setItem(
          'tempera_user_data',
          JSON.stringify({
            uid: 'user-e2e-1',
            email: 'otavio@tempera.app',
            displayName: 'Otavio Emanoel',
            photoURL: avatarDataUrl,
            role: 'USER',
          })
        );
        localStorage.removeItem('tempera_is_guest');
      },
      { avatarDataUrl: TINY_PNG_DATA_URL }
    );

    await page.route('**/api/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          uid: 'user-e2e-1',
          email: 'otavio@tempera.app',
          displayName: 'Otavio Emanoel',
          photoURL: TINY_PNG_DATA_URL,
          role: 'USER',
        }),
      });
    });

    await page.route('**/api/shopping-list**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ pendingItems: 0, totalItems: 0, checkedItems: 0, items: [], groupedByCategory: {} }),
      });
    });

    await page.route('**/api/recipes/recipe-e2e-1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'recipe-e2e-1',
          title: 'Frango Salteado com Ervas Aromáticas',
          description: 'Receita prática e saborosa.',
          difficultyLevel: 'BEGINNER',
          estimatedTimeMinutes: 25,
          servings: 2,
          imageUrl: TINY_PNG_DATA_URL,
          images: [],
          tags: ['rapido', 'pratico'],
          isOfficial: false,
          authorName: 'Chef Nano (IA)',
          averageRating: 0,
          totalReviews: 0,
          ingredients: [{ name: 'Frango', quantity: '300g' }],
          steps: [
            { order: 0, instruction: 'Higienize e corte o frango em cubos.', estimatedTimeMinutes: 5 },
            { order: 1, instruction: 'Salteie na frigideira com ervas.', estimatedTimeMinutes: 10 },
          ],
        }),
      });
    });

    await page.route('**/api/recipes/favorites/recipe-e2e-1/status', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ recipeId: 'recipe-e2e-1', isFavorite: false }),
      });
    });

    await page.route('**/api/recipes/recipe-e2e-1/reviews**', async (route) => {
      const method = route.request().method();
      if (method === 'GET') {
        const total = reviewsStore.length;
        const avg =
          total > 0
            ? Math.round(
                (reviewsStore.reduce((acc, r) => acc + r.rating, 0) / total) * 10
              ) / 10
            : 0;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            recipeId: 'recipe-e2e-1',
            averageRating: avg,
            totalReviews: total,
            starsBreakdown: { 1: 0, 2: 0, 3: 0, 4: total, 5: 0 },
            topInclusiveTags: [],
            reviews: reviewsStore,
          }),
        });
        return;
      }

      if (method === 'POST' || method === 'PUT') {
        const body = route.request().postDataJSON() as {
          rating: number;
          comment?: string;
          inclusiveTags?: string[];
        };
        const created = {
          id: 'user-e2e-1',
          recipeId: 'recipe-e2e-1',
          userId: 'user-e2e-1',
          userDisplayName: 'Otavio Emanoel',
          userPhotoURL: TINY_PNG_DATA_URL,
          rating: body.rating,
          comment: body.comment || '',
          inclusiveTags: body.inclusiveTags || [],
          photoUrl: null,
          createdAt: '2026-11-21T12:00:00Z',
          updatedAt: method === 'PUT' ? '2026-11-22T12:00:00Z' : '2026-11-21T12:00:00Z',
        };
        const idx = reviewsStore.findIndex((r) => r.userId === 'user-e2e-1');
        if (idx >= 0) reviewsStore[idx] = created;
        else reviewsStore.unshift(created);

        await route.fulfill({
          status: method === 'POST' ? 201 : 200,
          contentType: 'application/json',
          body: JSON.stringify(created),
        });
        return;
      }

      if (method === 'DELETE') {
        const idx = reviewsStore.findIndex((r) => r.userId === 'user-e2e-1');
        if (idx >= 0) reviewsStore.splice(idx, 1);
        await route.fulfill({ status: 204, body: '' });
        return;
      }

      await route.continue();
    });

    await page.goto('/recipes/recipe-e2e-1');

    // 1. Título carregado
    await expect(
      page.getByRole('heading', { name: 'Frango Salteado com Ervas Aromáticas' })
    ).toBeVisible();

    // 2. Tags formatadas de forma limpa (sem lowercase slug nem #) e sem badge 1/1
    await expect(page.getByText('Rápido', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Prático', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('pratico', { exact: true })).toHaveCount(0);
    await expect(page.getByText(/Foto de Capa/i)).toHaveCount(0);
    await expect(page.getByText(/1 \/ 1/)).toHaveCount(0);

    // 3. CTA simplificado "Cozinhar" sem redundância "Hands-Free" nem banner duplicado
    await expect(page.getByRole('link', { name: /^Cozinhar$/ })).toBeVisible();
    await expect(page.getByText(/Cozinhar no Modo Hands-Free/i)).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Abrir Tela Cheia/i })).toHaveCount(0);

    // 4. Passos começam no 1 mesmo com step.order = 0
    await expect(page.getByText('Higienize e corte o frango em cubos.')).toBeVisible();
    await expect(page.locator('span:text-is("0")')).toHaveCount(0);
    await expect(page.locator('span:text-is("1")').first()).toBeVisible();
    await expect(page.locator('span:text-is("2")').first()).toBeVisible();

    // 5. Antes de avaliar, não mostra 0.0 falso
    await expect(page.getByText('Sem avaliações')).toBeVisible();

    // 6. Envia avaliação de 4 estrelas e verifica foto + média atualizada
    await page.locator('form button').nth(3).click(); // 4ª estrela
    await page
      .getByPlaceholder(/Compartilhe como foi a textura/i)
      .fill('Ficou suculento e fácil de fazer!');
    await page.getByRole('button', { name: /Publicar Avaliação/i }).click();

    await expect(page.getByText('4.0 (1 avaliação)')).toBeVisible();
    await expect(page.getByText('Ficou suculento e fácil de fazer!')).toBeVisible();
    await expect(page.getByRole('img', { name: 'Otavio Emanoel' })).toBeVisible();
  });
});
