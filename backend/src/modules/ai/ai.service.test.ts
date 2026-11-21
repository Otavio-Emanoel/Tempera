import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AiService } from './ai.service.js';
import * as aiModule from 'ai';
import { CulinaryLiteracyLevel, UserRole, type UserProfile } from '../auth/auth.schema.js';
import { AppError } from '../../errors/AppError.js';

vi.mock('ai', () => ({
  generateObject: vi.fn(),
}));

vi.mock('./ai.provider.js', () => ({
  getAiModel: vi.fn().mockReturnValue('mock-model'),
}));

describe('AiService', () => {
  let aiService: AiService;

  const mockUserProfile: UserProfile = {
    uid: 'user-123',
    email: 'test@tempera.com.br',
    displayName: 'Chef João',
    photoURL: null,
    birthDate: null,
    role: UserRole.USER,
    culinaryLiteracyLevel: CulinaryLiteracyLevel.BEGINNER,
    diseases: ['diabetes'],
    diets: ['vegetariano'],
    dietaryRestrictions: ['gluten'],
    textureAversions: ['viscoso'],
    preferredCookingTime: '20min',
    defaultPortions: 2,
    favoriteIngredients: ['cogumelos'],
    completedRecipesCount: 2,
    achievements: ['FIRST_DISH'],
    accessibilitySettings: {
      voiceControlEnabled: true,
      gestureControlEnabled: false,
      highContrastMode: false,
      largeFont: false,
    },
    createdAt: '',
    updatedAt: '',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    aiService = new AiService();
  });

  describe('generateRecipeFromFridge', () => {
    it('deve gerar uma receita estruturada a partir dos ingredientes e contexto inclusivo do usuário', async () => {
      const mockGeneratedRecipe = {
        title: 'Omelete de Forno com Tomate e Queijo Minas',
        description: 'Receita rápida, sem glúten e vegetariana rica em proteínas.',
        ingredients: [
          { name: 'Ovos', quantity: '3 unidades', isFromFridge: true },
          { name: 'Tomate picado', quantity: '1 unidade', isFromFridge: true },
          { name: 'Queijo minas', quantity: '50g', isFromFridge: true },
          { name: 'Azeite', quantity: '1 colher de chá', isFromFridge: false },
        ],
        steps: [
          { order: 0, instruction: 'Bata os ovos em uma tigela.', estimatedTimeMinutes: 2 },
          { order: 1, instruction: 'Adicione o tomate e o queijo.', estimatedTimeMinutes: 2 },
          { order: 2, instruction: 'Asse na frigideira untada por 8 minutos.', estimatedTimeMinutes: 8 },
        ],
        estimatedTimeMinutes: 12,
        difficultyLevel: 'BEGINNER' as const,
        tags: ['sem-gluten', 'vegetariano', 'rapido'],
        nutrition: {
          calories: '260 kcal',
          carbs: '4g',
          protein: '20g',
          fat: '16g',
          fiber: '1g',
        },
        nanoTip: '💡 O Nano dá a dica: tampe a frigideira para o queijo derreter por igual!',
      };

      vi.mocked(aiModule.generateObject).mockResolvedValue({
        object: mockGeneratedRecipe,
      } as any);

      const result = await aiService.generateRecipeFromFridge(
        {
          ingredients: ['Ovos', 'Tomate', 'Queijo minas'],
          mealType: 'lanche rápido',
          maxTimeMinutes: 15,
        },
        mockUserProfile
      );

      expect(result.title).toBe('Omelete de Forno com Tomate e Queijo Minas');
      expect(result.ingredients).toHaveLength(4);
      expect(result.nutrition.protein).toBe('20g');
      expect(aiModule.generateObject).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'mock-model',
          prompt: expect.stringContaining('diabetes'),
        })
      );
    });

    it('deve bloquear a receita se a IA alucinar ingrediente que viole restrição severa do usuário', async () => {
      const hallucinatedGlutenRecipe = {
        title: 'Torta de Frango com Trigo',
        description: 'Receita deliciosa.',
        ingredients: [
          { name: 'Farinha de trigo com glúten', quantity: '200g', isFromFridge: false },
          { name: 'Ovos', quantity: '2 unidades', isFromFridge: true },
        ],
        steps: [{ order: 0, instruction: 'Misture tudo e asse.' }],
        estimatedTimeMinutes: 30,
        difficultyLevel: 'BEGINNER' as const,
        tags: ['forno'],
        nutrition: { calories: '300 kcal' },
        nanoTip: 'Bom apetite!',
      };

      vi.mocked(aiModule.generateObject).mockResolvedValue({
        object: hallucinatedGlutenRecipe,
      } as any);

      // O perfil do usuário proíbe 'gluten'
      await expect(
        aiService.generateRecipeFromFridge({ ingredients: ['Ovos'] }, mockUserProfile)
      ).rejects.toThrow(AppError);
    });

    it('deve anexar orientação de segurança de cocção completa quando a receita contiver carne de ave/frango', async () => {
      const chickenRecipe = {
        title: 'Frango Acebolado Simples',
        description: 'Prato rápido proteico.',
        ingredients: [
          { name: 'Filé de frango em tiras', quantity: '300g', isFromFridge: true },
          { name: 'Cebola fatiada', quantity: '1 unidade', isFromFridge: true },
        ],
        steps: [
          { order: 5, instruction: 'Corte o frango e a cebola.' }, // order desalinhado propositalmente
          { order: 9, instruction: 'Passe na frigideira rapidamente.' },
        ],
        estimatedTimeMinutes: 15,
        difficultyLevel: 'BEGINNER' as const,
        tags: ['sem-gluten', 'proteico'],
        nutrition: { calories: '220 kcal' },
        nanoTip: 'Sirva quente!',
      };

      vi.mocked(aiModule.generateObject).mockResolvedValue({
        object: chickenRecipe,
      } as any);

      const userWithoutAllergy = { ...mockUserProfile, dietaryRestrictions: [] };
      const result = await aiService.generateRecipeFromFridge(
        { ingredients: ['Frango', 'Cebola'] },
        userWithoutAllergy
      );

      // Deve reordenar passos sequencialmente (1, 2, 3)
      expect(result.steps[0].order).toBe(1);
      expect(result.steps[1].order).toBe(2);
      // Deve ter injetado verificação de cocção segura de aves
      expect(result.steps.some((s) => s.instruction.includes('Segurança Alimentar'))).toBe(true);
      expect(result.nanoTip).toContain('Dica de Segurança do Nano');
    });

    it('deve lançar AppError 503 se o serviço de IA falhar e allowFallback for falso', async () => {
      vi.mocked(aiModule.generateObject).mockRejectedValue(new Error('Connection refused to Ollama'));

      await expect(
        aiService.generateRecipeFromFridge({ ingredients: ['Ovos'], allowFallback: false }, null)
      ).rejects.toThrow(AppError);
    });

    it('deve gerar receita resiliente de fallback quando o serviço de IA falhar e allowFallback for verdadeiro', async () => {
      vi.mocked(aiModule.generateObject).mockRejectedValue(new Error('Timeout connecting to LLM provider'));

      const result = await aiService.generateRecipeFromFridge(
        { ingredients: ['Abobrinha', 'Tomate'], allowFallback: true },
        mockUserProfile
      );

      expect(result).toBeDefined();
      expect(result.title).toContain('Abobrinha');
      expect(result.steps.length).toBeGreaterThanOrEqual(3);
      expect(result.nanoTip).toContain('contingência');
    });
  });

  describe('substituteIngredient', () => {
    it('deve retornar opções de substituição inclusivas', async () => {
      const mockSubstitution = {
        targetIngredient: 'Creme de leite',
        options: [
          {
            name: 'Leite de coco culinário',
            ratio: '1:1',
            textureImpact: 'Mantém a cremosidade e adiciona aroma leve.',
            preparationTip: 'Use em temperatura ambiente.',
          },
        ],
        nanoAdvice: 'O Nano recomenda adicionar um toque de limão para equilibrar!',
      };

      vi.mocked(aiModule.generateObject).mockResolvedValue({
        object: mockSubstitution,
      } as any);

      const result = await aiService.substituteIngredient(
        {
          targetIngredient: 'Creme de leite',
          reason: 'intolerância à lactose',
          recipeContext: 'molho branco',
        },
        mockUserProfile
      );

      expect(result.targetIngredient).toBe('Creme de leite');
      expect(result.options).toHaveLength(1);
      expect(result.options[0].name).toBe('Leite de coco culinário');
    });

    it('deve identificar o ingrediente da receita a partir de frase falada ("Ei Chef Nano") e acionar fallback resiliente quando a IA falhar', async () => {
      vi.mocked(aiModule.generateObject).mockRejectedValue(new Error('Ollama offline'));

      const result = await aiService.substituteIngredient(
        {
          targetIngredient: 'Ei Chef Nano quero trocar o leite integral dessa receita',
          reason: 'intolerância à lactose',
          recipeContext: 'Bolo de Cenoura Fofinho',
          recipeIngredients: [
            { name: 'Cenoura média picada', quantity: '2 unidades' },
            { name: 'Leite integral', quantity: '1 xícara' },
            { name: 'Farinha de trigo', quantity: '2 xícaras' },
          ],
          allowFallback: true,
        },
        mockUserProfile
      );

      expect(result.targetIngredient).toBe('Leite integral');
      expect(result.foundInRecipe).toBe(true);
      expect(result.options.length).toBeGreaterThanOrEqual(2);
      expect(result.options[0].name).toContain('Leite');
      expect(result.nanoAdvice).toContain('Bolo de Cenoura Fofinho');
      expect(result.spokenSummary).toContain('Leite integral');
    });

    it('não deve substituir ingrediente inexistente na receita (ex: linguiça em bolo de cenoura)', async () => {
      const result = await aiService.substituteIngredient(
        {
          targetIngredient: 'não tenho linguiça',
          reason: 'não tenho em casa',
          recipeContext: 'Bolo de Cenoura Fofinho',
          recipeIngredients: [
            { name: 'Cenoura média ralada', quantity: '3 unidades' },
            { name: 'Ovos caipiras', quantity: '4 unidades' },
            { name: 'Farinha de trigo', quantity: '2 xícaras' },
            { name: 'Açúcar mascavo', quantity: '1 xícara' },
          ],
          allowFallback: true,
        },
        mockUserProfile
      );

      expect(result.foundInRecipe).toBe(false);
      expect(result.options).toHaveLength(0);
      expect(result.nanoAdvice).toContain('não leva "linguiça"');
      expect(result.spokenSummary).toContain('não leva linguiça');
    });
  });

  describe('getNanoTip', () => {
    it('deve retornar uma dica culinária do Mascote Nano', async () => {
      const mockTip = {
        topic: 'Como cortar cebola sem chorar',
        tip: 'Deixe a cebola na geladeira por 15 minutos antes de cortar e use uma faca bem afiada!',
        safetyWarning: 'Mantenha os dedos curvados como uma garra ao segurar a cebola.',
      };

      vi.mocked(aiModule.generateObject).mockResolvedValue({
        object: mockTip,
      } as any);

      const result = await aiService.getNanoTip({ topic: 'cebola' }, mockUserProfile);

      expect(result.tip).toContain('geladeira');
      expect(result.safetyWarning).toContain('dedos');
    });
  });
});
