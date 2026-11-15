import type { SystemMetrics, UserProfile } from '../../types/api';

/**
 * Métricas de fallback exibidas quando o backend Fastify está indisponível.
 */
export const MOCK_ADMIN_METRICS: SystemMetrics = {
  server: {
    uptimeSeconds: 14280,
    nodeEnv: 'development',
    heapUsedMB: 78.4,
    heapTotalMB: 128.0,
    rssMB: 164.2,
  },
  security: {
    blockedIpCount: 12,
    rateLimitHits: 47,
    suspiciousRequestsBlocked: 5,
  },
  httpLatencyPercentilesMs: {
    p50: 14.2,
    p95: 38.6,
    p99: 82.1,
  },
  aiEngine: {
    totalCalls: 342,
    successRate: 99.4,
    averageResponseTimeMs: 412,
  },
};

/**
 * Usuários de demonstração carregados quando a API administrativa está offline.
 */
export const MOCK_ADMIN_USERS: UserProfile[] = [
  {
    uid: 'u_admin',
    email: 'admin@tempera.app',
    displayName: 'Otávio (Admin)',
    role: 'ADMIN',
    culinaryLiteracyLevel: 'ADVANCED',
    diseases: [],
    diets: [],
    dietaryRestrictions: [],
    textureAversions: [],
    preferredCookingTime: '20min',
    defaultPortions: 2,
    favoriteIngredients: [],
    createdAt: '2025-08-01T00:00:00Z',
  },
  {
    uid: 'u_user1',
    email: 'clara.silveira@gmail.com',
    displayName: 'Clara Silveira',
    role: 'USER',
    culinaryLiteracyLevel: 'BEGINNER',
    diseases: [],
    diets: ['Sem Glúten'],
    dietaryRestrictions: ['Glúten'],
    textureAversions: ['Viscoso'],
    preferredCookingTime: '15min',
    defaultPortions: 2,
    favoriteIngredients: ['Frango'],
    createdAt: '2025-08-15T12:00:00Z',
  },
];
