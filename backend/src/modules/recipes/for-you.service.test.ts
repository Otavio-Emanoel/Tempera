import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ForYouService } from './for-you.service.js';
import { CulinaryLiteracyLevel, UserRole, type UserProfile } from '../auth/auth.schema.js';
import * as firebaseConfig from '../../config/firebase.js';

vi.mock('../../config/firebase.js', () => ({
  getDb: vi.fn(),
}));

describe('ForYouService (Motor de Recomendação Contextual)', () => {
  let forYouService: ForYouService;

  const mockRecipes = [
    {
      id: 'r-breakfast',
      title: 'Panqueca de Aveia',
      description: 'Panqueca saudável',
      ingredients: [{ name: 'Aveia', quantity: '1 xícara' }, { name: 'Ovos', quantity: '2' }],
      steps: [{ order: 0, instruction: 'Misture e asse' }],
      tags: ['cafe-da-manha', 'rapido'],
      allergens: [],
      textureTags: ['macio'],
      difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
      estimatedTimeMinutes: 15,
      isOfficial: true,
      authorName: 'Tempera Oficial',
      createdBy: 'admin',
      createdAt: '2026-08-01T00:00:00Z',
      updatedAt: '2026-08-01T00:00:00Z',
    },
    {
      id: 'r-lunch',
      title: 'Frango Grelhado com Legumes',
      description: 'Almoço proteico',
      ingredients: [{ name: 'Peito de Frango', quantity: '300g' }, { name: 'Brócolis', quantity: '100g' }],
      steps: [{ order: 0, instruction: 'Grelhe o frango' }],
      tags: ['almoco', 'proteico'],
      allergens: [],
      textureTags: ['firme'],
      difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
      estimatedTimeMinutes: 25,
      videoUrl: 'https://storage.tempera.app/videos/frango.mp4',
      isOfficial: true,
      authorName: 'Tempera Oficial',
      createdBy: 'admin',
      createdAt: '2026-08-01T00:00:00Z',
      updatedAt: '2026-08-01T00:00:00Z',
    },
    {
      id: 'r-peanut',
      title: 'Pasta de Amendoim Caseira',
      description: 'Com amendoim puro',
      ingredients: [{ name: 'Amendoim', quantity: '500g' }],
      steps: [{ order: 0, instruction: 'Processe o amendoim' }],
      tags: ['snack', 'lanche'],
      allergens: ['amendoim'],
      textureTags: ['pastoso'],
      difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
      estimatedTimeMinutes: 10,
      isOfficial: false,
      authorName: 'Comunidade',
      createdBy: 'user-1',
      createdAt: '2026-08-01T00:00:00Z',
      updatedAt: '2026-08-01T00:00:00Z',
    },
  ];

  const mockUser: UserProfile = {
    uid: 'u-123',
    email: 'test@tempera.com.br',
    displayName: 'Chef Teste',
    photoURL: null,
    birthDate: null,
    role: UserRole.USER,
    culinaryLiteracyLevel: CulinaryLiteracyLevel.BEGINNER,
    diseases: [],
    diets: [],
    dietaryRestrictions: ['amendoim'], // Alergia a amendoim!
    textureAversions: [],
    preferredCookingTime: '15min',
    favoriteIngredients: ['Frango'], // Adora frango!
    completedRecipesCount: 5,
    achievements: [],
    accessibilitySettings: {
      voiceControlEnabled: false,
      gestureControlEnabled: false,
      highContrastMode: false,
      largeFont: false,
    },
    createdAt: '2026-08-01T00:00:00Z',
    updatedAt: '2026-08-01T00:00:00Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    forYouService = new ForYouService();

    const mockCollection = {
      limit: vi.fn().mockReturnValue({
        get: vi.fn().mockResolvedValue({
          docs: mockRecipes.map((r) => ({ data: () => r })),
        }),
      }),
    };

    vi.mocked(firebaseConfig.getDb).mockReturnValue({
      collection: vi.fn().mockReturnValue(mockCollection),
    } as any);
  });

  describe('getTimeContext', () => {
    it('deve identificar café da manhã entre 05h e 10h', () => {
      const context = forYouService.getTimeContext(8);
      expect(context.period).toBe('breakfast');
      expect(context.targetTags).toContain('cafe-da-manha');
    });

    it('deve identificar almoço entre 11h e 14h', () => {
      const context = forYouService.getTimeContext(12);
      expect(context.period).toBe('lunch');
      expect(context.targetTags).toContain('almoco');
    });

    it('deve identificar lanche da tarde entre 15h e 17h', () => {
      const context = forYouService.getTimeContext(16);
      expect(context.period).toBe('snack');
      expect(context.targetTags).toContain('lanche');
    });

    it('deve identificar jantar a partir das 18h', () => {
      const context = forYouService.getTimeContext(20);
      expect(context.period).toBe('dinner');
      expect(context.targetTags).toContain('jantar');
    });
  });

  describe('getForYouFeed', () => {
    it('deve excluir 100% de receitas com alérgenos do usuário', async () => {
      const feed = await forYouService.getForYouFeed({ limit: 10, clientHour: 12 }, mockUser);

      // Receita com amendoim NUNCA pode estar no feed
      const hasPeanut = feed.items.some((r) => r.id === 'r-peanut');
      expect(hasPeanut).toBe(false);
    });

    it('deve priorizar a receita de almoço com frango ao meio-dia', async () => {
      const feed = await forYouService.getForYouFeed({ limit: 10, clientHour: 12 }, mockUser);

      expect(feed.items.length).toBeGreaterThan(0);
      expect(feed.items[0].id).toBe('r-lunch');
      expect(feed.items[0].matchScore).toBeGreaterThan(feed.items[1]?.matchScore || 0);
      expect(feed.timePeriod).toBe('lunch');
    });

    it('deve priorizar a receita de café da manhã às 08h da manhã', async () => {
      // Usuário sem preferência de frango para testar puramente o horário
      const breakfastUser = { ...mockUser, favoriteIngredients: [] };
      const feed = await forYouService.getForYouFeed({ limit: 10, clientHour: 8 }, breakfastUser);

      expect(feed.items[0].id).toBe('r-breakfast');
      expect(feed.timePeriod).toBe('breakfast');
    });
  });
});
