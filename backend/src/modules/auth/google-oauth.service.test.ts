import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { googleOAuthService } from './google-oauth.service.js';
import { AppError } from '../../errors/AppError.js';

describe('GoogleOAuthService', () => {
  const prevClientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const prevClientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  const prevRedirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI;
  const prevFetch = globalThis.fetch;

  beforeEach(() => {
    process.env.GOOGLE_OAUTH_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
    process.env.GOOGLE_OAUTH_CLIENT_SECRET = 'test-client-secret';
    process.env.GOOGLE_OAUTH_REDIRECT_URI = 'http://localhost:3333/api/auth/google/callback';
  });

  afterEach(() => {
    globalThis.fetch = prevFetch;
    if (prevClientId === undefined) delete process.env.GOOGLE_OAUTH_CLIENT_ID;
    else process.env.GOOGLE_OAUTH_CLIENT_ID = prevClientId;

    if (prevClientSecret === undefined) delete process.env.GOOGLE_OAUTH_CLIENT_SECRET;
    else process.env.GOOGLE_OAUTH_CLIENT_SECRET = prevClientSecret;

    if (prevRedirectUri === undefined) delete process.env.GOOGLE_OAUTH_REDIRECT_URI;
    else process.env.GOOGLE_OAUTH_REDIRECT_URI = prevRedirectUri;
  });

  it('deve iniciar sessão OAuth com prompt=select_account e redirect_uri configurado', () => {
    const started = googleOAuthService.startSession({
      platform: 'mobile',
      appReturnUri: 'exp://localhost:8082/--/google-callback',
    });

    expect(started.state.length).toBeGreaterThan(15);
    expect(started.redirectUri).toBe('http://localhost:3333/api/auth/google/callback');
    expect(started.authUrl).toContain('https://accounts.google.com/o/oauth2/v2/auth');
    expect(started.authUrl).toContain('client_id=test-client-id.apps.googleusercontent.com');
    expect(started.authUrl).toContain('prompt=select_account');
    expect(googleOAuthService.getSessionStatus(started.state).status).toBe('pending');
  });

  it('deve trocar code no Google callback, liberar completionToken de uso único e invalidar na segunda tentativa', async () => {
    const started = googleOAuthService.startSession({
      platform: 'web',
      origin: 'http://localhost:3000',
    });

    globalThis.fetch = vi.fn().mockImplementation(async (url: string | URL) => {
      const target = String(url);
      if (target === 'https://oauth2.googleapis.com/token') {
        return {
          ok: true,
          json: async () => ({
            id_token: 'google-id-token-123',
            access_token: 'google-access-token-123',
          }),
        } as Response;
      }
      if (target.startsWith('https://oauth2.googleapis.com/tokeninfo')) {
        return {
          ok: true,
          json: async () => ({
            aud: 'test-client-id.apps.googleusercontent.com',
            sub: 'google-sub-999',
            email: 'chef.real@gmail.com',
            email_verified: 'true',
            name: 'Chef Real',
            picture: 'https://lh3.googleusercontent.com/avatar.png',
          }),
        } as Response;
      }
      throw new Error(`Unexpected fetch: ${target}`);
    });

    const callbackResult = await googleOAuthService.handleCallback({
      code: 'auth-code-xyz',
      state: started.state,
    });

    expect(callbackResult.ok).toBe(true);
    expect(callbackResult.html).toContain('chef.real@gmail.com');

    const status = googleOAuthService.getSessionStatus(started.state);
    expect(status.status).toBe('completed');
    expect(status.email).toBe('chef.real@gmail.com');
    expect(status.completionToken).toBeTruthy();

    const profile = googleOAuthService.consumeCompletionToken(status.completionToken!);
    expect(profile).toEqual({
      sub: 'google-sub-999',
      email: 'chef.real@gmail.com',
      displayName: 'Chef Real',
      photoURL: 'https://lh3.googleusercontent.com/avatar.png',
    });

    expect(() => googleOAuthService.consumeCompletionToken(status.completionToken!)).toThrow(AppError);
  });

  it('deve registrar cancelamento quando o usuário negar autorização no Google', async () => {
    const started = googleOAuthService.startSession({ platform: 'web' });
    const callbackResult = await googleOAuthService.handleCallback({
      state: started.state,
      error: 'access_denied',
    });

    expect(callbackResult.ok).toBe(false);
    const status = googleOAuthService.getSessionStatus(started.state);
    expect(status.status).toBe('error');
    expect(status.error).toContain('cancelou');
  });
});
