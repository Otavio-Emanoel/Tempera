import fs from 'node:fs';
import path from 'node:path';
import { initializeFirebase, getDb, getFirebaseStorage } from '../config/firebase.js';
import { recipesService } from '../modules/recipes/recipes.service.js';
import { CulinaryLiteracyLevel } from '../modules/auth/auth.schema.js';
import type { CreateRecipeDTO } from '../modules/recipes/recipes.schema.js';

// Se não houver configuração explícita de ambiente, aponta para a suíte local de emuladores do Firebase
if (!process.env.FIRESTORE_EMULATOR_HOST && !process.env.FIREBASE_PROJECT_ID) {
  process.env.FIRESTORE_EMULATOR_HOST = 'localhost:8080';
  process.env.FIREBASE_AUTH_EMULATOR_HOST = 'localhost:9099';
  process.env.FIREBASE_STORAGE_EMULATOR_HOST = 'localhost:9199';
  process.env.FIREBASE_PROJECT_ID = 'tempera-b2025';
}

const SEED_AUTHOR_UID = 'tempera-team-admin-uid';
const API_PUBLIC_BASE = process.env.PUBLIC_API_URL || 'http://localhost:3333';
const DEMO_MAIN_VIDEO_URL = `${API_PUBLIC_BASE}/api/media/tempera/recipes/seed-demo-preparo.mp4`;
const DEMO_STEP_VIDEO_URL = `${API_PUBLIC_BASE}/api/media/tempera/steps/seed-demo-passo.mp4`;
const PUBLIC_SAMPLE_VIDEO_URL = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

