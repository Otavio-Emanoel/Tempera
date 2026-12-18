import type { FastifyRequest, FastifyReply } from 'fastify';
import { authService } from './auth.service.js';
import { googleOAuthService } from './google-oauth.service.js';
import { updateProfileSchema, registerSchema, loginSchema, googleAuthSchema, updateLgpdConsentSchema } from './auth.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';
import { inferMimeTypeFromMagicBytes } from '../media/media.validator.js';
import { getFirebaseAuth } from '../../config/firebase.js';
import {
  clearSessionCookies,
  extractAccessToken,
  extractRefreshToken,
  setSessionCookies,
} from '../../utils/sessionCookies.js';

function getBaseUrl(request: FastifyRequest): string {
  const protocol =
    (request.headers['x-forwarded-proto'] as string) ||
    ((request.socket as any).encrypted ? 'https' : 'http');
  const host =
    (request.headers['x-forwarded-host'] as string) ||
    request.headers.host ||
    'localhost:3333';
  return `${protocol}://${host}`;
}

async function rejectIfAlreadyAuthenticated(request: FastifyRequest): Promise<void> {
  const existingToken = extractAccessToken(request);
  if (!existingToken) return;

  try {
    const auth = getFirebaseAuth();
    await auth.verifyIdToken(existingToken);
  } catch {
    // Token ausente/expirado/inválido: permite novo login/cadastro normalmente
    return;
  }

  throw new AppError(
    409,
    ErrorCode.BAD_REQUEST,
    'Você já está conectado em uma conta. Faça logout antes de entrar com outra conta.'
  );
}

export async function registerHandler(request: FastifyRequest, reply: FastifyReply) {
  await rejectIfAlreadyAuthenticated(request);
  const bodyValidation = registerSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados de cadastro inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const result = await authService.register(bodyValidation.data);
  const baseUrl = getBaseUrl(request);
  result.user = authService.normalizeUserProfile(result.user, baseUrl);
  setSessionCookies(reply, request, { idToken: result.idToken, refreshToken: result.refreshToken });
  return reply.status(201).send(result);
}

export async function loginHandler(request: FastifyRequest, reply: FastifyReply) {
  await rejectIfAlreadyAuthenticated(request);
  const bodyValidation = loginSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'E-mail ou senha inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const result = await authService.login(bodyValidation.data);
  const baseUrl = getBaseUrl(request);
  result.user = authService.normalizeUserProfile(result.user, baseUrl);
  setSessionCookies(reply, request, { idToken: result.idToken, refreshToken: result.refreshToken });
  return reply.status(200).send(result);
}

export async function googleAuthHandler(request: FastifyRequest, reply: FastifyReply) {
  await rejectIfAlreadyAuthenticated(request);
  const bodyValidation = googleAuthSchema.safeParse(request.body ?? {});

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados de autenticação com Google inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const result = await authService.googleAuth(bodyValidation.data);
  const baseUrl = getBaseUrl(request);
  result.user = authService.normalizeUserProfile(result.user, baseUrl);
  setSessionCookies(reply, request, { idToken: result.idToken, refreshToken: result.refreshToken });
  return reply.status(200).send(result);
}

export async function listGoogleEmulatorAccountsHandler(_request: FastifyRequest, reply: FastifyReply) {
  const result = await authService.listEmulatorGoogleAccounts();
  return reply.status(200).send(result);
}

export async function startGoogleOAuthHandler(request: FastifyRequest, reply: FastifyReply) {
  const query = (request.query ?? {}) as Record<string, string | undefined>;
  const body = (request.body ?? {}) as Record<string, string | undefined>;

  const platform = (body.platform || query.platform) === 'mobile' ? 'mobile' : 'web';
  const appReturnUri = body.appReturnUri || query.appReturnUri;
  const origin = body.origin || query.origin || (typeof request.headers.origin === 'string' ? request.headers.origin : undefined);
  const redirectMode = (query.redirect === '1' || query.redirect === 'true') && request.method === 'GET';

  const result = googleOAuthService.startSession({ platform, appReturnUri, origin });
  if (redirectMode) {
    return reply.redirect(result.authUrl);
  }
  return reply.status(200).send(result);
}

export async function googleOAuthCallbackHandler(request: FastifyRequest, reply: FastifyReply) {
  const query = (request.query ?? {}) as {
    code?: string;
    state?: string;
    error?: string;
    error_description?: string;
  };
  const result = await googleOAuthService.handleCallback(query);
  return reply.type('text/html; charset=utf-8').status(result.ok ? 200 : 400).send(result.html);
}

export async function getGoogleOAuthSessionHandler(request: FastifyRequest, reply: FastifyReply) {
  const { state } = (request.params ?? {}) as { state: string };
  const result = googleOAuthService.getSessionStatus(state);
  return reply.status(200).send(result);
}

export async function getMeHandler(request: FastifyRequest, reply: FastifyReply) {
  const baseUrl = getBaseUrl(request);
  const profile = await authService.getOrCreateProfile(request.user);
  return reply.status(200).send(authService.normalizeUserProfile(profile, baseUrl));
}

