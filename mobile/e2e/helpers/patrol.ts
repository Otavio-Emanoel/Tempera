import { test as base, expect, type Locator, type Page } from '@playwright/test';

export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3333/api';

const IGNORED_CONSOLE_PATTERNS = [
  /shadow\*.*deprecated/i,
  /props\.pointerEvents is deprecated/i,
  /useNativeDriver.*is not supported/i,
  /Animated: `useNativeDriver`/i,
  /Cannot record touch end without a touch start/i,
  /Download the React DevTools/i,
];

export interface RecordedBugs {
  pageErrors: string[];
  consoleErrors: string[];
  serverErrors: string[];
}

/**
 * Wrapper estilo Flutter Patrol (`$(testID).tap()`, `.enterText()`, `.waitUntilVisible()`).
 */
export class PatrolFinder {
  constructor(
    public readonly page: Page,
    public readonly selector: string,
    private readonly locatorFactory?: () => Locator
  ) {}

  get locator(): Locator {
    if (this.locatorFactory) {
      return this.locatorFactory().first();
    }
    return this.page.locator(`[data-testid="${this.selector}"]:visible`).first();
  }

  get allLocator(): Locator {
    if (this.locatorFactory) {
      return this.locatorFactory();
    }
    return this.page.locator(`[data-testid="${this.selector}"]:visible`);
  }

  nth(index: number): PatrolFinder {
    return new PatrolFinder(
      this.page,
      `${this.selector}[${index}]`,
      () => this.allLocator.nth(index)
    );
  }

  async waitUntilVisible(timeout = 15000): Promise<PatrolFinder> {
    await expect(this.locator).toBeVisible({ timeout });
    return this;
  }

  async waitUntilHidden(timeout = 15000): Promise<PatrolFinder> {
    await expect(this.locator).toBeHidden({ timeout });
    return this;
  }

  async expectVisible(timeout = 10000): Promise<PatrolFinder> {
    await expect(this.locator).toBeVisible({ timeout });
    return this;
  }

  async expectHidden(timeout = 10000): Promise<PatrolFinder> {
    await expect(this.locator).toBeHidden({ timeout });
    return this;
  }

  async expectText(expected: string | RegExp, timeout = 10000): Promise<PatrolFinder> {
    await expect(this.locator).toContainText(expected, { timeout });
    return this;
  }

  async tap(): Promise<PatrolFinder> {
    await this.waitUntilVisible();
    await this.locator.scrollIntoViewIfNeeded();
    await this.locator.click();
    return this;
  }

  async enterText(value: string): Promise<PatrolFinder> {
    await this.waitUntilVisible();
    await this.locator.scrollIntoViewIfNeeded();
    await this.locator.fill(value);
    return this;
  }

  async clearText(): Promise<PatrolFinder> {
    await this.waitUntilVisible();
    await this.locator.fill('');
    return this;
  }

  async count(): Promise<number> {
    return this.allLocator.count();
  }

  async isVisible(): Promise<boolean> {
    try {
      return await this.locator.isVisible();
    } catch {
      return false;
    }
  }
}

export interface PatrolDollar {
  (testId: string): PatrolFinder;
  text: (text: string | RegExp) => PatrolFinder;
  page: Page;
  bugs: RecordedBugs;
  allowConsoleError: (pattern: RegExp) => void;
  resetApp: () => Promise<void>;
  passSplashToAuthChoice: () => Promise<void>;
  loginViaUi: (email: string, password: string) => Promise<void>;
  createUserViaApi: (overrides?: {
    name?: string;
    email?: string;
    password?: string;
  }) => Promise<{ name: string; email: string; password: string; token: string; userId: string }>;
  assertNoUnexpectedErrors: () => void;
}

export function createPatrol($page: Page): PatrolDollar {
  const bugs: RecordedBugs = {
    pageErrors: [],
    consoleErrors: [],
    serverErrors: [],
  };
  const extraIgnoredConsole: RegExp[] = [];

  $page.on('pageerror', (err) => {
    bugs.pageErrors.push(err.message || String(err));
  });

  $page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    const locUrl = msg.location()?.url || '';
    if (locUrl.includes('/reviews/me') && /404/.test(text)) {
      return;
    }
    if (
      IGNORED_CONSOLE_PATTERNS.some((re) => re.test(text)) ||
      extraIgnoredConsole.some((re) => re.test(text))
    ) {
      return;
    }
    bugs.consoleErrors.push(locUrl ? `${text} (${locUrl})` : text);
  });

  $page.on('response', (res) => {
    if (res.status() >= 500) {
      bugs.serverErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`);
    }
  });

  const finder = ((testId: string) => new PatrolFinder($page, testId)) as PatrolDollar;

  finder.text = (text: string | RegExp) =>
    new PatrolFinder($page, `text:${String(text)}`, () =>
      $page.getByText(text).locator('visible=true')
    );

  finder.page = $page;
  finder.bugs = bugs;

  finder.allowConsoleError = (pattern: RegExp) => {
    extraIgnoredConsole.push(pattern);
  };

  finder.resetApp = async () => {
    await $page.context().clearCookies();
    await $page.goto('/', { waitUntil: 'domcontentloaded' });
    await $page.evaluate(() => {
      try {
        window.localStorage.clear();
        window.sessionStorage.clear();
      } catch {
        // ignore
      }
    });
    await $page.reload({ waitUntil: 'domcontentloaded' });
  };

  finder.passSplashToAuthChoice = async () => {
    await finder('auth-choice-screen').waitUntilVisible(20000);
  };

  finder.loginViaUi = async (email: string, password: string) => {
    const authChoiceVisible = await finder('auth-choice-screen').isVisible();
    if (!authChoiceVisible) {
      await finder('auth-choice-screen').waitUntilVisible(20000);
    }
    await finder('auth-choice-login').tap();
    await finder('login-email-input').enterText(email);
    await finder('login-password-input').enterText(password);
    await finder('login-submit-button').tap();
    await finder('alert-modal-primary').waitUntilVisible(15000).catch(() => {});
    if (await finder('alert-modal-primary').isVisible()) {
      await finder('alert-modal-primary').tap();
    }
    await finder('feed-screen').waitUntilVisible(20000);
  };

  finder.createUserViaApi = async (overrides = {}) => {
    const suffix = `${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    const name = overrides.name || `Chef Patrol ${suffix}`;
    const email = overrides.email || `patrol.${suffix}@tempera.test`;
    const password = overrides.password || 'Tempera@123';

    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        email,
        password,
        lgpdConsent: {
          termsAccepted: true,
          privacyAccepted: true,
          healthDataConsent: false,
        },
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(`Falha ao criar usuario E2E (${res.status}): ${JSON.stringify(data)}`);
    }

    const token = data?.tokens?.accessToken || data?.token || '';
    const userId = data?.user?.id || '';

    return { name, email, password, token, userId };
  };

  finder.assertNoUnexpectedErrors = () => {
    expect(
      bugs.pageErrors,
      `Uncaught pageerror(s):\n${bugs.pageErrors.join('\n')}`
    ).toEqual([]);
    expect(
      bugs.serverErrors,
      `HTTP 5xx error(s):\n${bugs.serverErrors.join('\n')}`
    ).toEqual([]);
    expect(
      bugs.consoleErrors,
      `Unexpected console.error(s):\n${bugs.consoleErrors.join('\n')}`
    ).toEqual([]);
  };

  return finder;
}

export const test = base.extend<{ $: PatrolDollar }>({
  $: async ({ page }, use) => {
    const $ = createPatrol(page);
    await use($);
    $.assertNoUnexpectedErrors();
  },
});

export { expect };
