import { defineConfig, devices } from '@playwright/test';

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
  /* Trabalhadores simultâneos */
  workers: process.env.CI ? 1 : undefined,
  /* Relatórios em HTML e terminal */
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'playwright-report/test-results.json' }],
  ],
  use: {
    /* URL base do Next.js local */
    baseURL: 'http://localhost:3001',
    /* Executável do Chrome instalado no sistema */
    launchOptions: {
      executablePath: '/usr/local/sbin/google-chrome',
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
    command: 'npx next dev -p 3001',
    url: 'http://localhost:3001',
    reuseExistingServer: true,
    timeout: 120 * 1000,
  },
});
