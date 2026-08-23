import { describe, it, expect, beforeEach } from 'vitest';
import { TaskQueue } from './jobs.queue.js';
import { JobStatus, JobType } from './jobs.schema.js';
import { JobsService } from './jobs.service.js';
import { AppError } from '../../errors/AppError.js';

describe('TaskQueue & JobsService (Fila de Tarefas Assíncronas & Anti-BOLA)', () => {
  let queue: TaskQueue;

  beforeEach(() => {
    queue = new TaskQueue(2); // Concorrência máxima 2
  });

  it('deve processar um job com sucesso e gravar o userId', async () => {
    queue.registerHandler('TEST_SUCCESS', async (payload: { message: string }) => {
      return { received: payload.message, uppercase: payload.message.toUpperCase() };
    });

    const job = queue.enqueue('TEST_SUCCESS', { message: 'tempera' }, 'user-maria');
    expect(job.status).toBe(JobStatus.PENDING);
    expect(job.userId).toBe('user-maria');
    expect(job.id).toBeDefined();

    // Aguardar execução assíncrona
    await new Promise((resolve) => setTimeout(resolve, 50));

    const completedJob = queue.getJob(job.id);
    expect(completedJob?.status).toBe(JobStatus.COMPLETED);
    expect(completedJob?.result).toEqual({ received: 'tempera', uppercase: 'TEMPERA' });
    expect(completedJob?.attempts).toBe(1);
  });

  it('deve falhar se não houver handler registrado para o tipo', async () => {
    const job = queue.enqueue('UNKNOWN_TYPE', {}, 'u1');

    await new Promise((resolve) => setTimeout(resolve, 20));

    const failedJob = queue.getJob(job.id);
    expect(failedJob?.status).toBe(JobStatus.FAILED);
    expect(failedJob?.error).toContain('Nenhum processador registrado');
  });

  it('deve tentar novamente (retries) e marcar como FAILED se esgotar as tentativas', async () => {
    let attemptCount = 0;
    queue.registerHandler('TEST_RETRY', async () => {
      attemptCount++;
      throw new Error('Falha simulada');
    });

    const job = queue.enqueue('TEST_RETRY', {}, 'u1', 2); // 2 tentativas

    // Aguardar retentativas com backoff
    await new Promise((resolve) => setTimeout(resolve, 600));

    const failedJob = queue.getJob(job.id);
    expect(failedJob?.status).toBe(JobStatus.FAILED);
    expect(failedJob?.attempts).toBe(2);
    expect(failedJob?.error).toContain('Todas as 2 tentativas falharam');
    expect(attemptCount).toBe(2);
  });

  describe('JobsService - Isolamento de Dados e Anti-BOLA', () => {
    let jobsService: JobsService;
    const userMaria = { uid: 'user-maria', role: 'USER' };
    const userJoao = { uid: 'user-joao', role: 'USER' };
    const adminUser = { uid: 'user-admin', role: 'ADMIN', admin: true };

    beforeEach(() => {
      jobsService = new JobsService();
    });

    it('deve permitir que Maria consulte sua própria tarefa', async () => {
      const job = jobsService.enqueueJob(
        { type: JobType.OPTIMIZE_RECIPE_MEDIA, payload: { fileCount: 2 } },
        userMaria.uid
      );

      const status = jobsService.getJobStatus(job.id, userMaria);
      expect(status.id).toBe(job.id);
      expect(status.userId).toBe(userMaria.uid);
    });

    it('deve bloquear com 403 Forbidden quando João tenta consultar a tarefa de Maria (Anti-BOLA/IDOR)', () => {
      const job = jobsService.enqueueJob(
        { type: JobType.GENERATE_NUTRITION_REPORT, payload: {} },
        userMaria.uid
      );

      expect(() => jobsService.getJobStatus(job.id, userJoao)).toThrow(AppError);
      try {
        jobsService.getJobStatus(job.id, userJoao);
      } catch (err: any) {
        expect(err.statusCode).toBe(403);
        expect(err.message).toContain('permissão');
      }
    });

    it('deve permitir que o Administrador consulte a tarefa de qualquer usuário', () => {
      const job = jobsService.enqueueJob(
        { type: JobType.PRECOMPUTE_FOR_YOU, payload: {} },
        userMaria.uid
      );

      const status = jobsService.getJobStatus(job.id, adminUser);
      expect(status.id).toBe(job.id);
      expect(status.userId).toBe(userMaria.uid);
    });

    it('deve filtrar a listagem: usuário comum vê apenas seus jobs; Admin vê todos', () => {
      jobsService.enqueueJob({ type: JobType.CUSTOM_TASK, payload: { user: 'maria' } }, userMaria.uid);
      jobsService.enqueueJob({ type: JobType.CUSTOM_TASK, payload: { user: 'joao' } }, userJoao.uid);

      const mariaJobs = jobsService.listRecentJobs(userMaria);
      expect(mariaJobs.every((j) => j.userId === userMaria.uid)).toBe(true);

      const joaoJobs = jobsService.listRecentJobs(userJoao);
      expect(joaoJobs.every((j) => j.userId === userJoao.uid)).toBe(true);

      const adminJobs = jobsService.listRecentJobs(adminUser);
      const userIds = adminJobs.map((j) => j.userId);
      expect(userIds).toContain(userMaria.uid);
      expect(userIds).toContain(userJoao.uid);
    });
  });
});
