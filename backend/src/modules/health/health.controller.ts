import type { FastifyReply, FastifyRequest } from 'fastify';

export async function healthCheckHandler(_request: FastifyRequest, reply: FastifyReply) {
  return reply.status(200).send({
    status: 'ok',
    message: 'API Tempera operando com sucesso!',
    timestamp: new Date().toISOString(),
  });
}
