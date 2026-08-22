import { describe, it, expect } from 'vitest';
import { categoriesService } from './categories.service.js';

describe('CategoriesService', () => {
  it('deve listar todas as 8 categorias gastronômicas configuradas', async () => {
    const result = await categoriesService.listCategories();

    expect(result.total).toBe(8);
    expect(result.categories).toHaveLength(8);
    expect(result.categories[0]).toEqual(
      expect.objectContaining({
        id: 'aves-grelhados',
        name: 'Aves & Grelhados',
        tag: 'Proteico',
      })
    );
  });
});
