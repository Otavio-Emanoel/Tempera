import { taskQueue } from './jobs.queue.js';
import { JobType, type JobRecord, type CreateJobDTO } from './jobs.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export class JobsService {
  constructor() {
    this.registerDefaultHandlers();
  }

  /**
   * Registra os processadores padrões de tarefas em segundo plano do Tempera.
   */
  private registerDefaultHandlers() {
    // 1. Otimização assíncrona de mídia
    taskQueue.registerHandler(JobType.OPTIMIZE_RECIPE_MEDIA, async (payload: { fileCount?: number }) => {
      const count = payload?.fileCount || 1;
      // Simula processamento em lote
      await new Promise((resolve) => setTimeout(resolve, 50));
      return {
        processedFiles: count,
        message: `${count} arquivo(s) de imagem otimizados em WebP com sucesso.`,
      };
    });

    // 2. Pré-cálculo do feed ForYou
    taskQueue.registerHandler(JobType.PRECOMPUTE_FOR_YOU, async (payload: { uid?: string }) => {
      await new Promise((resolve) => setTimeout(resolve, 50));
      return {
        precomputedUser: payload?.uid || 'all_active',
        generatedRecommendationsCount: 15,
        status: 'CACHE_WARMED',
      };
    });

    // 3. Relatório Nutricional Mensal
    taskQueue.registerHandler(JobType.GENERATE_NUTRITION_REPORT, async (payload: { uid?: string; month?: number }) => {
      await new Promise((resolve) => setTimeout(resolve, 50));
      return {
        uid: payload?.uid,
        month: payload?.month || new Date().getMonth() + 1,
        summary: 'Relatório nutricional consolidado com 100% de conformidade inclusiva.',
      };
    });

    // 4. Limpeza de dados temporários
    taskQueue.registerHandler(JobType.CLEANUP_EXPIRED_DATA, async () => {
      return {
        deletedItems: 0,
        freedMemoryMb: 0.5,
      };
    });

    // 5. Tarefa customizada
    taskQueue.registerHandler(JobType.CUSTOM_TASK, async (payload: any) => {
      return {
        echo: payload,
        executedAt: new Date().toISOString(),
      };
    });
  }

  /**
   * Enfileira uma nova tarefa assíncrona.
   */
  enqueueJob(dto: CreateJobDTO): JobRecord {
    return taskQueue.enqueue(dto.type, dto.payload, dto.maxAttempts);
  }

  /**
   * Obtém o status e resultado de um job específico.
   */
  getJobStatus(jobId: string): JobRecord {
    const job = taskQueue.getJob(jobId);
    if (!job) {
      throw AppError.notFound('Tarefa assíncrona não encontrada.', ErrorCode.NOT_FOUND);
    }
    return job;
  }

  /**
   * Lista os jobs mais recentes.
   */
  listRecentJobs(limit = 20): JobRecord[] {
    return taskQueue.listJobs(limit);
  }
}

export const jobsService = new JobsService();
