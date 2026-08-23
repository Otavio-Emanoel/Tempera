import { z } from 'zod';

export enum JobStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum JobType {
  OPTIMIZE_RECIPE_MEDIA = 'OPTIMIZE_RECIPE_MEDIA',
  PRECOMPUTE_FOR_YOU = 'PRECOMPUTE_FOR_YOU',
  GENERATE_NUTRITION_REPORT = 'GENERATE_NUTRITION_REPORT',
  CLEANUP_EXPIRED_DATA = 'CLEANUP_EXPIRED_DATA',
  CUSTOM_TASK = 'CUSTOM_TASK',
}

export interface JobRecord<TPayload = any, TResult = any> {
  id: string;
  userId: string; // Autor da tarefa (isolamento por usuário)
  type: JobType | string;
  status: JobStatus;
  payload: TPayload;
  result?: TResult | null;
  error?: string | null;
  attempts: number;
  maxAttempts: number;
  createdAt: string;
  startedAt?: string | null;
  completedAt?: string | null;
  durationMs?: number | null;
}

export const createJobSchema = z.object({
  type: z.nativeEnum(JobType).or(z.string().min(1)),
  payload: z.record(z.any()).optional().default({}),
  maxAttempts: z.number().int().min(1).max(5).optional().default(3),
});

export type CreateJobDTO = z.input<typeof createJobSchema>;
