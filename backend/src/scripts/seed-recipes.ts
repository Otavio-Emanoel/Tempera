import { initializeFirebase } from '../config/firebase.js';
import { recipesService } from '../modules/recipes/recipes.service.js';
import { CulinaryLiteracyLevel } from '../modules/auth/auth.schema.js';
import type { CreateRecipeDTO } from '../modules/recipes/recipes.schema.js';

const SEED_AUTHOR_UID = 'system-seed';

const sampleRecipes: CreateRecipeDTO[] = [
  {
    title: 'Arroz Integral com Legumes',
    description: 'Prato vegano, sem glúten e sem lactose, rico em fibras.',
    ingredients: [
      { name: 'Arroz integral', quantity: '2 xícaras' },
      { name: 'Cenoura picada', quantity: '1 unidade' },
      { name: 'Abobrinha picada', quantity: '1 unidade' },
      { name: 'Azeite', quantity: '2 colheres de sopa' },
    ],
    steps: [
      { order: 0, instruction: 'Lave o arroz integral em água corrente.', estimatedTimeMinutes: 2 },
      { order: 1, instruction: 'Refogue a cenoura e a abobrinha no azeite.', estimatedTimeMinutes: 5 },
      { order: 2, instruction: 'Adicione o arroz e água, cozinhe até secar.', estimatedTimeMinutes: 25 },
    ],
    tags: ['vegano', 'sem-gluten', 'almoco'],
    allergens: [],
    textureTags: [],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
  },
  {
    title: 'Bolo de Cenoura com Cobertura de Chocolate',
    description: 'Sobremesa clássica brasileira, contém glúten, lactose e ovos.',
    ingredients: [
      { name: 'Cenoura', quantity: '3 unidades' },
      { name: 'Farinha de trigo', quantity: '2 xícaras' },
      { name: 'Ovos', quantity: '3 unidades' },
      { name: 'Leite', quantity: '1 xícara' },
      { name: 'Chocolate em pó', quantity: '4 colheres de sopa' },
    ],
    steps: [
      { order: 0, instruction: 'Bata a cenoura, os ovos e o óleo no liquidificador.', estimatedTimeMinutes: 5 },
      { order: 1, instruction: 'Misture com a farinha e o fermento, despeje na forma.', estimatedTimeMinutes: 5 },
      { order: 2, instruction: 'Asse por 40 minutos a 180°C.', estimatedTimeMinutes: 40 },
      { order: 3, instruction: 'Prepare a cobertura com leite e chocolate em fogo baixo.', estimatedTimeMinutes: 10 },
    ],
    tags: ['sobremesa', 'festa'],
    allergens: ['gluten', 'lactose', 'ovo'],
    textureTags: ['pastoso'],
    difficultyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
  },
  {
    title: 'Salada Crocante de Grão-de-Bico',
    description: 'Salada vegana e sem glúten com textura crocante.',
    ingredients: [
      { name: 'Grão-de-bico cozido', quantity: '2 xícaras' },
      { name: 'Pepino picado', quantity: '1 unidade' },
      { name: 'Tomate picado', quantity: '2 unidades' },
      { name: 'Castanha-do-pará picada', quantity: '1/4 xícara' },
    ],
    steps: [
      { order: 0, instruction: 'Misture todos os ingredientes em uma tigela grande.', estimatedTimeMinutes: 5 },
      { order: 1, instruction: 'Tempere com azeite, limão e sal a gosto.', estimatedTimeMinutes: 2 },
    ],
    tags: ['vegano', 'sem-gluten', 'salada', 'rapido'],
    allergens: ['castanha'],
    textureTags: ['crocante'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
  },
  {
    title: 'Purê de Batata Cremoso',
    description: 'Acompanhamento macio e de fácil mastigação, contém lactose.',
    ingredients: [
      { name: 'Batata', quantity: '4 unidades' },
      { name: 'Manteiga', quantity: '2 colheres de sopa' },
      { name: 'Leite', quantity: '1/2 xícara' },
    ],
    steps: [
      { order: 0, instruction: 'Cozinhe as batatas até ficarem macias.', estimatedTimeMinutes: 20 },
      { order: 1, instruction: 'Amasse as batatas ainda quentes.', estimatedTimeMinutes: 3 },
      { order: 2, instruction: 'Misture a manteiga e o leite aos poucos até ficar cremoso.', estimatedTimeMinutes: 5 },
    ],
    tags: ['acompanhamento', 'almoco'],
    allergens: ['lactose'],
    textureTags: ['pastoso'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
  },
  {
    title: 'Frango Grelhado com Ervas',
    description: 'Prato proteico sem glúten e sem lactose, para todos os níveis.',
    ingredients: [
      { name: 'Peito de frango', quantity: '2 unidades' },
      { name: 'Alecrim', quantity: '1 colher de chá' },
      { name: 'Azeite', quantity: '2 colheres de sopa' },
      { name: 'Limão', quantity: '1 unidade' },
    ],
    steps: [
      { order: 0, instruction: 'Tempere o frango com azeite, alecrim, limão e sal.', estimatedTimeMinutes: 10 },
      { order: 1, instruction: 'Grelhe em fogo médio por 6 minutos de cada lado.', estimatedTimeMinutes: 12 },
    ],
    tags: ['sem-gluten', 'proteina', 'jantar'],
    allergens: [],
    textureTags: [],
    difficultyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
  },
  {
    title: 'Smoothie de Frutas Vermelhas',
    description: 'Bebida vegana, sem glúten, sem lactose, com textura viscosa.',
    ingredients: [
      { name: 'Morango congelado', quantity: '1 xícara' },
      { name: 'Amora congelada', quantity: '1/2 xícara' },
      { name: 'Leite de amêndoas', quantity: '1 xícara' },
      { name: 'Mel', quantity: '1 colher de sopa' },
    ],
    steps: [
      { order: 0, instruction: 'Bata todos os ingredientes no liquidificador até ficar homogêneo.', estimatedTimeMinutes: 3 },
    ],
    tags: ['vegano', 'sem-gluten', 'bebida', 'rapido'],
    allergens: ['amendoa'],
    textureTags: ['viscoso'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
  },
];

async function runSeed() {
  console.log('🌱 Iniciando seed de receitas de exemplo...');

  initializeFirebase();

  for (const recipe of sampleRecipes) {
    const created = await recipesService.create(recipe, SEED_AUTHOR_UID);
    console.log(`✅ Receita criada: ${created.title} (ID: ${created.id})`);
  }

  console.log(`🎉 Seed finalizada com sucesso! ${sampleRecipes.length} receitas criadas.`);
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('❌ Erro durante a execução do Seed de receitas:', err);
  process.exit(1);
});
