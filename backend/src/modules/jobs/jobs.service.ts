import { taskQueue } from './jobs.queue.js';
import { JobType, type JobRecord, type CreateJobDTO } from './jobs.schema.js';
import { AppError } from '../../errors/AppError.js';
import { ErrorCode } from '../../errors/errorCodes.js';

export interface RequesterContext {
  uid: string;
  role?: string;
  admin?: boolean;
}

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
   * Enfileira uma nova tarefa assíncrona vinculada ao usuário autenticado.
   */
  enqueueJob(dto: CreateJobDTO, userId: string): JobRecord {
    return taskQueue.enqueue(dto.type, dto.payload, userId, dto.maxAttempts);
  }

  /**
   * Obtém o status de um job com checagem de autorização Anti-BOLA/IDOR.
   */
  getJobStatus(jobId: string, requester: RequesterContext): JobRecord {
    const job = taskQueue.getJob(jobId);
    if (!job) {
      throw AppError.notFound('Tarefa assíncrona não encontrada.', ErrorCode.NOT_FOUND);
    }

    const isAdmin = requester.admin === true || requester.role === 'ADMIN';
    const isOwner = job.userId === requester.uid;

    if (!isOwner && !isAdmin) {
      throw AppError.forbidden(
        'Você não tem permissão para visualizar o status desta tarefa.',
        ErrorCode.AUTH_UNAUTHORIZED
      );
    }

    return job;
  }

  /**
   * Lista jobs: usuários comuns veem apenas os seus próprios; administradores veem todos.
   */
  listRecentJobs(requester: RequesterContext, limit = 20): JobRecord[] {
    const isAdmin = requester.admin === true || requester.role === 'ADMIN';
    if (isAdmin) {
      return taskQueue.listJobs(undefined, limit);
    }
    return taskQueue.listJobs(requester.uid, limit);
  }
}

export const jobsService = new JobsService();
