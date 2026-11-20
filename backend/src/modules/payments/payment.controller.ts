import type { FastifyRequest, FastifyReply } from 'fastify';
import { paymentService } from './payment.service.js';
import { createPixChargeSchema, mockApprovePaymentSchema } from './payment.schema.js';

export async function getPlansHandler(_request: FastifyRequest, reply: FastifyReply) {
  const plans = paymentService.getAvailablePlans();
  return reply.send({ plans });
}

export async function getSubscriptionStatusHandler(request: FastifyRequest, reply: FastifyReply) {
  const status = await paymentService.getSubscriptionStatus(request.user.uid);
  return reply.send(status);
}

export async function createPixChargeHandler(request: FastifyRequest, reply: FastifyReply) {
  const body = createPixChargeSchema.parse(request.body);
  const charge = body.cpfCnpj
    ? await paymentService.createPixCharge(request.user.uid, body.planId, { cpfCnpj: body.cpfCnpj })
    : await paymentService.createPixCharge(request.user.uid, body.planId);
  return reply.status(201).send(charge);
}

export async function getPaymentStatusHandler(request: FastifyRequest, reply: FastifyReply) {
  const { paymentId } = request.params as { paymentId: string };
  const status = await paymentService.getPaymentStatus(request.user.uid, paymentId);
  return reply.send(status);
}

export async function rewardedAdUnlockHandler(request: FastifyRequest, reply: FastifyReply) {
  const result = await paymentService.grantRewardedAdBonus(request.user.uid);
  return reply.send({
    message: '🎉 Parabéns! Você desbloqueou +1 receita mágica com a IA hoje.',
    ...result,
  });
}

export async function webhookHandler(request: FastifyRequest, reply: FastifyReply) {
  const response = await paymentService.processWebhook(
    request.body,
    request.headers as Record<string, string | string[] | undefined>
  );
  return reply.send(response);
}

export async function mockApprovePaymentHandler(request: FastifyRequest, reply: FastifyReply) {
  const body = mockApprovePaymentSchema.parse(request.body);
  const result = await paymentService.mockApprovePayment(body.paymentId);
  return reply.send({
    message: '⚡ Pagamento Sandbox aprovado instantaneamente com sucesso!',
    ...result,
  });
}
