import { describe, it, expect, vi } from 'vitest';
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  parseCookies,
  extractAccessToken,
  extractRefreshToken,
  setSessionCookies,
  clearSessionCookies,
} from './sessionCookies.js';

describe('sessionCookies utility', () => {
  it('faz parse seguro de header Cookie com múltiplos pares e URL encoding', () => {
    const parsed = parseCookies(
      `foo=bar; ${ACCESS_COOKIE_NAME}=jwt%2Etoken%2E123; ${REFRESH_COOKIE_NAME}=ref-456`
    );

    expect(parsed).toEqual({
      foo: 'bar',
      [ACCESS_COOKIE_NAME]: 'jwt.token.123',
      [REFRESH_COOKIE_NAME]: 'ref-456',
    });
  });

  it('prioriza header Bearer e faz fallback para cookie HttpOnly em extractAccessToken', () => {
    const withHeader = {
      headers: {
        authorization: 'Bearer header-jwt',
        cookie: `${ACCESS_COOKIE_NAME}=cookie-jwt`,
      },
    } as any;
    expect(extractAccessToken(withHeader)).toBe('header-jwt');

    const withCookieOnly = {
      headers: {
        cookie: `${ACCESS_COOKIE_NAME}=cookie-jwt`,
      },
    } as any;
    expect(extractAccessToken(withCookieOnly)).toBe('cookie-jwt');

    const empty = { headers: {} } as any;
    expect(extractAccessToken(empty)).toBeNull();
  });

  it('extrai refreshToken do body ou do cookie HttpOnly', () => {
    const fromCookie = {
      body: {},
      headers: {
        cookie: `${REFRESH_COOKIE_NAME}=cookie-refresh-999`,
      },
    } as any;
    expect(extractRefreshToken(fromCookie)).toBe('cookie-refresh-999');

    const fromBody = {
      body: { refreshToken: 'body-refresh-111' },
      headers: {
        cookie: `${REFRESH_COOKIE_NAME}=cookie-refresh-999`,
      },
    } as any;
    expect(extractRefreshToken(fromBody)).toBe('body-refresh-111');
  });

  it('emite cookies HttpOnly SameSite=Lax e limpa corretamente no logout', () => {
    const headerMock = vi.fn();
    const reply = { header: headerMock } as any;
    const req = {
      headers: { host: 'localhost:3333' },
      socket: { encrypted: false },
    } as any;

    setSessionCookies(reply, req, { idToken: 'id-1', refreshToken: 'ref-1' });
    expect(headerMock).toHaveBeenCalledWith('Set-Cookie', [
      expect.stringContaining(`${ACCESS_COOKIE_NAME}=id-1`),
      expect.stringContaining(`${REFRESH_COOKIE_NAME}=ref-1`),
    ]);
    const setCookies = headerMock.mock.calls[0][1] as string[];
    expect(setCookies[0]).toContain('HttpOnly');
    expect(setCookies[0]).toContain('SameSite=Lax');

    clearSessionCookies(reply, req);
    const clearedCookies = headerMock.mock.calls[1][1] as string[];
    expect(clearedCookies[0]).toContain(`${ACCESS_COOKIE_NAME}=;`);
    expect(clearedCookies[0]).toContain('Max-Age=0');
    expect(clearedCookies[1]).toContain(`${REFRESH_COOKIE_NAME}=;`);
    expect(clearedCookies[1]).toContain('Max-Age=0');
  });
});