function normalizeSeedTitle(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

async function ensureSeedVideosUploaded(): Promise<void> {
  const bucket = getFirebaseStorage().bucket();
  const baseDir = process.cwd().endsWith('backend')
    ? path.join(process.cwd(), 'src', 'scripts', 'assets')
    : path.join(process.cwd(), 'backend', 'src', 'scripts', 'assets');

  const files: { local: string; storagePath: string }[] = [
    { local: path.join(baseDir, 'demo-preparo.mp4'), storagePath: 'tempera/recipes/seed-demo-preparo.mp4' },
    { local: path.join(baseDir, 'demo-passo.mp4'), storagePath: 'tempera/steps/seed-demo-passo.mp4' },
  ];

  for (const item of files) {
    if (!fs.existsSync(item.local)) continue;
    const buffer = fs.readFileSync(item.local);
    await bucket.file(item.storagePath).save(buffer, {
      metadata: { contentType: 'video/mp4' },
      resumable: false,
    });
  }
}

const sampleRecipes: CreateRecipeDTO[] = [
  // 1. Arroz Integral com Legumes
  {
    title: 'Arroz Integral com Legumes',
    description: 'Prato vegano, sem glúten e sem lactose, rico em fibras e de fácil digestão.',
    ingredients: [
      { name: 'Arroz integral', quantity: '2 xícaras' },
      { name: 'Cenoura picada', quantity: '1 unidade' },
      { name: 'Abobrinha picada', quantity: '1 unidade' },
      { name: 'Azeite de oliva', quantity: '2 colheres de sopa' },
      { name: 'Alho picado', quantity: '2 dentes' },
    ],
    steps: [
      { order: 1, instruction: 'Lave o arroz integral em água corrente.', estimatedTimeMinutes: 2 },
      { order: 2, instruction: 'Refogue o alho, a cenoura e a abobrinha no azeite em fogo médio.', estimatedTimeMinutes: 5, videoUrl: DEMO_STEP_VIDEO_URL },
      { order: 3, instruction: 'Adicione o arroz e a água fervente, cozinhe em fogo baixo até secar.', estimatedTimeMinutes: 25 },
    ],
    tags: ['vegano', 'sem-gluten', 'almoco', 'rico-em-fibras'],
    allergens: [],
    textureTags: ['macio'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 32,
    servings: 4,
    imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [DEMO_STEP_VIDEO_URL],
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

  // 2. Bolo de Cenoura com Cobertura de Chocolate
  {
    title: 'Bolo de Cenoura com Cobertura de Chocolate',
    description: 'Sobremesa clássica brasileira fofinha com cobertura cremosa.',
    ingredients: [
      { name: 'Cenoura média', quantity: '3 unidades' },
      { name: 'Farinha de trigo', quantity: '2 xícaras' },
      { name: 'Ovos', quantity: '3 unidades' },
      { name: 'Leite integral', quantity: '1 xícara' },
      { name: 'Chocolate em pó', quantity: '4 colheres de sopa' },
      { name: 'Óleo vegetal', quantity: '1/2 xícara' },
    ],
    steps: [
      { order: 1, instruction: 'Bata a cenoura picada, os ovos e o óleo no liquidificador.', estimatedTimeMinutes: 5 },
      { order: 2, instruction: 'Misture suavemente com a farinha e o fermento, despeje na forma untada.', estimatedTimeMinutes: 5 },
      { order: 3, instruction: 'Asse no forno pré-aquecido a 180°C por cerca de 40 minutos.', estimatedTimeMinutes: 40 },
      { order: 4, instruction: 'Prepare a calda com leite e chocolate em pó em fogo baixo mexendo até engrossar.', estimatedTimeMinutes: 10 },
    ],
    tags: ['sobremesa', 'festa', 'brasileiro', 'confeitaria'],
    allergens: ['gluten', 'lactose', 'ovo'],
    textureTags: ['pastoso', 'macio'],
    difficultyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
    estimatedTimeMinutes: 60,
    servings: 8,
    imageUrl: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [DEMO_STEP_VIDEO_URL],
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

  // 3. Salada Crocante de Grão-de-Bico
  {
    title: 'Salada Crocante de Grão-de-Bico',
    description: 'Salada refrescante, vegana e sem glúten com sementes e castanhas selecionadas.',
    ingredients: [
      { name: 'Grão-de-bico cozido', quantity: '2 xícaras' },
      { name: 'Pepino japonês picado', quantity: '1 unidade' },
      { name: 'Tomate cereja cortado ao meio', quantity: '1 xícara' },
      { name: 'Castanha-do-pará picada', quantity: '1/4 xícara' },
      { name: 'Azeite extravirgem', quantity: '2 colheres de sopa' },
    ],
    steps: [
      { order: 1, instruction: 'Misture o grão-de-bico, o pepino, o tomate e as castanhas em uma tigela grande.', estimatedTimeMinutes: 5 },
      { order: 2, instruction: 'Tempere com azeite extravirgem, suco de limão fresco e sal rosa a gosto.', estimatedTimeMinutes: 3 },
    ],
    tags: ['vegano', 'sem-gluten', 'salada', 'Rápido', 'refrescante'],
    allergens: ['castanha'],
    textureTags: ['crocante'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 10,
    servings: 2,
    imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [PUBLIC_SAMPLE_VIDEO_URL],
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

  // 4. Purê de Batata Cremoso
  {
    title: 'Purê de Batata Cremoso',
    description: 'Acompanhamento macio, aveludado e de facílima mastigação.',
    ingredients: [
      { name: 'Batata inglesa', quantity: '4 unidades' },
      { name: 'Manteiga sem sal', quantity: '2 colheres de sopa' },
      { name: 'Leite morno', quantity: '1/2 xícara' },
      { name: 'Noz-moscada ralada', quantity: '1 pitada' },
    ],
    steps: [
      { order: 1, instruction: 'Cozinhe as batatas descascadas em água fervente com sal até ficarem macias.', estimatedTimeMinutes: 20 },
      { order: 2, instruction: 'Escorra e amasse as batatas ainda quentes usando um espremedor.', estimatedTimeMinutes: 3 },
      { order: 3, instruction: 'Incorpore a manteiga, o leite e a noz-moscada aos poucos em fogo baixo até ficar aveludado.', estimatedTimeMinutes: 5 },
    ],
    tags: ['acompanhamento', 'almoco', 'zero-gluten', 'conforto'],
    allergens: ['lactose'],
    textureTags: ['pastoso', 'macio'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 28,
    servings: 3,
    imageUrl: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [DEMO_STEP_VIDEO_URL],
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

  // 5. Frango Grelhado com Ervas Finas
  {
    title: 'Frango Grelhado com Ervas Finas',
    description: 'Prato proteico sem glúten e sem lactose, temperado com ervas naturais e limão siciliano.',
    ingredients: [
      { name: 'Peito de frango em filés', quantity: '2 unidades' },
      { name: 'Alecrim fresco', quantity: '1 colher de chá' },
      { name: 'Tomilho fresco', quantity: '1 colher de chá' },
      { name: 'Azeite de oliva', quantity: '2 colheres de sopa' },
      { name: 'Limão siciliano', quantity: '1 unidade' },
    ],
    steps: [
      { order: 1, instruction: 'Tempere os filés de frango com azeite, alecrim, tomilho, suco de limão e sal.', estimatedTimeMinutes: 5 },
      { order: 2, instruction: 'Grelhe em frigideira quente em fogo médio por 6 minutos de cada lado até dourar.', estimatedTimeMinutes: 12 },
    ],
    tags: ['sem-gluten', 'sem-lactose', 'proteina', 'jantar', 'Rápido', 'low-carb'],
    allergens: [],
    textureTags: ['macio'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 17,
    servings: 2,
    imageUrl: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [PUBLIC_SAMPLE_VIDEO_URL],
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

  // 6. Smoothie Energético de Frutas Vermelhas
  {
    title: 'Smoothie Energético de Frutas Vermelhas',
    description: 'Bebida funcional vegana, sem glúten e sem lactose, rica em antioxidantes.',
    ingredients: [
      { name: 'Morango congelado', quantity: '1 xícara' },
      { name: 'Amora e mirtilo congelados', quantity: '1/2 xícara' },
      { name: 'Leite vegetal de amêndoas', quantity: '1 xícara' },
      { name: 'Sementes de chia', quantity: '1 colher de sopa' },
      { name: 'Melado de cana', quantity: '1 colher de sopa' },
    ],
    steps: [
      { order: 1, instruction: 'Coloque as frutas congeladas, o leite vegetal, a chia e o melado no liquidificador.', estimatedTimeMinutes: 2 },
      { order: 2, instruction: 'Bata até obter consistência uniforme e cremosa.', estimatedTimeMinutes: 3 },
    ],
    tags: ['vegano', 'sem-gluten', 'bebida', 'Rápido', 'energetico', 'sem-lactose'],
    allergens: ['amendoa'],
    textureTags: ['viscoso', 'pastoso'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 5,
    servings: 1,
    imageUrl: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [DEMO_STEP_VIDEO_URL],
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

  // 7. Moqueca Vegana de Banana-da-Terra e Palmito Pupunha
  {
    title: 'Moqueca Vegana de Banana-da-Terra e Palmito Pupunha',
    description: 'Clássico da culinária brasileira em versão vegetal e sem glúten com leite de coco fresco e dendê.',
    ingredients: [
      { name: 'Banana-da-terra madura em rodelas', quantity: '2 unidades' },
      { name: 'Palmito pupunha fresco fatiado', quantity: '300g' },
      { name: 'Leite de coco artesanal', quantity: '200ml' },
      { name: 'Pimentão vermelho e amarelo em tiras', quantity: '2 unidades' },
      { name: 'Tomate maduro fatiado', quantity: '2 unidades' },
      { name: 'Azeite de dendê', quantity: '1 colher de sopa' },
      { name: 'Coentro fresco picado', quantity: '2 colheres de sopa' },
    ],
    steps: [
      { order: 1, instruction: 'Aqueça o azeite de dendê na panela e refogue cebola, alho e pimentões por 5 minutos.', estimatedTimeMinutes: 5 },
      { order: 2, instruction: 'Faça camadas alternando as rodelas de banana-da-terra, palmito pupunha e tomate.', estimatedTimeMinutes: 5 },
      { order: 3, instruction: 'Regue com leite de coco, tampe a panela e cozinhe em fogo baixo por 15 minutos.', estimatedTimeMinutes: 15 },
      { order: 4, instruction: 'Finalize com coentro picado e sirva bem quente com arroz integral.', estimatedTimeMinutes: 2 },
    ],
    tags: ['vegano', 'sem-gluten', 'sem-lactose', 'almoco', 'jantar', 'brasileiro', 'especial'],
    allergens: [],
    textureTags: ['macio'],
    difficultyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
    estimatedTimeMinutes: 30,
    servings: 4,
    imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [PUBLIC_SAMPLE_VIDEO_URL],
    nutrition: {
      calories: '310 kcal',
      carbs: '44g',
      protein: '6g',
      fat: '14g',
      fiber: '7g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 8. Pão de Queijo Vegano de Mandioca e Polvilho
  {
    title: 'Pão de Queijo Vegano de Mandioca e Polvilho',
    description: 'Quitute mineiro sem glúten e sem lactose, crocante por fora e macio por dentro.',
    ingredients: [
      { name: 'Mandioca cozida e amassada', quantity: '1 xícara' },
      { name: 'Polvilho azedo', quantity: '1 xícara' },
      { name: 'Polvilho doce', quantity: '1/2 xícara' },
      { name: 'Azeite de oliva', quantity: '1/4 xícara' },
      { name: 'Água morna', quantity: '1/3 xícara' },
      { name: 'Cúrcuma em pó', quantity: '1 colher de chá' },
    ],
    steps: [
      { order: 1, instruction: 'Misture os polvilhos, o sal e a cúrcuma em uma tigela.', estimatedTimeMinutes: 4 },
      { order: 2, instruction: 'Adicione a mandioca amassada, o azeite e a água morna, sovando até a massa soltar das mãos.', estimatedTimeMinutes: 8 },
      { order: 3, instruction: 'Modele bolinhas de tamanho uniforme e disponha em assadeira.', estimatedTimeMinutes: 6 },
      { order: 4, instruction: 'Asse a 200°C por cerca de 25 minutos até dourarem com casquinha crocante.', estimatedTimeMinutes: 25 },
    ],
    tags: ['vegano', 'sem-gluten', 'sem-lactose', 'lanche', 'cafe-da-manha', 'brasileiro'],
    allergens: [],
    textureTags: ['crocante', 'macio'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 43,
    servings: 12,
    imageUrl: 'https://images.unsplash.com/photo-1598373182133-52452f7691ef?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [DEMO_STEP_VIDEO_URL],
    nutrition: {
      calories: '135 kcal',
      carbs: '24g',
      protein: '2g',
      fat: '4g',
      fiber: '2g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 9. Risoto de Cogumelos Shimeji e Paris com Alho-Poró
  {
    title: 'Risoto de Cogumelos Shimeji e Paris com Alho-Poró',
    description: 'Risoto vegetariano cremoso preparado com cogumelos frescos salteados no azeite e alho-poró.',
    ingredients: [
      { name: 'Arroz arbóreo', quantity: '1.5 xícara' },
      { name: 'Cogumelo Shimeji', quantity: '150g' },
      { name: 'Cogumelo Paris fresco fatiado', quantity: '150g' },
      { name: 'Alho-poró fatiado', quantity: '1 talo' },
      { name: 'Caldo de legumes caseiro', quantity: '1 litro' },
      { name: 'Azeite de oliva', quantity: '3 colheres de sopa' },
    ],
    steps: [
      { order: 1, instruction: 'Salteie os cogumelos com alho-poró no azeite em fogo alto até dourarem e reserve.', estimatedTimeMinutes: 6 },
      { order: 2, instruction: 'Na mesma panela, refogue o arroz arbóreo por 2 minutos.', estimatedTimeMinutes: 2 },
      { order: 3, instruction: 'Adicione o caldo de legumes quente concha por concha, mexendo sempre até cozinhar al dente.', estimatedTimeMinutes: 20 },
      { order: 4, instruction: 'Misture os cogumelos reservados, ajuste o sal e sirva imediatamente cremoso.', estimatedTimeMinutes: 3 },
    ],
    tags: ['vegetariano', 'sem-gluten', 'jantar', 'cogumelos', 'gourmet'],
    allergens: [],
    textureTags: ['macio', 'viscoso'],
    difficultyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
    estimatedTimeMinutes: 35,
    servings: 3,
    imageUrl: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [PUBLIC_SAMPLE_VIDEO_URL],
    nutrition: {
      calories: '360 kcal',
      carbs: '54g',
      protein: '9g',
      fat: '11g',
      fiber: '4g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 10. Hambúrguer Caseiro de Lentilha e Cenoura Crocante
  {
    title: 'Hambúrguer Caseiro de Lentilha e Cenoura Crocante',
    description: 'Hambúrguer vegetal rico em proteínas e ferro, assado até dourar, perfeito para sanduíches nutritivos.',
    ingredients: [
      { name: 'Lentilha cozida e escorrida', quantity: '2 xícaras' },
      { name: 'Cenoura ralada fina', quantity: '1 unidade' },
      { name: 'Farinha de aveia sem glúten', quantity: '1/2 xícara' },
      { name: 'Cebola roxa picada', quantity: '1/2 unidade' },
      { name: 'Páprica defumada', quantity: '1 colher de chá' },
      { name: 'Azeite de oliva', quantity: '2 colheres de sopa' },
    ],
    steps: [
      { order: 1, instruction: 'Amasse metade da lentilha com garfo e misture a cenoura, cebola, páprica e sal.', estimatedTimeMinutes: 5 },
      { order: 2, instruction: 'Adicione a farinha de aveia aos poucos até dar ponto de moldar hambúrgueres.', estimatedTimeMinutes: 5 },
      { order: 3, instruction: 'Modele 4 discos de hambúrguer e pincele levemente com azeite.', estimatedTimeMinutes: 4 },
      { order: 4, instruction: 'Grelhe ou asse a 200°C por 15 minutos até formarem crosta dourada e firme.', estimatedTimeMinutes: 15 },
    ],
    tags: ['vegano', 'sem-gluten', 'lanche', 'proteico', 'rico-em-ferro', 'Rápido'],
    allergens: [],
    textureTags: ['crocante'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 29,
    servings: 4,
    imageUrl: 'https://images.unsplash.com/photo-1520072959219-c595dc870360?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [DEMO_STEP_VIDEO_URL],
    nutrition: {
      calories: '220 kcal',
      carbs: '36g',
      protein: '12g',
      fat: '4g',
      fiber: '8g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 11. Salmão Grelhado ao Molho de Maracujá com Aspargos
  {
    title: 'Salmão Grelhado ao Molho de Maracujá com Aspargos',
    description: 'Filé de salmão fresco rico em ômega-3 com redução de maracujá e aspargos tenros salteados.',
    ingredients: [
      { name: 'Filé de salmão fresco', quantity: '2 postas (300g)' },
      { name: 'Polpa de maracujá fresco', quantity: '1/2 xícara' },
      { name: 'Mel silvestre', quantity: '1 colher de sopa' },
      { name: 'Aspargos frescos', quantity: '8 unidades' },
      { name: 'Azeite extravirgem', quantity: '2 colheres de sopa' },
    ],
    steps: [
      { order: 1, instruction: 'Reduza a polpa de maracujá com mel em fogo baixo por 5 minutos até virar uma calda aromática.', estimatedTimeMinutes: 5 },
      { order: 2, instruction: 'Salteie os aspargos no azeite por 4 minutos até ficarem tenros e reserve.', estimatedTimeMinutes: 4 },
      { order: 3, instruction: 'Grelhe o salmão na mesma frigideira por 4 minutos com a pele para baixo e 3 minutos do outro lado.', estimatedTimeMinutes: 8 },
      { order: 4, instruction: 'Regue o peixe com o molho de maracujá e sirva acompanhado dos aspargos.', estimatedTimeMinutes: 2 },
    ],
    tags: ['sem-gluten', 'sem-lactose', 'dieta-mind', 'omega-3', 'jantar', 'gourmet'],
    allergens: ['peixe'],
    textureTags: ['macio', 'crocante'],
    difficultyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
    estimatedTimeMinutes: 19,
    servings: 2,
    imageUrl: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1535400255456-984241443b29?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [PUBLIC_SAMPLE_VIDEO_URL],
    nutrition: {
      calories: '390 kcal',
      carbs: '14g',
      protein: '38g',
      fat: '21g',
      fiber: '3g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 12. Sopa Creme Aveludada de Abóbora Cabotiá com Gengibre
  {
    title: 'Sopa Creme Aveludada de Abóbora Cabotiá com Gengibre',
    description: 'Sopa reconfortante, aveludada e de facílima deglutição, temperada com gengibre fresco e sementes tostadas.',
    ingredients: [
      { name: 'Abóbora cabotiá picada', quantity: '500g' },
      { name: 'Gengibre ralado fresco', quantity: '1 colher de chá' },
      { name: 'Cebola picada', quantity: '1 unidade' },
      { name: 'Azeite de oliva', quantity: '2 colheres de sopa' },
      { name: 'Água ou caldo caseiro', quantity: '600ml' },
      { name: 'Sementes de abóbora tostadas', quantity: '2 colheres de sopa' },
    ],
    steps: [
      { order: 1, instruction: 'Refogue a cebola e o gengibre no azeite até perfumar.', estimatedTimeMinutes: 4 },
      { order: 2, instruction: 'Adicione a abóbora e o caldo, cozinhando em fogo médio até ficar bem macia.', estimatedTimeMinutes: 15 },
      { order: 3, instruction: 'Bata no liquidificador ou mixer até formar um creme liso e aveludado.', estimatedTimeMinutes: 3 },
      { order: 4, instruction: 'Sirva quente finalizando com sementes tostadas por cima.', estimatedTimeMinutes: 2 },
    ],
    tags: ['vegano', 'sem-gluten', 'sem-lactose', 'jantar', 'anti-inflamatorio', 'pastoso'],
    allergens: [],
    textureTags: ['pastoso', 'macio'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 24,
    servings: 3,
    imageUrl: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [DEMO_STEP_VIDEO_URL],
    nutrition: {
      calories: '160 kcal',
      carbs: '28g',
      protein: '4g',
      fat: '4g',
      fiber: '5g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 13. Torta Rústica de Frango com Massa de Grão-de-Bico
  {
    title: 'Torta Rústica de Frango com Massa de Grão-de-Bico',
    description: 'Torta salgada nutritiva sem farinha de trigo, com recheio suculento de peito de frango desfiado.',
    ingredients: [
      { name: 'Farinha de grão-de-bico', quantity: '1.5 xícara' },
      { name: 'Azeite de oliva', quantity: '3 colheres de sopa' },
      { name: 'Água gelada', quantity: '4 colheres de sopa' },
      { name: 'Peito de frango desfiado cozido', quantity: '350g' },
      { name: 'Tomate pelado picado', quantity: '1 xícara' },
      { name: 'Milho verde cozido', quantity: '1/2 xícara' },
    ],
    steps: [
      { order: 1, instruction: 'Misture a farinha de grão-de-bico com azeite, sal e água até obter massa moldável.', estimatedTimeMinutes: 5 },
      { order: 2, instruction: 'Forre o fundo e as laterais de uma forma de torta e pré-asse por 10 minutos a 180°C.', estimatedTimeMinutes: 10 },
      { order: 3, instruction: 'Refogue o frango desfiado com tomate, milho e temperos a gosto.', estimatedTimeMinutes: 8 },
      { order: 4, instruction: 'Recheie a torta e asse por mais 20 minutos até as bordas dourarem.', estimatedTimeMinutes: 20 },
    ],
    tags: ['sem-gluten', 'proteico', 'almoco', 'lanche', 'Prático'],
    allergens: [],
    textureTags: ['crocante', 'macio'],
    difficultyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
    estimatedTimeMinutes: 43,
    servings: 6,
    imageUrl: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1541832676-9b763b0239ab?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [PUBLIC_SAMPLE_VIDEO_URL],
    nutrition: {
      calories: '290 kcal',
      carbs: '22g',
      protein: '28g',
      fat: '10g',
      fiber: '6g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 14. Bowl de Açaí Puro com Banana, Granola Artesanal e Mel
  {
    title: 'Bowl de Açaí Puro com Banana, Granola Artesanal e Mel',
    description: 'Açaí 100% puro batido na hora com banana congelada, servido geladinho com granola crocante e mel.',
    ingredients: [
      { name: 'Polpa de açaí puro congelado', quantity: '200g' },
      { name: 'Banana prata congelada fatiada', quantity: '1 unidade' },
      { name: 'Granola sem açúcar', quantity: '3 colheres de sopa' },
      { name: 'Sementes de chia', quantity: '1 colher de chá' },
      { name: 'Mel de abelha silvestre', quantity: '1 colher de sopa' },
    ],
    steps: [
      { order: 1, instruction: 'Deixe o açaí descongelar por 5 minutos para facilitar o manuseio.', estimatedTimeMinutes: 5 },
      { order: 2, instruction: 'Bata o açaí e a banana congelada no processador ou liquidificador potente até virar um sorbet denso.', estimatedTimeMinutes: 3 },
      { order: 3, instruction: 'Transfira para uma tigela gelada e decore com granola, chia e fios de mel.', estimatedTimeMinutes: 2 },
    ],
    tags: ['vegano', 'energetico', 'sem-lactose', 'cafe-da-manha', 'sobremesa', 'antioxidante'],
    allergens: [],
    textureTags: ['pastoso', 'crocante'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 10,
    servings: 1,
    imageUrl: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [DEMO_STEP_VIDEO_URL],
    nutrition: {
      calories: '270 kcal',
      carbs: '44g',
      protein: '6g',
      fat: '7g',
      fiber: '7g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 15. Omelete de Forno com Espinafre, Tomate Cereja e Orégano
  {
    title: 'Omelete de Forno com Espinafre, Tomate Cereja e Orégano',
    description: 'Preparação fofa assada em refratário, com folhas frescas de espinafre e tomates doces, sem óleo em excesso.',
    ingredients: [
      { name: 'Ovos caipiras', quantity: '4 unidades' },
      { name: 'Folhas de espinafre picadas', quantity: '1 xícara' },
      { name: 'Tomate cereja cortado ao meio', quantity: '8 unidades' },
      { name: 'Azeite de oliva', quantity: '1 colher de sopa' },
      { name: 'Orégano seco', quantity: '1 colher de chá' },
    ],
    steps: [
      { order: 1, instruction: 'Bata os ovos com sal, orégano e azeite com um garfo até espumar levemente.', estimatedTimeMinutes: 3 },
      { order: 2, instruction: 'Incorpore o espinafre e os tomatinhos cereja cortados.', estimatedTimeMinutes: 2 },
      { order: 3, instruction: 'Despeje em um refratário untado e asse a 180°C por 15 minutos até dourar e inflar.', estimatedTimeMinutes: 15 },
    ],
    tags: ['vegetariano', 'sem-gluten', 'low-carb', 'Rápido', 'cafe-da-manha', 'jantar'],
    allergens: ['ovo'],
    textureTags: ['macio'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 20,
    servings: 2,
    imageUrl: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1482049016688-2d3e1b311543?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [PUBLIC_SAMPLE_VIDEO_URL],
    nutrition: {
      calories: '190 kcal',
      carbs: '4g',
      protein: '16g',
      fat: '12g',
      fiber: '2g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 16. Panqueca de Aveia e Banana com Canela
  {
    title: 'Panqueca de Aveia e Banana com Canela',
    description: 'Panquecas douradas e macias feitas com banana madura, aveia e ovos, naturalmente doces sem açúcar adicionado.',
    ingredients: [
      { name: 'Banana madura amassada', quantity: '1 unidade' },
      { name: 'Ovos', quantity: '2 unidades' },
      { name: 'Farinha de aveia sem glúten', quantity: '4 colheres de sopa' },
      { name: 'Canela em pó', quantity: '1 colher de café' },
      { name: 'Óleo de coco para untar', quantity: '1 colher de chá' },
    ],
    steps: [
      { order: 1, instruction: 'Amasse bem a banana com garfo e misture os ovos batidos.', estimatedTimeMinutes: 3 },
      { order: 2, instruction: 'Adicione a farinha de aveia e a canela até formar massa homogênea.', estimatedTimeMinutes: 2 },
      { order: 3, instruction: 'Aqueça uma frigideira untada em fogo baixo e doure pequenas porções por 2 minutos de cada lado.', estimatedTimeMinutes: 6 },
    ],
    tags: ['sem-gluten', 'sem-lactose', 'cafe-da-manha', 'sem-acucar', 'fitness', 'lanche'],
    allergens: ['ovo'],
    textureTags: ['macio'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 11,
    servings: 2,
    imageUrl: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [DEMO_STEP_VIDEO_URL],
    nutrition: {
      calories: '230 kcal',
      carbs: '36g',
      protein: '9g',
      fat: '5g',
      fiber: '5g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 17. Strogonoff Leve de Frango com Leite de Coco e Cogumelos
  {
    title: 'Strogonoff Leve de Frango com Leite de Coco e Cogumelos',
    description: 'Versão saudável e sem lactose do clássico estrogonofe, com molho de tomate caseiro e cogumelos Paris frescos.',
    ingredients: [
      { name: 'Peito de frango em cubos', quantity: '400g' },
      { name: 'Cogumelos Paris frescos fatiados', quantity: '150g' },
      { name: 'Leite de coco culinário cremoso', quantity: '200ml' },
      { name: 'Molho de tomate caseiro', quantity: '3 colheres de sopa' },
      { name: 'Mostarda dijon amarela', quantity: '1 colher de sopa' },
      { name: 'Azeite de oliva', quantity: '2 colheres de sopa' },
    ],
    steps: [
      { order: 1, instruction: 'Doure os cubos de frango no azeite quente com alho e cebola por 8 minutos.', estimatedTimeMinutes: 8 },
      { order: 2, instruction: 'Acrescente os cogumelos fatiados e cozinhe por mais 3 minutos.', estimatedTimeMinutes: 3 },
      { order: 3, instruction: 'Adicione o molho de tomate, a mostarda e o leite de coco, deixando apurar em fogo brando.', estimatedTimeMinutes: 6 },
      { order: 4, instruction: 'Ajuste o sal e sirva com arroz integral ou batata assada.', estimatedTimeMinutes: 2 },
    ],
    tags: ['sem-gluten', 'sem-lactose', 'almoco', 'proteico', 'brasileiro', 'conforto'],
    allergens: [],
    textureTags: ['macio', 'pastoso'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 19,
    servings: 4,
    imageUrl: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [PUBLIC_SAMPLE_VIDEO_URL],
    nutrition: {
      calories: '320 kcal',
      carbs: '12g',
      protein: '36g',
      fat: '14g',
      fiber: '3g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 18. Ceviche Peruano de Peixe Branco com Batata-Doce e Milho
  {
    title: 'Ceviche Peruano de Peixe Branco com Batata-Doce e Milho',
    description: 'Peixe branco fresco marinado em suco de limão e pimenta dedo-de-moça, servido com batata-doce cozida e coentro.',
    ingredients: [
      { name: 'Filé de peixe branco fresco (tilápia ou robalo) em cubos', quantity: '300g' },
      { name: 'Suco de limão taiti espremido na hora', quantity: '1/2 xícara' },
      { name: 'Cebola roxa cortada em tiras finas', quantity: '1/2 unidade' },
      { name: 'Batata-doce cozida em rodelas', quantity: '1 unidade' },
      { name: 'Coentro fresco picado', quantity: '2 colheres de sopa' },
      { name: 'Milho verde cozido', quantity: '1/2 xícara' },
    ],
    steps: [
      { order: 1, instruction: 'Coloque o peixe em cubos em uma tigela gelada com sal e a cebola roxa fininha.', estimatedTimeMinutes: 4 },
      { order: 2, instruction: 'Despeje o suco de limão e misture delicadamente, deixando marinar por 5 minutos.', estimatedTimeMinutes: 5 },
      { order: 3, instruction: 'Adicione o coentro e sirva acompanhado das rodelas de batata-doce e milho.', estimatedTimeMinutes: 3 },
    ],
    tags: ['sem-gluten', 'sem-lactose', 'peixe', 'refrescante', 'almoco', 'gourmet'],
    allergens: ['peixe'],
    textureTags: ['macio', 'crocante'],
    difficultyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
    estimatedTimeMinutes: 12,
    servings: 2,
    imageUrl: 'https://images.unsplash.com/photo-1535400255456-984241443b29?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [DEMO_STEP_VIDEO_URL],
    nutrition: {
      calories: '210 kcal',
      carbs: '19g',
      protein: '28g',
      fat: '3g',
      fiber: '2g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 19. Mousse de Cacau 70% com Abacate e Raspas de Laranja
  {
    title: 'Mousse de Cacau 70% com Abacate e Raspas de Laranja',
    description: 'Sobremesa aveludada e cremosa rica em gorduras boas e antioxidantes, sem laticínios e adoçada com melado de cana.',
    ingredients: [
      { name: 'Abacate maduro', quantity: '1 unidade' },
      { name: 'Cacau em pó 70% ou 100%', quantity: '4 colheres de sopa' },
      { name: 'Melado de cana ou xarope de bordo', quantity: '3 colheres de sopa' },
      { name: 'Extrato de baunilha', quantity: '1 colher de chá' },
      { name: 'Raspas de laranja fresca', quantity: '1 colher de café' },
    ],
    steps: [
      { order: 1, instruction: 'Retire a polpa do abacate maduro e coloque no processador ou liquidificador.', estimatedTimeMinutes: 2 },
      { order: 2, instruction: 'Adicione o cacau em pó, o melado e a baunilha, batendo até virar um creme brilhante e homogêneo.', estimatedTimeMinutes: 4 },
      { order: 3, instruction: 'Leve à geladeira por 30 minutos e finalize com as raspas de laranja antes de servir.', estimatedTimeMinutes: 4 },
    ],
    tags: ['vegano', 'sem-gluten', 'sem-lactose', 'sobremesa', 'pastoso', 'antioxidante'],
    allergens: [],
    textureTags: ['pastoso', 'macio'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 10,
    servings: 3,
    imageUrl: 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [PUBLIC_SAMPLE_VIDEO_URL],
    nutrition: {
      calories: '195 kcal',
      carbs: '21g',
      protein: '3g',
      fat: '12g',
      fiber: '6g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 20. Quiche Low Carb de Alho-Poró com Massa de Farinha de Amêndoas
  {
    title: 'Quiche Low Carb de Alho-Poró com Massa de Farinha de Amêndoas',
    description: 'Torta aberta crocante com massa à base de amêndoas e recheio aveludado de alho-poró refogado e ovos.',
    ingredients: [
      { name: 'Farinha de amêndoas', quantity: '1.5 xícara' },
      { name: 'Manteiga clarificada (ghee) gelada', quantity: '3 colheres de sopa' },
      { name: 'Alho-poró fatiado', quantity: '2 talos' },
      { name: 'Ovos caipiras batidos', quantity: '3 unidades' },
      { name: 'Leite vegetal ou creme sem lactose', quantity: '1/2 xícara' },
      { name: 'Azeite de oliva', quantity: '1 colher de sopa' },
    ],
    steps: [
      { order: 1, instruction: 'Misture a farinha de amêndoas com o ghee e uma pitada de sal até formar massa que forre a forma.', estimatedTimeMinutes: 5 },
      { order: 2, instruction: 'Asse a massa a 180°C por 10 minutos para firmar.', estimatedTimeMinutes: 10 },
      { order: 3, instruction: 'Refogue o alho-poró no azeite até murchar e misture com os ovos batidos e o leite vegetal.', estimatedTimeMinutes: 5 },
      { order: 4, instruction: 'Despeje o recheio na massa pré-assada e volte ao forno por 25 minutos até dourar.', estimatedTimeMinutes: 25 },
    ],
    tags: ['vegetariano', 'sem-gluten', 'low-carb', 'jantar', 'gourmet'],
    allergens: ['amendoa', 'ovo'],
    textureTags: ['crocante', 'macio'],
    difficultyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
    estimatedTimeMinutes: 45,
    servings: 4,
    imageUrl: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?auto=format&fit=crop&w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [DEMO_STEP_VIDEO_URL],
    nutrition: {
      calories: '340 kcal',
      carbs: '8g',
      protein: '14g',
      fat: '28g',
      fiber: '4g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 21. Tapioca Recheada com Coco e Banana Caramelizada
  {
    title: 'Tapioca Recheada com Coco e Banana Caramelizada',
    description: 'Café da manhã brasileiro naturalmente sem glúten e zero lactose, pronto em menos de 15 minutos com textura macia e crocante.',
    ingredients: [
      { name: 'Goma de tapioca hidratada', quantity: '4 colheres de sopa' },
      { name: 'Banana nanica fatiada', quantity: '1 unidade' },
      { name: 'Coco ralado fresco sem açúcar', quantity: '2 colheres de sopa' },
      { name: 'Canela em pó', quantity: '1 pitada' },
      { name: 'Óleo de coco ou azeite suave', quantity: '1 colher de chá' },
    ],
    steps: [
      { order: 1, instruction: 'Caramelize as rodelas de banana em frigideira antiaderente com óleo de coco e canela.', estimatedTimeMinutes: 4, videoUrl: DEMO_STEP_VIDEO_URL },
      { order: 2, instruction: 'Peneire a goma de tapioca na frigideira aquecida cobrindo todo o fundo de modo uniforme.', estimatedTimeMinutes: 3, videoUrl: DEMO_MAIN_VIDEO_URL },
      { order: 3, instruction: 'Adicione o coco ralado e a banana caramelizada em uma metade, dobre ao meio e sirva.', estimatedTimeMinutes: 2 },
    ],
    tags: ['vegano', 'sem-gluten', 'zero-lactose', 'rapida', 'cafe-da-manha'],
    allergens: [],
    textureTags: ['macio'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 12,
    servings: 1,
    imageUrl: 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [DEMO_STEP_VIDEO_URL],
    nutrition: {
      calories: '265 kcal',
      carbs: '52g',
      protein: '3g',
      fat: '5g',
      fiber: '4g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 22. Crepioca Proteica de Espinafre e Tomate Confitado
  {
    title: 'Crepioca Proteica de Espinafre e Tomate Confitado',
    description: 'Opção rápida, rica em proteínas, sem glúten e sem lactose para almoço leve ou pré-treino.',
    ingredients: [
      { name: 'Ovo caipira', quantity: '2 unidades' },
      { name: 'Goma de tapioca', quantity: '2 colheres de sopa' },
      { name: 'Folhas de espinafre fresco', quantity: '1 xícara' },
      { name: 'Tomate cereja cortado ao meio', quantity: '8 unidades' },
      { name: 'Azeite de oliva e orégano', quantity: '1 colher de sopa' },
    ],
    steps: [
      { order: 1, instruction: 'Bata os ovos com a goma de tapioca e uma pitada de sal até homogeneizar.', estimatedTimeMinutes: 2, videoUrl: DEMO_STEP_VIDEO_URL },
      { order: 2, instruction: 'Salteie o espinafre e os tomates cereja com azeite e orégano na frigideira.', estimatedTimeMinutes: 4 },
      { order: 3, instruction: 'Despeje a mistura da crepioca por cima, tampe por 3 minutos e dobre.', estimatedTimeMinutes: 4, videoUrl: DEMO_MAIN_VIDEO_URL },
    ],
    tags: ['sem-gluten', 'zero-lactose', 'proteico', 'rapida', 'almoco'],
    allergens: ['ovo'],
    textureTags: ['macio'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 15,
    servings: 1,
    imageUrl: 'https://images.unsplash.com/photo-1482049016688-2d3e1b311543?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: PUBLIC_SAMPLE_VIDEO_URL,
    videos: [DEMO_MAIN_VIDEO_URL],
    nutrition: {
      calories: '295 kcal',
      carbs: '26g',
      protein: '16g',
      fat: '14g',
      fiber: '3g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 23. Nhoque de Batata-Doce Roxa ao Molho Pesto de Manjericão
  {
    title: 'Nhoque de Batata-Doce Roxa ao Molho Pesto de Manjericão',
    description: 'Massa artesanal vibrante sem glúten e sem laticínios com textura macia e pesto aromático.',
    ingredients: [
      { name: 'Batata-doce roxa cozida e amassada', quantity: '400g' },
      { name: 'Farinha de arroz integral', quantity: '3/4 de xícara' },
      { name: 'Folhas frescas de manjericão', quantity: '1 xícara' },
      { name: 'Azeite de oliva extravirgem', quantity: '1/3 de xícara' },
      { name: 'Alho assado', quantity: '1 dente' },
    ],
    steps: [
      { order: 1, instruction: 'Misture o purê morno de batata-doce roxa com a farinha de arroz até formar massa macia.', estimatedTimeMinutes: 8, videoUrl: DEMO_STEP_VIDEO_URL },
      { order: 2, instruction: 'Enrole cordões e corte os nhoques; cozinhe em água fervente até subirem à superfície.', estimatedTimeMinutes: 6 },
      { order: 3, instruction: 'Bata o manjericão com azeite, alho e sal e envolva os nhoques quentes.', estimatedTimeMinutes: 4, videoUrl: DEMO_MAIN_VIDEO_URL },
    ],
    tags: ['vegano', 'sem-gluten', 'zero-lactose', 'jantar', 'textura-macia'],
    allergens: [],
    textureTags: ['macio', 'pastoso'],
    difficultyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
    estimatedTimeMinutes: 30,
    servings: 3,
    imageUrl: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [DEMO_STEP_VIDEO_URL],
    nutrition: {
      calories: '355 kcal',
      carbs: '54g',
      protein: '5g',
      fat: '13g',
      fiber: '6g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 24. Cookie Macio de Aveia, Tahine e Gotas de Cacau
  {
    title: 'Cookie Macio de Aveia, Tahine e Gotas de Cacau',
    description: 'Cookies funcionais assados em 12 minutos, sem farinha de trigo, sem lactose e ricos em fibras.',
    ingredients: [
      { name: 'Aveia em flocos finos certificada sem glúten', quantity: '1.5 xícara' },
      { name: 'Tahine (pasta de gergelim)', quantity: '1/2 xícara' },
      { name: 'Melado de cana ou xarope de bordo', quantity: '1/3 de xícara' },
      { name: 'Gotas de chocolate 70% sem leite', quantity: '1/2 xícara' },
      { name: 'Fermento químico', quantity: '1 colher de chá' },
    ],
    steps: [
      { order: 1, instruction: 'Misture o tahine com o melado até formar creme uniforme e adicione a aveia e o fermento.', estimatedTimeMinutes: 5, videoUrl: DEMO_STEP_VIDEO_URL },
      { order: 2, instruction: 'Incorpore as gotas de cacau, modele bolinhas achatadas na assadeira e leve a 180°C.', estimatedTimeMinutes: 12 },
    ],
    tags: ['vegano', 'sem-gluten', 'zero-lactose', 'sobremesa', 'rapida'],
    allergens: ['gergelim'],
    textureTags: ['macio'],
    difficultyLevel: CulinaryLiteracyLevel.BEGINNER,
    estimatedTimeMinutes: 18,
    servings: 8,
    imageUrl: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [DEMO_STEP_VIDEO_URL],
    nutrition: {
      calories: '185 kcal',
      carbs: '22g',
      protein: '4g',
      fat: '9g',
      fiber: '3g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },

  // 25. Escondidinho Cremoso de Mandioca com Cogumelos e Ervas
  {
    title: 'Escondidinho Cremoso de Mandioca com Cogumelos e Ervas',
    description: 'Conforto brasileiro 100% vegetal com purê aveludado de aipim e recheio proteico de cogumelos salteados.',
    ingredients: [
      { name: 'Mandioca cozida sem fio', quantity: '600g' },
      { name: 'Leite de coco culinário', quantity: '100ml' },
      { name: 'Cogumelos shimeji e paris fatiados', quantity: '300g' },
      { name: 'Alho-poró em rodelas finas', quantity: '1 talo' },
      { name: 'Azeite de oliva e cheiro-verde', quantity: '2 colheres de sopa' },
    ],
    steps: [
      { order: 1, instruction: 'Amasse a mandioca quente com o leite de coco até obter purê liso e cremoso.', estimatedTimeMinutes: 8, videoUrl: DEMO_STEP_VIDEO_URL },
      { order: 2, instruction: 'Salteie o alho-poró e os cogumelos em azeite bem quente até dourar.', estimatedTimeMinutes: 7 },
      { order: 3, instruction: 'Monte em refratário intercalando o refogado e o purê; gratine por 12 minutos.', estimatedTimeMinutes: 12, videoUrl: DEMO_MAIN_VIDEO_URL },
    ],
    tags: ['vegano', 'sem-gluten', 'zero-lactose', 'almoco', 'jantar'],
    allergens: [],
    textureTags: ['pastoso', 'macio'],
    difficultyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
    estimatedTimeMinutes: 35,
    servings: 4,
    imageUrl: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: DEMO_MAIN_VIDEO_URL,
    videos: [DEMO_STEP_VIDEO_URL, PUBLIC_SAMPLE_VIDEO_URL],
    nutrition: {
      calories: '310 kcal',
      carbs: '44g',
      protein: '8g',
      fat: '11g',
      fiber: '6g',
    },
    isOfficial: true,
    authorName: 'Tempera Oficial',
  },
];

async function runSeed() {
  console.log('🌱 Iniciando seed idempotente de receitas oficiais com suporte a vídeos...');

  initializeFirebase();
  await ensureSeedVideosUploaded();
  console.log('🎬 Vídeos demonstrativos carregados no Firebase Storage Emulator.');

  const db = getDb();
  let createdCount = 0;
  let updatedCount = 0;

  for (const recipe of sampleRecipes) {
    const titleLower = normalizeSeedTitle(recipe.title);
    const existingSnap = await db
      .collection('recipes')
      .where('titleLower', '==', titleLower)
      .limit(1)
      .get();

    if (existingSnap.empty) {
      const created = await recipesService.create(recipe, SEED_AUTHOR_UID, true, 'Tempera Oficial');
      createdCount++;
      console.log(`✅ [Nova] "${created.title}"${created.videoUrl ? ' (com vídeo)' : ''}`);
    } else {
      const doc = existingSnap.docs[0];
      const existingData = doc.data() as Record<string, any>;
      if (
        (!existingData.images?.length && recipe.images?.length) ||
        (!existingData.videoUrl && recipe.videoUrl) ||
        (!existingData.videos?.length && recipe.videos?.length)
      ) {
        await doc.ref.set(
          {
            images: recipe.images ?? existingData.images ?? [],
            videoUrl: recipe.videoUrl ?? existingData.videoUrl ?? null,
            videos: recipe.videos ?? existingData.videos ?? [],
            steps: recipe.steps,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
        updatedCount++;
        console.log(`🔄 [Atualizada com mídia] "${recipe.title}"`);
      }
    }
  }

  console.log(`🎉 Seed finalizada! Novas: ${createdCount} | Atualizadas com vídeo: ${updatedCount} | Total no catálogo padrão: ${sampleRecipes.length}`);
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('❌ Erro durante a execução do Seed de receitas:', err);
  process.exit(1);
});
