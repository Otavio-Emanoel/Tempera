import { describe, it, expect } from 'vitest';
import { AppError } from './AppError.js';
import { ErrorCode, ErrorNumericCode } from './errorCodes.js';

describe('AppError & ErrorCodes', () => {
  it('deve criar uma instância de AppError com status, code e numericCode corretos', () => {
    const error = new AppError(401, ErrorCode.AUTH_INVALID_CREDENTIALS, 'Credenciais inválidas');

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(401);
    expect(error.code).toBe(ErrorCode.AUTH_INVALID_CREDENTIALS);
    expect(error.numericCode).toBe(ErrorNumericCode[ErrorCode.AUTH_INVALID_CREDENTIALS]);
    expect(error.message).toBe('Credenciais inválidas');
  });

  it('deve serializar corretamente para JSON no formato esperado pela API', () => {
    const error = AppError.badRequest('Dados inválidos', ErrorCode.VALIDATION_ERROR, { field: 'email' });
    const json = error.toJSON();

    expect(json.statusCode).toBe(400);
    expect(json.code).toBe(ErrorCode.VALIDATION_ERROR);
    expect(json.numericCode).toBe(40001);
    expect(json.error).toBe('Bad Request');
    expect(json.message).toBe('Dados inválidos');
    expect(json.details).toEqual({ field: 'email' });
    expect(json.timestamp).toBeDefined();
  });

  it('deve instanciar helpers estáticos corretamente', () => {
    const unauth = AppError.unauthorized('Token expirado', ErrorCode.AUTH_TOKEN_EXPIRED);
    expect(unauth.statusCode).toBe(401);
    expect(unauth.code).toBe(ErrorCode.AUTH_TOKEN_EXPIRED);

    const forb = AppError.forbidden('Requer admin');
    expect(forb.statusCode).toBe(403);
    expect(forb.code).toBe(ErrorCode.AUTH_FORBIDDEN_ADMIN);

    const notFound = AppError.notFound('Receita não encontrada', ErrorCode.RECIPE_NOT_FOUND);
    expect(notFound.statusCode).toBe(404);
    expect(notFound.code).toBe(ErrorCode.RECIPE_NOT_FOUND);

    const conflict = AppError.conflict('E-mail em uso');
    expect(conflict.statusCode).toBe(409);
    expect(conflict.code).toBe(ErrorCode.AUTH_EMAIL_ALREADY_IN_USE);
  });
});
