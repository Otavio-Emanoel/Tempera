import { randomBytes } from 'node:crypto';
import { env } from '../../config/env.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export type GoogleOAuthPlatform = 'web' | 'mobile';

export interface GoogleOAuthVerifiedProfile {
  sub: string;
  email: string;
  displayName: string;
  photoURL: string | null;
}

interface OAuthSession {
  state: string;
  platform: GoogleOAuthPlatform;
  redirectUri: string;
  appReturnUri?: string;
  origin?: string;
  status: 'pending' | 'completed' | 'error';
  createdAt: number;
  expiresAt: number;
  completionToken?: string;
  googleProfile?: GoogleOAuthVerifiedProfile;
  errorMessage?: string;
}

const SESSION_TTL_MS = 10 * 60 * 1000;
const COMPLETION_TTL_MS = 5 * 60 * 1000;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

function sanitizeAppReturnUri(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (/^(exps?|tempera):\/\/[^\s<>"']+$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.|10\.)/i.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

function sanitizeOrigin(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (/^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

export class GoogleOAuthService {
  private sessions = new Map<string, OAuthSession>();
  private completionTokens = new Map<string, string>();

  private cleanupExpired(now = Date.now()) {
    for (const [state, session] of this.sessions.entries()) {
      if (session.expiresAt <= now) {
        if (session.completionToken) {
          this.completionTokens.delete(session.completionToken);
        }
        this.sessions.delete(state);
      }
    }
  }

  private getCredentials(): { clientId: string; clientSecret: string; redirectUri: string } {
    const clientId = (process.env.GOOGLE_OAUTH_CLIENT_ID || env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
    const clientSecret = (process.env.GOOGLE_OAUTH_CLIENT_SECRET || env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim();
    const redirectUri = (
      process.env.GOOGLE_OAUTH_REDIRECT_URI ||
      env.GOOGLE_OAUTH_REDIRECT_URI ||
      'http://localhost:3333/api/auth/google/callback'
    ).trim();

    if (!clientId || !clientSecret) {
      throw new AppError(
        503,
        ErrorCode.AUTH_SERVICE_UNCONFIGURED,
        'Login com Google OAuth não configurado no servidor (GOOGLE_OAUTH_CLIENT_ID / GOOGLE_OAUTH_CLIENT_SECRET).'
      );
    }

    return { clientId, clientSecret, redirectUri };
  }

  startSession(params?: {
    platform?: GoogleOAuthPlatform;
    appReturnUri?: string;
    origin?: string;
  }): { state: string; authUrl: string; redirectUri: string } {
    this.cleanupExpired();
    const { clientId, redirectUri } = this.getCredentials();
    const state = randomBytes(24).toString('base64url');
    const now = Date.now();

    const session: OAuthSession = {
      state,
      platform: params?.platform === 'mobile' ? 'mobile' : 'web',
      redirectUri,
      appReturnUri: sanitizeAppReturnUri(params?.appReturnUri),
      origin: sanitizeOrigin(params?.origin),
      status: 'pending',
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    };

    this.sessions.set(state, session);

    const authParams = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      prompt: 'select_account',
      access_type: 'online',
      state,
    });

    return {
      state,
      authUrl: `https://accounts.google.com/o/oauth2/v2/auth?${authParams.toString()}`,
      redirectUri,
    };
  }

  async handleCallback(query: {
    code?: string;
    state?: string;
    error?: string;
    error_description?: string;
  }): Promise<{ ok: boolean; html: string }> {
    this.cleanupExpired();
    const state = query.state || '';
    const session = state ? this.sessions.get(state) : undefined;

    if (!session) {
      return {
        ok: false,
        html: this.renderCallbackHtml({
          success: false,
          title: 'Sessão expirada',
          message: 'Esta solicitação de login com o Google expirou ou já foi utilizada. Volte ao Tempera e tente novamente.',
        }),
      };
    }

    if (query.error) {
      const msg =
        query.error === 'access_denied'
          ? 'Você cancelou a autorização da conta Google.'
          : query.error_description || 'Autorização recusada pelo Google.';
      session.status = 'error';
      session.errorMessage = msg;
      return {
        ok: false,
        html: this.renderCallbackHtml({
          success: false,
          title: 'Autorização cancelada',
          message: msg,
          platform: session.platform,
          appReturnUri: session.appReturnUri,
          origin: session.origin,
          state: session.state,
        }),
      };
    }

    if (!query.code) {
      session.status = 'error';
      session.errorMessage = 'Código de autorização do Google não recebido.';
      return {
        ok: false,
        html: this.renderCallbackHtml({
          success: false,
          title: 'Código inválido',
          message: session.errorMessage,
          platform: session.platform,
          appReturnUri: session.appReturnUri,
          origin: session.origin,
          state: session.state,
        }),
      };
    }

    try {
      const { clientId, clientSecret } = this.getCredentials();

      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: query.code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: session.redirectUri,
          grant_type: 'authorization_code',
        }).toString(),
      });

      const tokenPayload = (await tokenResponse.json()) as {
        id_token?: string;
        access_token?: string;
        error?: string;
        error_description?: string;
      };

      if (!tokenResponse.ok || (!tokenPayload.id_token && !tokenPayload.access_token)) {
        throw new Error(tokenPayload.error_description || tokenPayload.error || 'Falha ao trocar código com Google.');
      }

      let sub = '';
      let email = '';
      let displayName = '';
      let photoURL: string | null = null;
      let emailVerified = false;

      if (tokenPayload.id_token) {
        const infoResponse = await fetch(
          `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(tokenPayload.id_token)}`
        );
        if (infoResponse.ok) {
          const info = (await infoResponse.json()) as {
            aud?: string;
            sub?: string;
            email?: string;
            email_verified?: string | boolean;
            name?: string;
            picture?: string;
          };

          if (info.aud && info.aud !== clientId) {
            throw new Error('Token Google emitido para outro aplicativo.');
          }

          sub = info.sub || '';
          email = (info.email || '').trim().toLowerCase();
          displayName = (info.name || '').trim();
          photoURL = info.picture || null;
          emailVerified = info.email_verified === true || info.email_verified === 'true';
        }
      }

      if ((!email || !displayName) && tokenPayload.access_token) {
        const userInfoResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
          headers: { Authorization: `Bearer ${tokenPayload.access_token}` },
        });
        if (userInfoResponse.ok) {
          const userInfo = (await userInfoResponse.json()) as {
            sub?: string;
            email?: string;
            email_verified?: boolean;
            name?: string;
            picture?: string;
          };
          sub = sub || userInfo.sub || '';
          email = email || (userInfo.email || '').trim().toLowerCase();
          displayName = displayName || (userInfo.name || '').trim();
          photoURL = photoURL || userInfo.picture || null;
          emailVerified = emailVerified || Boolean(userInfo.email_verified);
        }
      }

      if (!email || !emailVerified) {
        throw new Error('Sua conta Google precisa ter um e-mail verificado para entrar no Tempera.');
      }

      const completionToken = randomBytes(32).toString('base64url');
      session.status = 'completed';
      session.completionToken = completionToken;
      session.expiresAt = Date.now() + COMPLETION_TTL_MS;
      session.googleProfile = {
        sub: sub || email,
        email,
        displayName: displayName || email.split('@')[0] || 'Chef Google',
        photoURL,
      };
      this.completionTokens.set(completionToken, session.state);

      return {
        ok: true,
        html: this.renderCallbackHtml({
          success: true,
          title: 'Conta Google autorizada!',
          message: `Autenticado como ${email}. Você já pode voltar para o Tempera.`,
          email,
          platform: session.platform,
          appReturnUri: session.appReturnUri,
          origin: session.origin,
          state: session.state,
          completionToken,
        }),
      };
    } catch (err: any) {
      session.status = 'error';
      session.errorMessage = err?.message || 'Não foi possível concluir a autenticação com o Google.';
      return {
        ok: false,
        html: this.renderCallbackHtml({
          success: false,
          title: 'Erro ao autenticar',
          message: session.errorMessage || 'Falha na autenticação Google.',
          platform: session.platform,
          appReturnUri: session.appReturnUri,
          origin: session.origin,
          state: session.state,
        }),
      };
    }
  }

  getSessionStatus(state: string): {
    status: 'pending' | 'completed' | 'error' | 'expired';
    completionToken?: string;
    email?: string;
    displayName?: string;
    photoURL?: string | null;
    error?: string;
  } {
    this.cleanupExpired();
    const session = this.sessions.get(state);
    if (!session) {
      return { status: 'expired', error: 'Sessão de autenticação expirada.' };
    }
    if (session.status === 'pending') {
      return { status: 'pending' };
    }
    if (session.status === 'error') {
      return { status: 'error', error: session.errorMessage || 'Autorização não concluída.' };
    }
    return {
      status: 'completed',
      completionToken: session.completionToken,
      email: session.googleProfile?.email,
      displayName: session.googleProfile?.displayName,
      photoURL: session.googleProfile?.photoURL ?? null,
    };
  }

  consumeCompletionToken(completionToken: string): GoogleOAuthVerifiedProfile {
    this.cleanupExpired();
    const state = this.completionTokens.get(completionToken);
    if (!state) {
      throw AppError.unauthorized(
        'Sessão Google inválida ou expirada. Faça o login novamente.',
        ErrorCode.AUTH_INVALID_CREDENTIALS
      );
    }

    const session = this.sessions.get(state);
    this.completionTokens.delete(completionToken);
    this.sessions.delete(state);

    if (!session || session.status !== 'completed' || !session.googleProfile) {
      throw AppError.unauthorized(
        'Sessão Google inválida ou expirada. Faça o login novamente.',
        ErrorCode.AUTH_INVALID_CREDENTIALS
      );
    }

    return session.googleProfile;
  }

  private renderCallbackHtml(params: {
    success: boolean;
    title: string;
    message: string;
    email?: string;
    platform?: GoogleOAuthPlatform;
    appReturnUri?: string;
    origin?: string;
    state?: string;
    completionToken?: string;
  }): string {
    const returnHref = params.appReturnUri
      ? `${params.appReturnUri}${params.appReturnUri.includes('?') ? '&' : '?'}oauthState=${encodeURIComponent(params.state || '')}&status=${params.success ? 'completed' : 'error'}`
      : '';

    const scriptPayload = safeJsonForScript({
      type: 'tempera-google-oauth',
      success: params.success,
      state: params.state || '',
      completionToken: params.completionToken || '',
      platform: params.platform || 'web',
      targetOrigin: params.origin || '*',
      returnHref,
    });

    const badgeBg = params.success ? '#DCFCE7' : '#FEE2E2';
    const badgeColor = params.success ? '#166534' : '#991B1B';
    const iconText = params.success ? '✓' : '!';

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(params.title)} · Tempera</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #FFFBF5;
      color: #0C0A09;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      padding: 20px;
      box-sizing: border-box;
    }
    .card {
      width: 100%;
      max-width: 400px;
      background: #FFFFFF;
      border: 3px solid #0C0A09;
      border-radius: 20px;
      box-shadow: 5px 5px 0 #0C0A09;
      padding: 28px 24px;
      text-align: center;
    }
    .badge {
      width: 56px;
      height: 56px;
      border-radius: 28px;
      margin: 0 auto 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: ${badgeBg};
      color: ${badgeColor};
      border: 2.5px solid #0C0A09;
      font-size: 26px;
      font-weight: 900;
    }
    h1 {
      margin: 0 0 8px;
      font-size: 21px;
      font-weight: 900;
    }
    p {
      margin: 0 0 18px;
      font-size: 14px;
      line-height: 1.5;
      color: #44403C;
      font-weight: 600;
    }
    .btn {
      display: inline-block;
      width: 100%;
      box-sizing: border-box;
      padding: 13px 18px;
      background: #FACC15;
      color: #0C0A09;
      text-decoration: none;
      font-weight: 900;
      font-size: 15px;
      border: 2.5px solid #0C0A09;
      border-radius: 12px;
      box-shadow: 3px 3px 0 #0C0A09;
      cursor: pointer;
    }
    .hint {
      margin-top: 12px;
      font-size: 12px;
      color: #78716C;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">${iconText}</div>
    <h1>${escapeHtml(params.title)}</h1>
    <p>${escapeHtml(params.message)}</p>
    ${returnHref ? `<a class="btn" href="${escapeHtml(returnHref)}">Voltar para o Tempera</a>` : ''}
    <div class="hint">Você já pode fechar esta aba se ela não fechar sozinha.</div>
  </div>
  <script>
    (function () {
      var payload = ${scriptPayload};
      if (payload.platform === 'web' && window.opener) {
        try {
          window.opener.postMessage({
            type: payload.type,
            success: payload.success,
            state: payload.state,
            completionToken: payload.completionToken
          }, payload.targetOrigin || '*');
        } catch (e) {}
        setTimeout(function () { window.close(); }, 300);
      } else if (payload.platform === 'mobile' && payload.returnHref) {
        setTimeout(function () {
          window.location.replace(payload.returnHref);
        }, 250);
      }
    })();
  </script>
</body>
</html>`;
  }
}

export const googleOAuthService = new GoogleOAuthService();
