import { describe, it, expect } from 'vitest';
import { autoCategorizeIngredient } from './shopping-list.categorizer.js';
import { ShoppingCategory } from './shopping-list.schema.js';

describe('ShoppingList Categorizer (autoCategorizeIngredient)', () => {
  it('deve categorizar hortifrúti / vegetais / frutas corretamente (PRODUCE)', () => {
    expect(autoCategorizeIngredient('Tomate cereja')).toBe(ShoppingCategory.PRODUCE);
    expect(autoCategorizeIngredient('Cenoura ralada')).toBe(ShoppingCategory.PRODUCE);
    expect(autoCategorizeIngredient('Alho poró')).toBe(ShoppingCategory.PRODUCE);
    expect(autoCategorizeIngredient('Maçã Fuji')).toBe(ShoppingCategory.PRODUCE);
    expect(autoCategorizeIngredient('Limão Siciliano')).toBe(ShoppingCategory.PRODUCE);
    expect(autoCategorizeIngredient('Couve mineira')).toBe(ShoppingCategory.PRODUCE);
    expect(autoCategorizeIngredient('Batata doce')).toBe(ShoppingCategory.PRODUCE);
  });

  it('deve categorizar carnes, aves e frutos do mar corretamente (BUTCHERY)', () => {
    expect(autoCategorizeIngredient('Peito de frango em cubos')).toBe(ShoppingCategory.BUTCHERY);
    expect(autoCategorizeIngredient('Filé mignon bovino')).toBe(ShoppingCategory.BUTCHERY);
    expect(autoCategorizeIngredient('Salmão fresco')).toBe(ShoppingCategory.BUTCHERY);
    expect(autoCategorizeIngredient('Bacon fatiado')).toBe(ShoppingCategory.BUTCHERY);
    expect(autoCategorizeIngredient('Linguiça calabresa defumada')).toBe(ShoppingCategory.BUTCHERY);
    expect(autoCategorizeIngredient('Carne moída (patinho)')).toBe(ShoppingCategory.BUTCHERY);
    expect(autoCategorizeIngredient('Camarão limpo')).toBe(ShoppingCategory.BUTCHERY);
  });

  it('deve categorizar laticínios e ovos corretamente (DAIRY)', () => {
    expect(autoCategorizeIngredient('Leite integral')).toBe(ShoppingCategory.DAIRY);
    expect(autoCategorizeIngredient('Queijo mussarela ralado')).toBe(ShoppingCategory.DAIRY);
    expect(autoCategorizeIngredient('Manteiga com sal')).toBe(ShoppingCategory.DAIRY);
    expect(autoCategorizeIngredient('Creme de leite fresco')).toBe(ShoppingCategory.DAIRY);
    expect(autoCategorizeIngredient('2 Ovos caipiras')).toBe(ShoppingCategory.DAIRY);
    expect(autoCategorizeIngredient('Requeijão cremoso')).toBe(ShoppingCategory.DAIRY);
    expect(autoCategorizeIngredient('Queijo parmesão ralado')).toBe(ShoppingCategory.DAIRY);
  });

  it('deve categorizar itens de despensa e mercearia corretamente (PANTRY)', () => {
    expect(autoCategorizeIngredient('Arroz branco')).toBe(ShoppingCategory.PANTRY);
    expect(autoCategorizeIngredient('Feijão carioca')).toBe(ShoppingCategory.PANTRY);
    expect(autoCategorizeIngredient('Azeite de oliva extra virgem')).toBe(ShoppingCategory.PANTRY);
    expect(autoCategorizeIngredient('Farinha de trigo')).toBe(ShoppingCategory.PANTRY);
    expect(autoCategorizeIngredient('Macarrão espaguete n° 5')).toBe(ShoppingCategory.PANTRY);
    expect(autoCategorizeIngredient('Açúcar refinado')).toBe(ShoppingCategory.PANTRY);
    expect(autoCategorizeIngredient('Molho de tomate caseiro')).toBe(ShoppingCategory.PANTRY);
  });

  it('deve categorizar temperos e especiarias corretamente (SPICES)', () => {
    expect(autoCategorizeIngredient('Sal rosa do himalaia')).toBe(ShoppingCategory.SPICES);
    expect(autoCategorizeIngredient('Pimenta do reino moída')).toBe(ShoppingCategory.SPICES);
    expect(autoCategorizeIngredient('Orégano seco')).toBe(ShoppingCategory.SPICES);
    expect(autoCategorizeIngredient('Alecrim fresco')).toBe(ShoppingCategory.SPICES);
    expect(autoCategorizeIngredient('Páprica defumada')).toBe(ShoppingCategory.SPICES);
    expect(autoCategorizeIngredient('Noz-moscada ralada')).toBe(ShoppingCategory.SPICES);
    expect(autoCategorizeIngredient('Canela em pó')).toBe(ShoppingCategory.SPICES);
  });

  it('deve categorizar itens de padaria e panificação corretamente (BAKERY)', () => {
    expect(autoCategorizeIngredient('Pão francês quentinho')).toBe(ShoppingCategory.BAKERY);
    expect(autoCategorizeIngredient('Pão de forma integral')).toBe(ShoppingCategory.BAKERY);
    expect(autoCategorizeIngredient('Torrada multigrãos')).toBe(ShoppingCategory.BAKERY);
    expect(autoCategorizeIngredient('Croissant de manteiga')).toBe(ShoppingCategory.BAKERY);
    expect(autoCategorizeIngredient('Bolo de fubá')).toBe(ShoppingCategory.BAKERY);
  });

  it('deve retornar OTHER para ingredientes fora das categorias mapeadas', () => {
    expect(autoCategorizeIngredient('Guardanapo de papel')).toBe(ShoppingCategory.OTHER);
    expect(autoCategorizeIngredient('Palito de dente')).toBe(ShoppingCategory.OTHER);
    expect(autoCategorizeIngredient('Detergente neutro')).toBe(ShoppingCategory.OTHER);
    expect(autoCategorizeIngredient('Papel alumínio')).toBe(ShoppingCategory.OTHER);
  });
});
