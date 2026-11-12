import path from 'node:path';
import { test, expect } from '@playwright/test';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333/api';
const DEMO_VIDEO_PATH = path.resolve(
  __dirname,
  '../../backend/src/scripts/assets/demo-preparo.mp4'
);
const DEMO_STEP_VIDEO_PATH = path.resolve(
  __dirname,
  '../../backend/src/scripts/assets/demo-passo.mp4'
);

test.describe('Criação e Reprodução de Receita com Vídeo (E2E Real)', () => {
  test('CT-VID-01: Deve enviar vídeo MP4, criar receita completa, abrir player <dialog> e exibir badge no Feed', async ({
    page,
    request,
  }) => {
    const healthCheck = await request.get(`${API_URL}/health`).catch(() => null);
    test.skip(!healthCheck || !healthCheck.ok(), 'Backend API offline para teste E2E real.');

    const uniqueSuffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const email = `e2e.video.${uniqueSuffix}@tempera.app`;
    const recipeTitle = `Bowls de Legumes Assados E2E ${uniqueSuffix}`;

    const regRes = await request.post(`${API_URL}/auth/register`, {
      data: {
        displayName: 'Chef Video E2E',
        email,
        password: 'SenhaForte123!',
      },
    });
    expect(regRes.status()).toBe(201);
    const regJson = (await regRes.json()) as {
      idToken?: string;
      customToken?: string;
      token?: string;
      refreshToken?: string;
      user: Record<string, unknown>;
    };
    const authToken = regJson.idToken || regJson.customToken || regJson.token;
    expect(authToken).toBeTruthy();

    await page.addInitScript(
      ({ token, refreshToken, user }) => {
        if (token) localStorage.setItem('tempera_auth_token', token);
        if (refreshToken) localStorage.setItem('tempera_refresh_token', refreshToken);
        localStorage.setItem('tempera_user_profile', JSON.stringify(user));
        localStorage.removeItem('tempera_is_guest');
      },
      { token: authToken, refreshToken: regJson.refreshToken, user: regJson.user }
    );

    await page.goto('/recipes/create');

    await page.locator('#recipe-title').fill(recipeTitle);
    await page
      .locator('#recipe-description')
      .fill('Receita criada via Playwright com upload de vídeo principal e vídeo demonstrativo de etapa.');

    // Upload de vídeo principal MP4
    const uploadMainPromise = page.waitForResponse(
      (res) => res.url().includes('/api/media/upload') && res.request().method() === 'POST'
    );
    await page.locator('#recipe-video-file').setInputFiles(DEMO_VIDEO_PATH);
    const uploadMainRes = await uploadMainPromise;
    expect(uploadMainRes.status()).toBe(201);

    await expect(page.locator('#recipe-video')).toHaveValue(/\/api\/media\/tempera\/recipes\//);
    await expect(page.locator('video').first()).toBeVisible();

    // Avançar para Etapa 2 (Ingredientes) e depois Etapa 3 (Preparo)
    await page.getByRole('button', { name: /Continuar/i }).click();
    await expect(page.getByRole('button', { name: /Adicionar ingrediente/i })).toBeVisible();

    await page.getByRole('button', { name: /Continuar/i }).click();
    await expect(page.getByRole('button', { name: /Adicionar passo/i })).toBeVisible();

    // Upload de vídeo no Passo 1
    const uploadStepPromise = page.waitForResponse(
      (res) => res.url().includes('/api/media/upload') && res.request().method() === 'POST'
    );
    await page.locator('article').first().locator('input[type="file"]').setInputFiles(DEMO_STEP_VIDEO_PATH);
    const uploadStepRes = await uploadStepPromise;
    expect(uploadStepRes.status()).toBe(201);
    await expect(page.getByLabel('Vídeo do passo 1')).toHaveValue(/\/api\/media\/tempera\/steps\//);

    // Publicar receita na API real
    const createRecipePromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/recipes') && res.request().method() === 'POST'
    );
    await page.getByRole('button', { name: /Publicar receita/i }).click();
    const createRecipeRes = await createRecipePromise;
    expect(createRecipeRes.status()).toBe(201);
    const createdRecipe = (await createRecipeRes.json()) as { id?: string };

    await expect(page).toHaveURL(/\/recipes\/[^/]+$/, { timeout: 15000 });
    await expect(page.getByRole('heading', { name: recipeTitle, exact: true })).toBeVisible({ timeout: 10000 });

    // Abrir player nativo <dialog> do vídeo principal e verificar decodificação e Range 206 real
    await page.getByRole('button', { name: /Assistir Vídeo/i }).click();

    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();
    const playerVideo = dialog.locator('video');
    await expect(playerVideo).toBeVisible();
    await expect(playerVideo).toHaveAttribute('src', /\/api\/media\/tempera\/recipes\//);

    const videoSrc = await playerVideo.getAttribute('src');
    expect(videoSrc).toBeTruthy();

    await expect
      .poll(
        async () =>
          playerVideo.evaluate((video: HTMLVideoElement) => ({
            readyState: video.readyState,
            width: video.videoWidth,
            hasError: Boolean(video.error),
          })),
        { timeout: 10000 }
      )
      .toMatchObject({ hasError: false });

    const readyState = await playerVideo.evaluate((video: HTMLVideoElement) => video.readyState);
    expect(readyState).toBeGreaterThanOrEqual(1);

    const rangeRes = await request.get(videoSrc!, {
      headers: { Range: 'bytes=0-511' },
    });
    expect(rangeRes.status()).toBe(206);

    await page.getByRole('button', { name: /Fechar reprodutor de vídeo/i }).click();
    await expect(dialog).toBeHidden();

    // Conferir botão de vídeo do Passo 1 também abre modal <dialog>
    await page.getByRole('button', { name: /Vídeo deste passo/i }).first().click();
    await expect(page.locator('dialog[open] video')).toHaveAttribute(
      'src',
      /\/api\/media\/tempera\/steps\//
    );
    await page.getByRole('button', { name: /Fechar reprodutor de vídeo/i }).click();

    // Validar receita recém-criada no Feed com badge Vídeo
    await page.goto('/feed');
    const searchInput = page.getByPlaceholder(/Buscar por receita/i);
    await searchInput.fill(recipeTitle);
    const cardHeading = page.getByRole('heading', { name: recipeTitle, exact: true });
    await expect(cardHeading).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Vídeo', { exact: true }).first()).toBeVisible();

    // Limpeza da receita temporária de teste E2E para manter o catálogo organizado
    if (createdRecipe.id) {
      const delRes = await request.delete(`${API_URL}/recipes/${createdRecipe.id}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      expect(delRes.status()).toBe(204);
    }
  });
});
