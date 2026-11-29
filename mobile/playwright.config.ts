/// <reference types="node" />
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
    path.join(
      cacheRoot,
      'chromium_headless_shell-1248',
      'chrome-headless-shell-linux64',
      'chrome-headless-shell'
    ),
  ];

  return candidates.find((candidate) => fs.existsSync(candidate));
}

const executablePath = resolveChromiumExecutable();

export default defineConfig({
  testDir: './e2e',
  timeout: 60000,
  expect: {
    timeout: 15000,
  },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  use: {
    ...devices['Pixel 5'],
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:8081',
    launchOptions: {
      ...(executablePath ? { executablePath } : {}),
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  webServer: {
    command:
      'EXPO_PUBLIC_DATA_SOURCE=api EXPO_PUBLIC_API_URL=http://localhost:3333/api npx expo start --web --port 8081 --non-interactive',
    url: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:8081',
    reuseExistingServer: true,
    timeout: 120 * 1000,
  },
});
