import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

function resolveChromiumExecutable(): string | undefined {
  if (process.env.PLAYWRIGHT_CHROME_PATH && fs.existsSync(process.env.PLAYWRIGHT_CHROME_PATH)) {
    return process.env.PLAYWRIGHT_CHROME_PATH;
  }

  const cacheRoot = path.join(os.homedir(), '.cache', 'ms-playwright');
  const candidates = [
    path.join(cacheRoot, 'chromium-1248', 'chrome-linux64', 'chrome'),
    path.join(cacheRoot, 'chromium_headless_shell-1248', 'chrome-headless-shell-linux64', 'chrome-headless-shell'),
  ];

  return candidates.find((candidate) => fs.existsSync(candidate));
}

const executablePath = resolveChromiumExecutable();

/**
 * Configuração oficial do Playwright para o Projeto Tempera (Frontend Next.js)
 * TCC: Culinária Acessível com Inteligência Artificial
 */
export default defineConfig({
  testDir: './e2e',
  /* Tempo limite por teste aumentado para suportar cold-start do Next.js */
  timeout: 45000,
  /* Execução paralela total para maior velocidade */
  fullyParallel: true,
  /* Falha no CI se houver test.only acidental */
  forbidOnly: !!process.env.CI,
  /* Tentativas de reexecução em caso de falha */
  retries: process.env.CI ? 2 : 1,
  /* Trabalhadores simultâneos limitados para evitar rajada excessiva contra a API local */
  workers: process.env.CI ? 1 : 2,
  /* Relatórios em HTML e terminal */
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'playwright-report/test-results.json' }],
  ],
  use: {
    /* URL base do Next.js local */
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3002',
    /* Flags de estabilidade em containers/Linux headless (usa Chromium nativo do Playwright) */
    launchOptions: {
      ...(executablePath ? { executablePath } : {}),
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    },
    /* Coleta de traces e evidências visuais */
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'off',
  },

  projects: [
    {
      name: 'Desktop Chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'Mobile Pixel 5',
      use: { ...devices['Pixel 5'] },
    },
  ],

  /* Inicia o servidor local Next.js automaticamente antes dos testes, se não estiver rodando */
  webServer: {
    command: 'npx next dev -p 3002',
    url: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3002',
    reuseExistingServer: true,
    timeout: 120 * 1000,
  },
});
