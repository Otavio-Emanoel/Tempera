import { randomUUID } from 'node:crypto';
import { JobStatus, type JobRecord } from './jobs.schema.js';
import { metricsCollector } from '../metrics/metrics.collector.js';

export type JobHandler<TPayload = any, TResult = any> = (payload: TPayload) => Promise<TResult>;

export class TaskQueue {
  private handlers = new Map<string, JobHandler>();
  private jobs = new Map<string, JobRecord>();
  private queue: string[] = [];
  private activeWorkers = 0;
  private maxConcurrency: number;

  constructor(maxConcurrency = 3) {
    this.maxConcurrency = maxConcurrency;
  }

  /**
   * Registra um processador (handler) para um tipo específico de tarefa.
   */
  registerHandler<TPayload = any, TResult = any>(type: string, handler: JobHandler<TPayload, TResult>) {
    this.handlers.set(type, handler);
  }

  /**
   * Enfileira uma nova tarefa assíncrona vinculada a um usuário.
   */
  enqueue<TPayload = any, TResult = any>(
    type: string,
    payload: TPayload,
    userId = 'anonymous',
    maxAttempts = 3
  ): JobRecord<TPayload, TResult> {
    const id = randomUUID();
    const now = new Date().toISOString();

    const job: JobRecord<TPayload, TResult> = {
      id,
      userId,
      type,
      status: JobStatus.PENDING,
      payload,
      result: null,
      error: null,
      attempts: 0,
      maxAttempts,
      createdAt: now,
      startedAt: null,
      completedAt: null,
      durationMs: null,
    };

    this.jobs.set(id, job);
    this.queue.push(id);

    // Disparar processamento em background (non-blocking)
    queueMicrotask(() => this.processNext());

    return job;
  }

  /**
   * Retorna os detalhes e status atual de um job.
   */
  getJob(id: string): JobRecord | undefined {
    return this.jobs.get(id);
  }

  /**
   * Lista os jobs filtrados por usuário (ou todos se userId for omitido).
   */
  listJobs(userId?: string, limit = 20): JobRecord[] {
    let all = Array.from(this.jobs.values());
    if (userId) {
      all = all.filter((j) => j.userId === userId);
    }
    return all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, limit);
  }

  /**
   * Processa a próxima tarefa da fila respeitando o limite de concorrência.
   */
  private async processNext() {
    if (this.activeWorkers >= this.maxConcurrency || this.queue.length === 0) {
      return;
    }

    const jobId = this.queue.shift();
    if (!jobId) return;

    const job = this.jobs.get(jobId);
    if (!job) return;

    const handler = this.handlers.get(job.type);
    if (!handler) {
      job.status = JobStatus.FAILED;
      job.error = `Nenhum processador registrado para o tipo de tarefa: "${job.type}".`;
      job.completedAt = new Date().toISOString();
      return;
    }

    this.activeWorkers++;
    job.status = JobStatus.PROCESSING;
    job.startedAt = new Date().toISOString();
    job.attempts++;

    const startTime = Date.now();

    try {
      const result = await handler(job.payload);
      const durationMs = Date.now() - startTime;

      job.status = JobStatus.COMPLETED;
      job.result = result;
      job.completedAt = new Date().toISOString();
      job.durationMs = durationMs;

      metricsCollector.recordJobExecution(job.type, 'completed', durationMs);
    } catch (err: any) {
      const durationMs = Date.now() - startTime;
      job.durationMs = durationMs;
      const errorMessage = err instanceof Error ? err.message : String(err);

      if (job.attempts < job.maxAttempts) {
        // Reenfileirar com Backoff Exponencial
        job.status = JobStatus.PENDING;
        job.error = `Tentativa ${job.attempts}/${job.maxAttempts} falhou: ${errorMessage}`;
        const backoffMs = Math.min(Math.pow(2, job.attempts) * 200, 5000);

        setTimeout(() => {
          this.queue.push(job.id);
          this.processNext();
        }, backoffMs);
      } else {
        job.status = JobStatus.FAILED;
        job.error = `Todas as ${job.maxAttempts} tentativas falharam: ${errorMessage}`;
        job.completedAt = new Date().toISOString();
        metricsCollector.recordJobExecution(job.type, 'failed', durationMs);
      }
    } finally {
      this.activeWorkers--;
      // Continuar drenando a fila se houver mais itens
      this.processNext();
    }
  }

  /**
   * Reseta a fila e o registro de jobs (usado em testes unitários).
   */
  clear() {
    this.jobs.clear();
    this.queue = [];
    this.activeWorkers = 0;
  }
}

export const taskQueue = new TaskQueue();
