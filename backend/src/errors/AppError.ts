import { ErrorCode, ErrorNumericCode } from './errorCodes.js';

export interface AppErrorJSON {
  statusCode: number;
  code: ErrorCode;
  numericCode: number;
  error: string;
  message: string;
  details?: unknown;
  timestamp: string;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly numericCode: number;
  public readonly details?: unknown;

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.numericCode = ErrorNumericCode[code] || statusCode * 100;
    this.details = details;

    // Mantém o stack trace apropriado no V8
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON(): AppErrorJSON {
    return {
      statusCode: this.statusCode,
      code: this.code,
      numericCode: this.numericCode,
      error: this.getHttpErrorName(this.statusCode),
      message: this.message,
      ...(this.details !== undefined && { details: this.details }),
      timestamp: new Date().toISOString(),
    };
  }

  private getHttpErrorName(status: number): string {
    switch (status) {
      case 400: return 'Bad Request';
      case 401: return 'Unauthorized';
      case 403: return 'Forbidden';
      case 404: return 'Not Found';
      case 409: return 'Conflict';
      case 422: return 'Unprocessable Entity';
      case 429: return 'Too Many Requests';
      case 503: return 'Service Unavailable';
      default: return 'Internal Server Error';
    }
  }

  // Helpers de fábrica para instâncias comuns
  static badRequest(message: string, code: ErrorCode = ErrorCode.BAD_REQUEST, details?: unknown): AppError {
    return new AppError(400, code, message, details);
  }

  static unauthorized(message: string, code: ErrorCode = ErrorCode.AUTH_UNAUTHORIZED): AppError {
    return new AppError(401, code, message);
  }

  static forbidden(message: string, code: ErrorCode = ErrorCode.AUTH_FORBIDDEN_ADMIN): AppError {
    return new AppError(403, code, message);
  }

  static notFound(message: string, code: ErrorCode = ErrorCode.NOT_FOUND): AppError {
    return new AppError(404, code, message);
  }

  static conflict(message: string, code: ErrorCode = ErrorCode.AUTH_EMAIL_ALREADY_IN_USE): AppError {
    return new AppError(409, code, message);
  }

  static rateLimit(message: string): AppError {
    return new AppError(429, ErrorCode.RATE_LIMIT_EXCEEDED, message);
  }

  static internal(message: string = 'Erro interno do servidor'): AppError {
    return new AppError(500, ErrorCode.INTERNAL_SERVER_ERROR, message);
  }
}