export async function updateMeHandler(request: FastifyRequest, reply: FastifyReply) {
  const bodyValidation = updateProfileSchema.safeParse(request.body);

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados de atualização inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const updatedProfile = await authService.updateProfile(request.user.uid, bodyValidation.data);
  const baseUrl = getBaseUrl(request);
  return reply.status(200).send(authService.normalizeUserProfile(updatedProfile, baseUrl));
}

export async function uploadAvatarHandler(request: FastifyRequest, reply: FastifyReply) {
  const data = await request.file();

  if (!data) {
    throw AppError.badRequest('Nenhum arquivo de imagem enviado.', ErrorCode.VALIDATION_ERROR);
  }

  const buffer = await data.toBuffer();
  const originalFilename = data.filename || 'avatar-photo';
  let mimeType = data.mimetype?.toLowerCase() || '';

  // Normalização caso o cliente (iOS / Expo / navegador) envie text/plain ou application/octet-stream
  if (
    mimeType === 'application/octet-stream' ||
    mimeType === 'text/plain' ||
    !mimeType
  ) {
    const inferred = inferMimeTypeFromMagicBytes(buffer);
    if (inferred) {
      mimeType = inferred;
    } else if (originalFilename.toLowerCase().endsWith('.heic')) {
      mimeType = 'image/heic';
    } else if (originalFilename.toLowerCase().endsWith('.heif')) {
      mimeType = 'image/heif';
    } else if (originalFilename.toLowerCase().endsWith('.jpg') || originalFilename.toLowerCase().endsWith('.jpeg')) {
      mimeType = 'image/jpeg';
    } else if (originalFilename.toLowerCase().endsWith('.png')) {
      mimeType = 'image/png';
    } else if (originalFilename.toLowerCase().endsWith('.webp')) {
      mimeType = 'image/webp';
    }
  }

  const baseUrl = getBaseUrl(request);
  const result = await authService.uploadAvatar(
    request.user.uid,
    buffer,
    mimeType,
    originalFilename,
    baseUrl
  );

  return reply.status(200).send(result);
}

export async function removeAvatarHandler(request: FastifyRequest, reply: FastifyReply) {
  const result = await authService.removeAvatar(request.user.uid);
  return reply.status(200).send(result);
}

export async function refreshTokenHandler(request: FastifyRequest, reply: FastifyReply) {
  const refreshToken = extractRefreshToken(request);
  if (!refreshToken) {
    const error = AppError.badRequest('O refreshToken é obrigatório.', ErrorCode.VALIDATION_ERROR);
    return reply.status(400).send(error.toJSON());
  }

  const result = await authService.refreshToken(refreshToken);
  setSessionCookies(reply, request, { idToken: result.idToken, refreshToken: result.refreshToken });
  return reply.status(200).send(result);
}

export async function logoutHandler(request: FastifyRequest, reply: FastifyReply) {
  const token = extractAccessToken(request);
  if (token) {
    try {
      const decoded = await getFirebaseAuth().verifyIdToken(token);
      if (decoded?.uid) {
        await authService.revokeSessionTokens(decoded.uid);
      }
    } catch {
      // Logout sempre limpa cookies da sessão mesmo se o token já estiver expirado
    }
  }

  clearSessionCookies(reply, request);
  return reply.status(200).send({
    success: true,
    message: 'Sessão encerrada com sucesso.',
  });
}

export async function exportMyDataHandler(request: FastifyRequest, reply: FastifyReply) {
  const baseUrl = getBaseUrl(request);
  const data = await authService.exportUserData(request.user.uid, baseUrl);
  return reply.status(200).send({ success: true, data });
}

export async function deleteMyAccountHandler(request: FastifyRequest, reply: FastifyReply) {
  const result = await authService.deleteAccount(request.user.uid);
  clearSessionCookies(reply, request);
  return reply.status(200).send({
    success: true,
    message: 'Conta e dados pessoais excluídos permanentemente conforme Art. 18, VI da LGPD.',
    ...result,
  });
}

export async function getMyConsentHandler(request: FastifyRequest, reply: FastifyReply) {
  const consent = await authService.getConsent(request.user.uid);
  return reply.status(200).send(consent);
}

export async function updateMyConsentHandler(request: FastifyRequest, reply: FastifyReply) {
  const bodyValidation = updateLgpdConsentSchema.safeParse(request.body ?? {});

  if (!bodyValidation.success) {
    const error = AppError.badRequest(
      'Dados de consentimento inválidos.',
      ErrorCode.VALIDATION_ERROR,
      bodyValidation.error.format()
    );
    return reply.status(400).send(error.toJSON());
  }

  const baseUrl = getBaseUrl(request);
  const result = await authService.updateConsent(request.user.uid, bodyValidation.data);
  return reply.status(200).send({
    lgpdConsent: result.lgpdConsent,
    profile: authService.normalizeUserProfile(result.profile, baseUrl),
  });
}
