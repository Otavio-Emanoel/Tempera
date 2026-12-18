import type { FastifyReply, FastifyRequest } from 'fastify';
import { env } from '../config/env.js';

export const ACCESS_COOKIE_NAME = 'tempera_access_token';
export const REFRESH_COOKIE_NAME = 'tempera_refresh_token';

const ACCESS_COOKIE_MAX_AGE_SECONDS = 60 * 60; // 1 hora
const REFRESH_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 dias

/**
 * Faz o parse seguro do cabeçalho Cookie HTTP.
 */
export function parseCookies(cookieHeader?: string): Record<string, string> {
  if (!cookieHeader) return {};

  const parsed: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;

    const key = trimmed.slice(0, eqIndex).trim();
    const rawValue = trimmed.slice(eqIndex + 1).trim();
    if (!key) continue;

    try {
      parsed[key] = decodeURIComponent(rawValue);
    } catch {
      parsed[key] = rawValue;
    }
  }
  return parsed;
}

/**
 * Extrai o idToken priorizando Authorization: Bearer <token> (mobile / API clients)
 * e fazendo fallback para cookie HttpOnly (navegador web).
 */
export function extractAccessToken(request: FastifyRequest): string | null {
  const authHeader = request.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice('Bearer '.length).trim();
    if (bearer) return bearer;
  }

  const cookies = parseCookies(request.headers.cookie);
  const cookieToken = cookies[ACCESS_COOKIE_NAME]?.trim();
  return cookieToken || null;
}

/**
 * Extrai o refreshToken do corpo da requisição ou do cookie HttpOnly.
 */
export function extractRefreshToken(request: FastifyRequest): string | null {
  const bodyToken = (request.body as { refreshToken?: unknown } | undefined)?.refreshToken;
  if (typeof bodyToken === 'string' && bodyToken.trim()) {
    return bodyToken.trim();
  }

  const cookies = parseCookies(request.headers.cookie);
  const cookieToken = cookies[REFRESH_COOKIE_NAME]?.trim();
  return cookieToken || null;
}

export function isSecureCookieRequest(request: FastifyRequest): boolean {
  const forwardedProto = String(request.headers['x-forwarded-proto'] || '').toLowerCase();
  if (forwardedProto === 'https') return true;
  if (Boolean((request.socket as { encrypted?: boolean } | undefined)?.encrypted)) return true;

  const host = String(request.headers['x-forwarded-host'] || request.headers.host || '').toLowerCase();
  const isLocalHttp =
    host.startsWith('localhost') ||
    host.startsWith('127.0.0.1') ||
    host.startsWith('0.0.0.0');

  return env.NODE_ENV === 'production' && !isLocalHttp;
}

export function serializeSetCookie(
  name: string,
  value: string,
  options: {
    maxAgeSeconds: number;
    secure: boolean;
    httpOnly?: boolean;
    path?: string;
    sameSite?: 'Lax' | 'Strict' | 'None';
    expires?: Date;
  }
): string {
  const segments = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${options.path ?? '/'}`,
    `Max-Age=${Math.max(0, Math.floor(options.maxAgeSeconds))}`,
    `SameSite=${options.sameSite ?? 'Lax'}`,
  ];

  if (options.expires) {
    segments.push(`Expires=${options.expires.toUTCString()}`);
  }
  if (options.httpOnly !== false) {
    segments.push('HttpOnly');
  }
  if (options.secure) {
    segments.push('Secure');
  }

  return segments.join('; ');
}

function resolveCookieSameSite(request: FastifyRequest, secure: boolean): 'Lax' | 'None' {
  if (!secure) return 'Lax';
  const origin = typeof request.headers.origin === 'string' ? request.headers.origin : '';
  if (!origin.startsWith('https://')) return 'Lax';

  const requestHost = String(request.headers['x-forwarded-host'] || request.headers.host || '')
    .split(':')[0]
    .toLowerCase();
  try {
    const originHost = new URL(origin).hostname.toLowerCase();
    if (originHost && requestHost && originHost !== requestHost) {
      return 'None';
    }
  } catch {
    return 'Lax';
  }
  return 'Lax';
}

export function setSessionCookies(
  reply: FastifyReply,
  request: FastifyRequest,
  tokens: { idToken?: string | null; refreshToken?: string | null }
): void {
  const secure = isSecureCookieRequest(request);
  const sameSite = resolveCookieSameSite(request, secure);
  const cookies: string[] = [];

  if (tokens.idToken && tokens.idToken.trim()) {
    cookies.push(
      serializeSetCookie(ACCESS_COOKIE_NAME, tokens.idToken.trim(), {
        maxAgeSeconds: ACCESS_COOKIE_MAX_AGE_SECONDS,
        secure,
        httpOnly: true,
        path: '/',
        sameSite,
      })
    );
  }

  if (tokens.refreshToken && tokens.refreshToken.trim()) {
    cookies.push(
      serializeSetCookie(REFRESH_COOKIE_NAME, tokens.refreshToken.trim(), {
        maxAgeSeconds: REFRESH_COOKIE_MAX_AGE_SECONDS,
        secure,
        httpOnly: true,
        path: '/',
        sameSite,
      })
    );
  }

  if (cookies.length > 0) {
    reply.header('Set-Cookie', cookies);
  }
}

export function clearSessionCookies(reply: FastifyReply, request: FastifyRequest): void {
  const secure = isSecureCookieRequest(request);
  const sameSite = resolveCookieSameSite(request, secure);
  const epoch = new Date(0);

  reply.header('Set-Cookie', [
    serializeSetCookie(ACCESS_COOKIE_NAME, '', {
      maxAgeSeconds: 0,
      expires: epoch,
      secure,
      httpOnly: true,
      path: '/',
      sameSite,
    }),
    serializeSetCookie(REFRESH_COOKIE_NAME, '', {
      maxAgeSeconds: 0,
      expires: epoch,
      secure,
      httpOnly: true,
      path: '/',
      sameSite,
    }),
  ]);
}
