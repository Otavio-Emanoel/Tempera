import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TaskQueue } from './jobs.queue.js';
import { JobStatus, JobType } from './jobs.schema.js';
import { JobsService } from './jobs.service.js';
import { AppError } from '../../errors/AppError.js';

describe('TaskQueue & JobsService (Fila de Tarefas Assíncronas)', () => {
  let queue: TaskQueue;

  beforeEach(() => {
    queue = new TaskQueue(2); // Concorrência máxima 2
  });

  it('deve processar um job com sucesso e atualizar para COMPLETED', async () => {
    queue.registerHandler('TEST_SUCCESS', async (payload: { message: string }) => {
      return { received: payload.message, uppercase: payload.message.toUpperCase() };
    });

    const job = queue.enqueue('TEST_SUCCESS', { message: 'tempera' });
    expect(job.status).toBe(JobStatus.PENDING);
    expect(job.id).toBeDefined();

    // Aguardar execução assíncrona
    await new Promise((resolve) => setTimeout(resolve, 50));

    const completedJob = queue.getJob(job.id);
    expect(completedJob?.status).toBe(JobStatus.COMPLETED);
    expect(completedJob?.result).toEqual({ received: 'tempera', uppercase: 'TEMPERA' });
    expect(completedJob?.durationMs).toBeGreaterThanOrEqual(0);
    expect(completedJob?.attempts).toBe(1);
  });

  it('deve falhar se não houver handler registrado para o tipo', async () => {
    const job = queue.enqueue('UNKNOWN_TYPE', {});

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

    const job = queue.enqueue('TEST_RETRY', {}, 2); // 2 tentativas

    // Aguardar retentativas com backoff
    await new Promise((resolve) => setTimeout(resolve, 600));

    const failedJob = queue.getJob(job.id);
    expect(failedJob?.status).toBe(JobStatus.FAILED);
    expect(failedJob?.attempts).toBe(2);
    expect(failedJob?.error).toContain('Todas as 2 tentativas falharam');
    expect(attemptCount).toBe(2);
  });

  describe('JobsService', () => {
    let jobsService: JobsService;

    beforeEach(() => {
      jobsService = new JobsService();
    });

    it('deve enfileirar tarefas padrões como OPTIMIZE_RECIPE_MEDIA', async () => {
      const job = jobsService.enqueueJob({
        type: JobType.OPTIMIZE_RECIPE_MEDIA,
        payload: { fileCount: 3 },
      });

      expect(job.type).toBe(JobType.OPTIMIZE_RECIPE_MEDIA);
      expect(job.status).toBe(JobStatus.PENDING);

      await new Promise((resolve) => setTimeout(resolve, 100));

      const updatedJob = jobsService.getJobStatus(job.id);
      expect(updatedJob.status).toBe(JobStatus.COMPLETED);
      expect(updatedJob.result?.processedFiles).toBe(3);
    });

    it('deve lançar AppError 404 ao buscar ID inexistente', () => {
      expect(() => jobsService.getJobStatus('non-existent-id')).toThrow(AppError);
    });

    it('deve listar jobs recentes', () => {
      jobsService.enqueueJob({ type: JobType.CUSTOM_TASK, payload: { a: 1 } });
      const list = jobsService.listRecentJobs();
      expect(list.length).toBeGreaterThan(0);
    });
  });
});
