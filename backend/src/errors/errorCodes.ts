/**
 * Catálogo centralizado de códigos de erro semânticos da API Tempera.
 * Esses códigos são enviados na resposta JSON para que os clientes (Mobile/Web)
 * possam traduzir via i18n e tomar ações programáticas.
 */
export enum ErrorCode {
  // Autenticação & Autorização (401xx, 403xx)
  AUTH_UNAUTHORIZED = 'AUTH_UNAUTHORIZED',
  AUTH_INVALID_CREDENTIALS = 'AUTH_INVALID_CREDENTIALS',
  AUTH_TOKEN_EXPIRED = 'AUTH_TOKEN_EXPIRED',
  AUTH_TOKEN_INVALID = 'AUTH_TOKEN_INVALID',
  AUTH_TOKEN_MISSING = 'AUTH_TOKEN_MISSING',
  AUTH_FORBIDDEN_ADMIN = 'AUTH_FORBIDDEN_ADMIN',
  AUTH_EMAIL_ALREADY_IN_USE = 'AUTH_EMAIL_ALREADY_IN_USE',
  AUTH_USER_NOT_FOUND = 'AUTH_USER_NOT_FOUND',
  AUTH_SERVICE_UNCONFIGURED = 'AUTH_SERVICE_UNCONFIGURED',

  // Validação de Dados & Moderação (400xx)
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  BAD_REQUEST = 'BAD_REQUEST',
  CONTENT_MODERATION_BLOCKED = 'CONTENT_MODERATION_BLOCKED',

  // Rate Limiting (429xx)
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',

  // Recursos não encontrados (404xx)
  NOT_FOUND = 'NOT_FOUND',
  RECIPE_NOT_FOUND = 'RECIPE_NOT_FOUND',
  USER_PROFILE_NOT_FOUND = 'USER_PROFILE_NOT_FOUND',

  // Serviços de Inteligência Artificial (503xx)
  AI_SERVICE_UNAVAILABLE = 'AI_SERVICE_UNAVAILABLE',

  // Erros Internos / Terceiros (500xx)
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
  FIREBASE_ERROR = 'FIREBASE_ERROR',
}

/**
 * Códigos numéricos auxiliares correspondentes a cada código semântico.
 */
export const ErrorNumericCode: Record<ErrorCode, number> = {
  [ErrorCode.AUTH_UNAUTHORIZED]: 40100,
  [ErrorCode.AUTH_INVALID_CREDENTIALS]: 40101,
  [ErrorCode.AUTH_TOKEN_EXPIRED]: 40102,
  [ErrorCode.AUTH_TOKEN_INVALID]: 40103,
  [ErrorCode.AUTH_TOKEN_MISSING]: 40104,
  [ErrorCode.AUTH_FORBIDDEN_ADMIN]: 40301,
  [ErrorCode.AUTH_EMAIL_ALREADY_IN_USE]: 40901,
  [ErrorCode.AUTH_USER_NOT_FOUND]: 40401,
  [ErrorCode.AUTH_SERVICE_UNCONFIGURED]: 50301,
  [ErrorCode.VALIDATION_ERROR]: 40001,
  [ErrorCode.BAD_REQUEST]: 40000,
  [ErrorCode.CONTENT_MODERATION_BLOCKED]: 40020,
  [ErrorCode.RATE_LIMIT_EXCEEDED]: 42901,
  [ErrorCode.NOT_FOUND]: 40400,
  [ErrorCode.RECIPE_NOT_FOUND]: 40410,
  [ErrorCode.USER_PROFILE_NOT_FOUND]: 40402,
  [ErrorCode.AI_SERVICE_UNAVAILABLE]: 50310,
  [ErrorCode.INTERNAL_SERVER_ERROR]: 50000,
  [ErrorCode.FIREBASE_ERROR]: 50201,
};
