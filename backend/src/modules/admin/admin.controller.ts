import type { FastifyRequest, FastifyReply } from 'fastify';
import { adminService } from './admin.service.js';
import { updateUserRoleSchema } from './admin.schema.js';

export async function listUsersHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const users = await adminService.listUsers();
    return reply.status(200).send({
      total: users.length,
      users,
    });
  } catch (error) {
    request.log.error(error);
    return reply.status(500).send({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Falha ao listar usuários.',
    });
  }
}

export async function updateUserRoleHandler(request: FastifyRequest<{ Params: { uid: string } }>, reply: FastifyReply) {
  try {
    const { uid } = request.params;
    const bodyValidation = updateUserRoleSchema.safeParse(request.body);

    if (!bodyValidation.success) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Dados de alteração de role inválidos.',
        details: bodyValidation.error.format(),
      });
    }

    const updatedUser = await adminService.setUserRole(uid, bodyValidation.data);
    return reply.status(200).send(updatedUser);
  } catch (error: unknown) {
    request.log.error(error);
    const errorMessage = error instanceof Error ? error.message : 'Falha ao alterar a role do usuário.';
    return reply.status(400).send({
      statusCode: 400,
      error: 'Bad Request',
      message: errorMessage,
    });
  }
}
