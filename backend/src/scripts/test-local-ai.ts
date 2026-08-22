import { aiService } from '../modules/ai/ai.service.js';
import { CulinaryLiteracyLevel, UserRole, type UserProfile } from '../modules/auth/auth.schema.js';
import { env } from '../config/env.js';

async function testLocalAi() {
  console.log('\n========================================');
  console.log('🤖 TESTE DA INTELIGÊNCIA ARTIFICIAL LOCAL (TEMPERA)');
  console.log('========================================');
  console.log(`📍 Provedor configurado: ${env.AI_PROVIDER}`);
  console.log(`📍 URL do Ollama: ${env.OLLAMA_BASE_URL}`);
  console.log(`📍 Modelo ativo: ${env.OLLAMA_MODEL}\n`);

  // 1. Verificar conectividade com o Ollama
  console.log('1️⃣ Verificando conexão com o Ollama...');
  try {
    const res = await fetch('http://localhost:11434/api/tags');
    if (!res.ok) {
      throw new Error(`Ollama respondeu com status ${res.status}`);
    }
    const data = (await res.json()) as { models?: Array<{ name: string }> };
    const modelNames = data.models?.map((m) => m.name) || [];
    console.log(`   ✅ Ollama online! Modelos instalados: ${modelNames.join(', ')}`);

    const hasConfiguredModel = modelNames.some((m) => m.includes(env.OLLAMA_MODEL));
    if (!hasConfiguredModel) {
      console.warn(`   ⚠️ Atenção: O modelo '${env.OLLAMA_MODEL}' não foi encontrado na lista. Execute: ollama pull ${env.OLLAMA_MODEL}`);
    }
  } catch (err: any) {
    console.error(`   ❌ Erro ao conectar ao Ollama: ${err.message}`);
    console.error('   💡 Dica: Certifique-se de que o Ollama está rodando com: ollama serve\n');
    process.exit(1);
  }

  // 2. Testar Dica Rápida do Mascote Nano
  console.log('\n2️⃣ Testando Dica Culinária do Mascote Nano...');
  const startNano = Date.now();
  try {
    const nanoResult = await aiService.getNanoTip({
      topic: 'como cortar cebola sem chorar',
    });
    const durationNano = ((Date.now() - startNano) / 1000).toFixed(2);
    console.log(`   ✅ Dica gerada em ${durationNano}s:`);
    console.log(`   💡 Dica: "${nanoResult.tip}"`);
    if (nanoResult.safetyWarning) {
      console.log(`   ⚠️ Aviso: "${nanoResult.safetyWarning}"`);
    }
  } catch (err: any) {
    console.error(`   ❌ Erro na dica do Nano: ${err.message}`);
  }

  // 3. Testar Geladeira Inteligente com Perfil do Usuário
  console.log('\n3️⃣ Testando Geladeira Inteligente (Geração de Receita Completa)...');
  const mockProfile: UserProfile = {
    uid: 'test-user',
    email: 'teste@tempera.com.br',
    displayName: 'Chef Teste',
    photoURL: null,
    birthDate: null,
    role: UserRole.USER,
    culinaryLiteracyLevel: CulinaryLiteracyLevel.BEGINNER,
    diseases: [],
    diets: [],
    dietaryRestrictions: ['lactose'],
    textureAversions: [],
    completedRecipesCount: 0,
    achievements: [],
    accessibilitySettings: {
      voiceControlEnabled: false,
      gestureControlEnabled: false,
      highContrastMode: false,
      largeFont: false,
    },
    favoriteIngredients: ['ovos'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const startFridge = Date.now();
  try {
    const recipeResult = await aiService.generateRecipeFromFridge(
      {
        ingredients: ['ovos', 'tomate', 'manjericão'],
        mealType: 'almoço rápido',
        maxTimeMinutes: 20,
      },
      mockProfile
    );
    const durationFridge = ((Date.now() - startFridge) / 1000).toFixed(2);
    console.log(`   ✅ Receita gerada em ${durationFridge}s:`);
    console.log(`   🍳 Título: ${recipeResult.title}`);
    console.log(`   📝 Descrição: ${recipeResult.description}`);
    console.log(`   ⏱️ Tempo estimado: ${recipeResult.estimatedTimeMinutes} min | Dificuldade: ${recipeResult.difficultyLevel}`);
    console.log(`   🥗 Ingredientes (${recipeResult.ingredients.length}): ${recipeResult.ingredients.map((i) => `${i.name} (${i.quantity})`).join(', ')}`);
    console.log(`   📋 Passos (${recipeResult.steps.length}):`);
    recipeResult.steps.forEach((s) => console.log(`      Passo ${s.order + 1}: ${s.instruction}`));
    console.log(`   🥑 Dica do Nano: "${recipeResult.nanoTip}"`);
  } catch (err: any) {
    console.error(`   ❌ Erro na geração da receita: ${err.message}`);
  }

  console.log('\n========================================');
  console.log('🎉 TESTE CONCLUÍDO COM SUCESSO!');
  console.log('========================================\n');
}

testLocalAi().catch((err) => {
  console.error('❌ Falha fatal no teste:', err);
  process.exit(1);
});
