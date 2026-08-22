import { initializeFirebase } from '../config/firebase.js';
import { recipesService } from '../modules/recipes/recipes.service.js';
import { CulinaryLiteracyLevel } from '../modules/auth/auth.schema.js';
import type { CreateRecipeDTO } from '../modules/recipes/recipes.schema.js';

const SEED_AUTHOR_UID = 'tempera-team-admin-uid';

const sampleRecipes: CreateRecipeDTO[] = [
  {
    title: 'Arroz Integral com Legumes',
    description: 'Prato vegano, sem glúten e sem lactose, rico em fibras e de fácil digestão.',
    ingredients: [
      { name: 'Arroz integral', quantity: '2 xícaras' },
      { name: 'Cenoura picada', quantity: '1 unidade' },
      { name: 'Abobrinha picada', quantity: '1 unidade' },
      { name: 'Azeite', quantity: '2 colheres de sopa' },
    ],
    steps: [
      { order: 0, instruction: 'Lave o arroz integral em água corrente.', estimatedTimeMinutes: 2 },
      { order: 1, instruction: 'Refogue a cenoura e a abobrinha no azeite em fogo médio.', estimatedTimeMinutes: 5 },
      { order: 2, instruction: 'Adicione o arroz e a água, cozinhe em fogo baixo até secar.', estimatedTimeMinutes: 25 },
    ],
    tags: ['vegano', 'sem-gluten', 'almoco'],
    allergens: [],
    textureTags: [],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 32,
    servings: 4,
    imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
    nutrition: {
      calories: '280 kcal',
      carbs: '48g',
      protein: '7g',
      fat: '6g',
      fiber: '5g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },
  {
    title: 'Bolo de Cenoura com Cobertura de Chocolate',
    description: 'Sobremesa clássica brasileira fofinha com cobertura cremosa.',
    ingredients: [
      { name: 'Cenoura', quantity: '3 unidades' },
      { name: 'Farinha de trigo', quantity: '2 xícaras' },
      { name: 'Ovos', quantity: '3 unidades' },
      { name: 'Leite', quantity: '1 xícara' },
      { name: 'Chocolate em pó', quantity: '4 colheres de sopa' },
    ],
    steps: [
      { order: 0, instruction: 'Bata a cenoura, os ovos e o óleo no liquidificador.', estimatedTimeMinutes: 5 },
      { order: 1, instruction: 'Misture com a farinha e o fermento, despeje na forma untada.', estimatedTimeMinutes: 5 },
      { order: 2, instruction: 'Asse por 40 minutos a 180°C.', estimatedTimeMinutes: 40 },
      { order: 3, instruction: 'Prepare a cobertura com leite e chocolate em fogo baixo.', estimatedTimeMinutes: 10 },
    ],
    tags: ['sobremesa', 'festa'],
    allergens: ['gluten', 'lactose', 'ovo'],
    textureTags: ['pastoso'],
    difficultyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
    estimatedTimeMinutes: 60,
    servings: 8,
    imageUrl: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=600&q=80',
    nutrition: {
      calories: '340 kcal',
      carbs: '52g',
      protein: '6g',
      fat: '12g',
      fiber: '3g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },
  {
    title: 'Salada Crocante de Grão-de-Bico',
    description: 'Salada refrescante, vegana e sem glúten com sementes selecionadas.',
    ingredients: [
      { name: 'Grão-de-bico cozido', quantity: '2 xícaras' },
      { name: 'Pepino picado', quantity: '1 unidade' },
      { name: 'Tomate picado', quantity: '2 unidades' },
      { name: 'Castanha-do-pará picada', quantity: '1/4 xícara' },
    ],
    steps: [
      { order: 0, instruction: 'Misture todos os ingredientes em uma tigela grande.', estimatedTimeMinutes: 5 },
      { order: 1, instruction: 'Tempere com azeite extravirgem, limão e sal a gosto.', estimatedTimeMinutes: 2 },
    ],
    tags: ['vegano', 'sem-gluten', 'salada', 'rapido'],
    allergens: ['castanha'],
    textureTags: ['crocante'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 10,
    servings: 2,
    imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
    nutrition: {
      calories: '240 kcal',
      carbs: '30g',
      protein: '11g',
      fat: '9g',
      fiber: '7g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },
  {
    title: 'Purê de Batata Cremoso',
    description: 'Acompanhamento macio, aveludado e de fácil mastigação.',
    ingredients: [
      { name: 'Batata', quantity: '4 unidades' },
      { name: 'Manteiga', quantity: '2 colheres de sopa' },
      { name: 'Leite', quantity: '1/2 xícara' },
    ],
    steps: [
      { order: 0, instruction: 'Cozinhe as batatas até ficarem bem macias.', estimatedTimeMinutes: 20 },
      { order: 1, instruction: 'Amasse as batatas ainda quentes.', estimatedTimeMinutes: 3 },
      { order: 2, instruction: 'Misture a manteiga e o leite aos poucos até atingir textura cremosa.', estimatedTimeMinutes: 5 },
    ],
    tags: ['acompanhamento', 'almoco', 'zero-gluten'],
    allergens: ['lactose'],
    textureTags: ['pastoso'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 28,
    servings: 3,
    imageUrl: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=600&q=80',
    nutrition: {
      calories: '210 kcal',
      carbs: '34g',
      protein: '4g',
      fat: '7g',
      fiber: '3g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },
  {
    title: 'Frango Grelhado com Ervas Finas',
    description: 'Prato proteico sem glúten e sem lactose, temperado com ervas naturais.',
    ingredients: [
      { name: 'Peito de frango', quantity: '2 unidades' },
      { name: 'Alecrim', quantity: '1 colher de chá' },
      { name: 'Azeite', quantity: '2 colheres de sopa' },
      { name: 'Limão', quantity: '1 unidade' },
    ],
    steps: [
      { order: 0, instruction: 'Tempere o frango com azeite, alecrim fresco, limão e sal.', estimatedTimeMinutes: 5 },
      { order: 1, instruction: 'Grelhe em fogo médio por 6 minutos de cada lado até dourar.', estimatedTimeMinutes: 12 },
    ],
    tags: ['sem-gluten', 'proteina', 'jantar', 'rapido'],
    allergens: [],
    textureTags: [],
    difficultyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
    estimatedTimeMinutes: 17,
    servings: 2,
    imageUrl: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=600&q=80',
    nutrition: {
      calories: '290 kcal',
      carbs: '2g',
      protein: '42g',
      fat: '11g',
      fiber: '1g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },
  {
    title: 'Smoothie Energético de Frutas Vermelhas',
    description: 'Bebida funcional vegana, sem glúten e sem lactose, pronta em 3 minutos.',
    ingredients: [
      { name: 'Morango congelado', quantity: '1 xícara' },
      { name: 'Amora congelada', quantity: '1/2 xícara' },
      { name: 'Leite de amêndoas', quantity: '1 xícara' },
      { name: 'Melado de cana', quantity: '1 colher de sopa' },
    ],
    steps: [
      { order: 0, instruction: 'Bata todos os ingredientes no liquidificador até ficar homogêneo e cremoso.', estimatedTimeMinutes: 3 },
    ],
    tags: ['vegano', 'sem-gluten', 'bebida', 'rapido', 'energetico'],
    allergens: ['amendoa'],
    textureTags: ['viscoso'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 5,
    servings: 1,
    imageUrl: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=600&q=80',
    nutrition: {
      calories: '180 kcal',
      carbs: '32g',
      protein: '3g',
      fat: '4g',
      fiber: '5g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },
];

async function runSeed() {
  console.log('🌱 Iniciando seed de receitas de exemplo oficiais da Equipe Tempera...');

  initializeFirebase();

  for (const recipe of sampleRecipes) {
    const created = await recipesService.create(recipe, SEED_AUTHOR_UID);
    console.log(`✅ Receita criada: "${created.title}" por [${created.authorName}] (Auditoria UID: ${created.createdBy})`);
  }

  console.log(`🎉 Seed finalizada com sucesso! ${sampleRecipes.length} receitas criadas.`);
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('❌ Erro durante a execução do Seed de receitas:', err);
  process.exit(1);
});
