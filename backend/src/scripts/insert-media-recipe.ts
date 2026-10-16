import { initializeFirebase } from '../config/firebase.js';
import { recipesService } from '../modules/recipes/recipes.service.js';
import { CulinaryLiteracyLevel } from '../modules/auth/auth.schema.js';
import type { CreateRecipeDTO } from '../modules/recipes/recipes.schema.js';

if (!process.env.FIRESTORE_EMULATOR_HOST && !process.env.FIREBASE_PROJECT_ID) {
  process.env.FIRESTORE_EMULATOR_HOST = 'localhost:8080';
  process.env.FIREBASE_AUTH_EMULATOR_HOST = 'localhost:9099';
  process.env.FIREBASE_STORAGE_EMULATOR_HOST = 'localhost:9199';
  process.env.FIREBASE_PROJECT_ID = 'tempera-b2025';
}

const SEED_AUTHOR_UID = 'tempera-team-admin-uid';

const mediaRichRecipe: CreateRecipeDTO = {
  title: 'Risoto Cremoso de Cogumelos & Ervas Frescas (Com Galeria & Vídeos)',
  description:
    'Receita sofisticada, 100% vegetal e inclusiva (sem glúten e sem lactose). Acompanha galeria completa com múltiplas fotos do preparo e vídeos demonstrativos de cada técnica na cozinha!',
  ingredients: [
    { name: 'Arroz arbóreo especial para risoto', quantity: '2 xícaras' },
    { name: 'Cogumelos frescos (Shimeji e Paris) fatiados', quantity: '350g' },
    { name: 'Caldo caseiro de legumes aromático e aquecido', quantity: '1 litro' },
    { name: 'Azeite de oliva extravirgem', quantity: '3 colheres de sopa' },
    { name: 'Cebola roxa picada em cubinhos', quantity: '1 unidade' },
    { name: 'Alho laminado fininho', quantity: '3 dentes' },
    { name: 'Creme aveludado de castanhas para finalização', quantity: '1/2 xícara' },
    { name: 'Ervas frescas picadas (tomilho, alecrim e salsinha)', quantity: '2 colheres de sopa' },
  ],
  steps: [
    {
      order: 1,
      instruction:
        'Aqueça o azeite em uma panela de fundo grosso e doure a cebola e o alho até ficarem translúcidos e perfumados.',
      estimatedTimeMinutes: 4,
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    },
    {
      order: 2,
      instruction:
        'Acrescente os cogumelos frescos fatiados e salteie em fogo alto por 5 minutos até dourarem sem soltar água excessiva.',
      estimatedTimeMinutes: 5,
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    },
    {
      order: 3,
      instruction:
        'Adicione o arroz arbóreo e refogue por 2 minutos até que os grãos fiquem levemente perolados e brilhantes.',
      estimatedTimeMinutes: 3,
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    },
    {
      order: 4,
      instruction:
        'Vá adicionando o caldo de legumes fervente, concha por concha, mexendo lentamente com espátula até o arroz atingir ponto al dente cremoso.',
      estimatedTimeMinutes: 18,
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    },
    {
      order: 5,
      instruction:
        'Desligue o fogo, incorpore o creme de castanhas e as ervas frescas para aveludar e dar brilho. Sirva imediatamente!',
      estimatedTimeMinutes: 5,
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    },
  ],
  tags: ['vegano', 'sem-gluten', 'sem-lactose', 'jantar', 'gourmet', 'rico-em-fibras', 'conforto'],
  allergens: [],
  textureTags: ['cremoso', 'aveludado', 'macio'],
  difficultyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
  estimatedTimeMinutes: 35,
  servings: 4,
  imageUrl: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=800&q=80',
  images: [
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
  ],
  videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  videos: [
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
  ],
  nutrition: {
    calories: '310 kcal',
    carbs: '42g',
    protein: '11g',
    fat: '9g',
    fiber: '6g',
  },
  isOfficial: true,
  authorName: 'Tempera Oficial',
};

async function main() {
  console.log('🚀 Inserindo receita multimídia completa no Firestore...');
  initializeFirebase();

  const created = await recipesService.create(mediaRichRecipe, SEED_AUTHOR_UID, true, 'Tempera Oficial');
  console.log(`✨ Receita criada com sucesso no Firestore!`);
  console.log(`   ID: ${created.id}`);
  console.log(`   Título: "${created.title}"`);
  console.log(`   Foto de Capa: ${created.imageUrl}`);
  console.log(`   Total de Fotos da Galeria: ${(created.images?.length || 0) + 1}`);
  console.log(`   Vídeo Geral (Trailer): ${created.videoUrl}`);
  console.log(`   Vídeos Adicionais: ${created.videos?.length || 0}`);
  console.log(`   Passos com vídeo: ${created.steps.filter((s) => s.videoUrl).length}`);

  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Falha ao inserir receita multimídia:', err);
  process.exit(1);
});
