import { describe, it, expect, vi } from 'vitest';
import { healthCheckHandler } from './health.controller.js';
import type { FastifyReply, FastifyRequest } from 'fastify';

describe('Health Module', () => {
  it('deve retornar status 200 e mensagem de sucesso no health check', async () => {
    const mockRequest = {} as FastifyRequest;
    const sendMock = vi.fn();
    const statusMock = vi.fn().mockReturnValue({ send: sendMock });
    const mockReply = {
      status: statusMock,
    } as unknown as FastifyReply;

    await healthCheckHandler(mockRequest, mockReply);

    expect(statusMock).toHaveBeenCalledWith(200);
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'ok',
        message: 'API Tempera operando com sucesso!',
        timestamp: expect.any(String),
      })
    );
  });
});
