export interface IngredientItem {
  item: string;
  amount: string;
}

export interface CookingStep {
  stepNumber: number;
  title: string;
  description: string;
  duration?: string;
  tip?: string;
}

export interface NutritionInfo {
  carbs: string;
  protein: string;
  fat: string;
  fiber: string;
}

export interface RecipeItem {
  id: string;
  title: string;
  category: string;
  country?: string;
  sourceUrl?: string;
  time: string;
  difficulty: 'Fácil' | 'Intermediário' | 'Avançado';
  calories: string;
  servings: number;
  rating: number;
  reviewsCount: number;
  tags: string[];
  backgroundColor: string;
  imageUrl: string;
  images?: string[];
  videoUrl: string;
  videos?: string[];
  description: string;
  author: {
    name: string;
    avatar: string;
    role: string;
  };
  ingredients: IngredientItem[];
  steps: CookingStep[];
  nutrition: NutritionInfo;
}

export const MOCK_RECIPES: RecipeItem[] = [
  {
    id: '1',
    title: 'Frango Grelhado Supremo com Ervas & Purê de Mandioquinha',
    category: 'Almoço Saudável',
    time: '20 min',
    difficulty: 'Fácil',
    calories: '380 kcal',
    servings: 2,
    rating: 4.9,
    reviewsCount: 142,
    tags: ['Zero Lactose', 'Sem Glúten', 'Proteico', 'Baixo Carbo'],
    backgroundColor: '#FEF3C7',
    imageUrl: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    videos: ['https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'],
    description: 'Filé de frango marinado em ervas aromáticas e limão siciliano, grelhado à perfeição e servido sobre um cremoso purê de mandioquinha rústica.',
    author: {
      name: 'Chef Helena Luz',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
      role: 'Nutricionista Culinária',
    },
    ingredients: [
      { item: 'Peito de frango em filés', amount: '350g' },
      { item: 'Mandioquinha (batata-baroa) cozida', amount: '400g' },
      { item: 'Azeite de oliva extra virgem', amount: '2 colheres (sopa)' },
      { item: 'Alho picado e ervas finas', amount: '1 colher (sopa)' },
      { item: 'Limão siciliano (suco e raspas)', amount: '1 unidade' },
      { item: 'Sal rosa e pimenta-do-reino', amount: 'A gosto' },
    ],
    steps: [
      { stepNumber: 1, title: 'Marinar o Frango', description: 'Tempere os filés de frango com o suco de limão siciliano, alho picado, ervas finas, sal e azeite. Deixe descansar por 10 minutos.', duration: '10 min' },
      { stepNumber: 2, title: 'Preparar o Purê', description: 'Amasse a mandioquinha ainda bem quente com um garfo, adicionando 1 colher de azeite e uma pitada de sal até formar um purê macio.', duration: '5 min' },
      { stepNumber: 3, title: 'Grelhar na Frigideira', description: 'Aqueça uma frigideira antiaderente em fogo alto. Grelhe os filés por 4 minutos de cada lado até dourarem.', duration: '8 min' },
      { stepNumber: 4, title: 'Montagem e Servir', description: 'Acomode uma generosa porção de purê no prato, disponha o filé grelhado fatiado e decore com ramos de tomilho fresco.', duration: '2 min' },
    ],
    nutrition: { carbs: '32g', protein: '42g', fat: '11g', fiber: '4.5g' },
  },
  {
    id: '2',
    title: 'Moqueca Capixaba Vegana de Banana da Terra & Palmito',
    category: 'Jantar Especial',
    country: 'Brasil',
    time: '30 min',
    difficulty: 'Intermediário',
    calories: '320 kcal',
    servings: 3,
    rating: 4.8,
    reviewsCount: 98,
    tags: ['Vegano', 'Anti-inflamatório', 'Sem Glúten', 'Zero Lactose'],
    backgroundColor: '#DCFCE7',
    imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    videos: ['https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4'],
    description: 'Um clássico brasileiro adaptado de forma saudável e aromática, feito em panela de barro com leite de coco natural, pimentões coloridos e dendê.',
    author: {
      name: 'Chef Gabriel Silva',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      role: 'Especialista em Cozinha Tropical',
    },
    ingredients: [
      { item: 'Bananas da terra maduras em rodelas', amount: '2 unidades' },
      { item: 'Palmito pupunha fresco em rodelas', amount: '1 vidro (300g)' },
      { item: 'Leite de coco artesanal', amount: '200ml' },
      { item: 'Pimentões vermelho e amarelo em tiras', amount: '2 unidades' },
      { item: 'Tomates maduros fatiados', amount: '2 unidades' },
      { item: 'Azeite de dendê e coentro fresco', amount: '1 colher (sopa)' },
    ],
    steps: [
      { stepNumber: 1, title: 'Refogar a Base Aromática', description: 'Em uma panela de barro ou fundo grosso, aqueça o azeite de dendê e refogue a cebola, alho e pimentões por 5 minutos.', duration: '5 min' },
      { stepNumber: 2, title: 'Montar as Camadas', description: 'Disponha as rodelas de banana da terra e o palmito alternando com fatias de tomate e pimentões.', duration: '5 min' },
      { stepNumber: 3, title: 'Cozimento em Fogo Brando', description: 'Regue tudo com o leite de coco, tampe a panela e deixe cozinhar em fogo baixo por 15 minutos até a banana ficar macia.', duration: '15 min' },
      { stepNumber: 4, title: 'Finalização', description: 'Salpique bastante coentro picado e sirva bem quente acompanhado de farofa de dendê ou arroz integral.', duration: '2 min' },
    ],
    nutrition: { carbs: '48g', protein: '6g', fat: '14g', fiber: '7.2g' },
  },
  {
    id: '3',
    title: 'Smoothie Bowl Antioxidante de Frutas Vermelhas & Chia',
    category: 'Café da Manhã',
    time: '10 min',
    difficulty: 'Fácil',
    calories: '210 kcal',
    servings: 1,
    rating: 5.0,
    reviewsCount: 215,
    tags: ['Dieta MIND', 'Zero Lactose', 'Energético', 'Vegano'],
    backgroundColor: '#FCE7F3',
    imageUrl: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    videos: ['https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4'],
    description: 'Smoothie cremoso e super denso batido com açaí puro, morangos e mirtilos congelados, servido com toppings crocantes de granola e coco.',
    author: {
      name: 'Dra. Camila Nogueira',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80',
      role: 'Nutricionista Funcional',
    },
    ingredients: [
      { item: 'Frutas vermelhas congeladas', amount: '1.5 xícara' },
      { item: 'Banana nanica congelada', amount: '1 unidade' },
      { item: 'Leite vegetal de amêndoas', amount: '80ml' },
      { item: 'Sementes de chia', amount: '1 colher (sopa)' },
      { item: 'Granola sem açúcar e lascas de coco', amount: '2 colheres (sopa)' },
    ],
    steps: [
      { stepNumber: 1, title: 'Bater as Frutas Congeladas', description: 'Coloque as frutas vermelhas, a banana congelada e o leite vegetal no liquidificador.', duration: '3 min' },
      { stepNumber: 2, title: 'Texturizar', description: 'Bata utilizando a função pulsar até virar um creme homogêneo.', duration: '4 min' },
      { stepNumber: 3, title: 'Decoração e Servir', description: 'Despeje em uma tigela gelada e monte fileiras decorativas com granola e chia.', duration: '3 min' },
    ],
    nutrition: { carbs: '38g', protein: '5g', fat: '4.5g', fiber: '8.0g' },
  },
  {
    id: '4',
    title: 'Risoto Cremoso de Cogumelos Shimeji & Cúrcuma Pura',
    category: 'Jantar Gourmet',
    country: 'Itália',
    time: '35 min',
    difficulty: 'Intermediário',
    calories: '410 kcal',
    servings: 2,
    rating: 4.7,
    reviewsCount: 84,
    tags: ['Baixo FODMAP', 'Sem Glúten', 'Chef Special'],
    backgroundColor: '#E0F2FE',
    imageUrl: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    videos: ['https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4'],
    description: 'Um clássico da gastronomia italiana preparado com arroz arbóreo, cogumelos frescos salteados no azeite e o toque dourado da cúrcuma natural.',
    author: {
      name: 'Chef Matheus Serra',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
      role: 'Chef Internacional',
    },
    ingredients: [
      { item: 'Arroz arbóreo italiano', amount: '1 xícara' },
      { item: 'Cogumelos Shimeji e Paris fatiados', amount: '250g' },
      { item: 'Cúrcuma em pó', amount: '1 colher (chá)' },
      { item: 'Caldo de legumes aromático morno', amount: '750ml' },
      { item: 'Azeite de oliva e levedura nutricional', amount: '2 colheres (sopa)' },
    ],
    steps: [
      { stepNumber: 1, title: 'Saltear os Cogumelos', description: 'Em uma frigideira bem quente, salteie os cogumelos fatiados com azeite até dourarem.', duration: '7 min' },
      { stepNumber: 2, title: 'Nacrar o Arroz', description: 'Em uma caçarola, toste o arroz arbóreo no azeite com a cúrcuma por 2 minutos.', duration: '3 min' },
      { stepNumber: 3, title: 'Adicionar Caldo Gradualmente', description: 'Verta o caldo quente de legumes concha por concha, mexendo suavemente em movimentos circulares.', duration: '20 min' },
      { stepNumber: 4, title: 'Manteclar e Finalizar', description: 'Desligue o fogo, junte os cogumelos salteados e sirva imediatamente.', duration: '5 min' },
    ],
    nutrition: { carbs: '64g', protein: '11g', fat: '9g', fiber: '3.8g' },
  },
  {
    id: '5',
    title: 'Panquecas Proteicas de Aveia, Cacau 70% & Morango',
    category: 'Lanche FIT',
    time: '12 min',
    difficulty: 'Fácil',
    calories: '290 kcal',
    servings: 1,
    rating: 4.9,
    reviewsCount: 167,
    tags: ['Proteico', 'Sem Glúten', 'Rápido', 'Sem Açúcar'],
    backgroundColor: '#FEE2E2',
    imageUrl: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    videos: ['https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4'],
    description: 'Panquecas fofinhas e chocolatudas enriquecidas com farinha de aveia, cacau 100% alcalino e recheio cremoso de morangos frescos picados.',
    author: {
      name: 'Giovanna Momesso',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      role: 'Chef Pâtissier Saudável',
    },
    ingredients: [
      { item: 'Ovo caipira', amount: '1 unidade' },
      { item: 'Farinha de aveia sem glúten', amount: '3 colheres (sopa)' },
      { item: 'Cacau em pó 70% puro', amount: '1 colher (sopa)' },
      { item: 'Morangos frescos fatiados', amount: '5 unidades' },
      { item: 'Pasta de amendoim integral', amount: '1 colher (sopa)' },
    ],
    steps: [
      { stepNumber: 1, title: 'Preparo da Massa', description: 'Bata o ovo com a farinha de aveia e o cacau até obter uma massa lisa.', duration: '3 min' },
      { stepNumber: 2, title: 'Cozinhar na Frigideira', description: 'Aqueça uma frigideira untada e cozinhe por 2 minutos de cada lado.', duration: '5 min' },
      { stepNumber: 3, title: 'Recheio e Montagem', description: 'Empilhe as panquecas intercalando fatias de morango e pasta de amendoim.', duration: '4 min' },
    ],
    nutrition: { carbs: '30g', protein: '16g', fat: '10g', fiber: '5.5g' },
  },
  {
    id: '6',
    title: 'Sopa Creme de Abóbora Cabotiá com Gengibre & Sementes',
    category: 'Jantar Leve',
    time: '25 min',
    difficulty: 'Fácil',
    calories: '180 kcal',
    servings: 3,
    rating: 4.8,
    reviewsCount: 76,
    tags: ['Anti-inflamatório', 'Baixo Carbo', 'Zero Lactose', 'Vegano'],
    backgroundColor: '#FFEDD5',
    imageUrl: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    videos: ['https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'],
    description: 'Sopa reconfortante e leve feita com abóbora cabotiá assada, toque termo-estimulante de gengibre e sementes de abóbora tostadas.',
    author: {
      name: 'Everton Mancio',
      avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=150&q=80',
      role: 'Especialista em Gastronomia Funcional',
    },
    ingredients: [
      { item: 'Abóbora cabotiá assada', amount: '500g' },
      { item: 'Gengibre fresco ralado', amount: '1 colher (chá)' },
      { item: 'Cebola roxa e alho', amount: '1 unidade cada' },
      { item: 'Água fervente ou caldo', amount: '400ml' },
      { item: 'Sementes de girassol', amount: '2 colheres (sopa)' },
    ],
    steps: [
      { stepNumber: 1, title: 'Refogar os Aromáticos', description: 'Refogue a cebola picada, o alho e o gengibre ralado no azeite até dourar.', duration: '5 min' },
      { stepNumber: 2, title: 'Processar o Creme', description: 'Adicione a abóbora e a água quente. Utilize um mixer até obter um creme veludoso.', duration: '5 min' },
      { stepNumber: 3, title: 'Ajuste de Tempero', description: 'Cozinhe por mais 5 minutos e sirva polvilhado com as sementes tostadas.', duration: '5 min' },
    ],
    nutrition: { carbs: '22g', protein: '4g', fat: '6g', fiber: '4.2g' },
  },
  {
    id: '7',
    title: 'Salada Quente de Quinoa, Grão-de-Bico Rústico & Abacate',
    category: 'Almoço Leve',
    time: '18 min',
    difficulty: 'Fácil',
    calories: '340 kcal',
    servings: 2,
    rating: 4.7,
    reviewsCount: 110,
    tags: ['Proteico', 'Vegano', 'Sem Glúten', 'Rico em Fibras'],
    backgroundColor: '#E9D5FF',
    imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnTheLoose.mp4',
    videos: ['https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4'],
    description: 'Salada completa e saciante com quinoa real cozida, grão-de-bico crocantinho assado com páprica doce e fatias de abacate macio.',
    author: {
      name: 'Hillary Isabelle',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80',
      role: 'Consultora de Plant-Based',
    },
    ingredients: [
      { item: 'Quinoa em grãos cozida', amount: '1 xícara' },
      { item: 'Grão-de-bico cozido', amount: '1 xícara' },
      { item: 'Abacate hass fatiado', amount: '1/2 unidade' },
      { item: 'Tomates-cereja cortados', amount: '10 unidades' },
      { item: 'Páprica defumada e azeite', amount: '1 colher (chá)' },
    ],
    steps: [
      { stepNumber: 1, title: 'Tostar o Grão-de-Bico', description: 'Toste o grão-de-bico com azeite e páprica defumada na frigideira por 8 minutos.', duration: '8 min' },
      { stepNumber: 2, title: 'Misturar os Grãos', description: 'Em uma saladeira grande, junte a quinoa aquecida, tomates e grão-de-bico.', duration: '4 min' },
      { stepNumber: 3, title: 'Montar com Abacate', description: 'Disponha fatias de abacate por cima e regue com suco de limão e azeite.', duration: '3 min' },
    ],
    nutrition: { carbs: '42g', protein: '13g', fat: '12g', fiber: '9.5g' },
  },
  {
    id: '8',
    title: 'Poke Bowl Fit de Salmão, Manga Fresca & Gergelim',
    category: 'Prato Asiático',
    country: 'Estados Unidos (Havaí)',
    time: '15 min',
    difficulty: 'Fácil',
    calories: '430 kcal',
    servings: 1,
    rating: 5.0,
    reviewsCount: 320,
    tags: ['Ômega 3', 'Proteico', 'Sem Glúten', 'Zero Lactose'],
    backgroundColor: '#CCFBF1',
    imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1535400255456-984241443b29?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    videos: ['https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4'],
    description: 'Inspirado na culinária havaiana, cubos de salmão fresco selados no gergelim tostado com lâminas de manga, pepino japonês e edamame.',
    author: {
      name: 'Chef João Victor Muniz',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&q=80',
      role: 'Especialista em Cozinha Fusão',
    },
    ingredients: [
      { item: 'Salmão fresco em cubos', amount: '180g' },
      { item: 'Manga palmer em cubinhos', amount: '1/2 unidade' },
      { item: 'Pepino japonês fatiado', amount: '1/2 unidade' },
      { item: 'Quinoa ou arroz morno', amount: '1/2 xícara' },
      { item: 'Aminos de coco / Shoyu sem glúten', amount: '2 colheres (sopa)' },
    ],
    steps: [
      { stepNumber: 1, title: 'Marinar o Salmão', description: 'Corte o salmão em cubos e marinhe com aminos de coco e gotas de óleo de gergelim.', duration: '5 min' },
      { stepNumber: 2, title: 'Montar a Base', description: 'Coloque a quinoa ou arroz morno na base do bowl.', duration: '2 min' },
      { stepNumber: 3, title: 'Organizar os Ingredientes', description: 'Acomode em setores o salmão marinado, manga, pepino e gergelim tostado.', duration: '5 min' },
    ],
    nutrition: { carbs: '34g', protein: '32g', fat: '16g', fiber: '4.0g' },
  },
  {
    id: '9',
    title: 'Torta Rústica de Legumes Grelhados & Ervas Finas',
    category: 'Lanche da Tarde',
    time: '40 min',
    difficulty: 'Intermediário',
    calories: '260 kcal',
    servings: 4,
    rating: 4.6,
    reviewsCount: 52,
    tags: ['Sem Glúten', 'Zero Lactose', 'Vegetariano'],
    backgroundColor: '#FEF9C3',
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1541832676-9b763b0239ab?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
    videos: ['https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4'],
    description: 'Massa crocante sem glúten feita com farinha de grão-de-bico, recheada com abobrinha, berinjela e tomate seco assados.',
    author: {
      name: 'Chef Helena Luz',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
      role: 'Nutricionista Culinária',
    },
    ingredients: [
      { item: 'Farinha de grão-de-bico', amount: '1.5 xícara' },
      { item: 'Abobrinha italiana fatiada', amount: '1 unidade' },
      { item: 'Berinjela grelhada em fatias', amount: '1 unidade' },
      { item: 'Tomates secos picados', amount: '50g' },
      { item: 'Azeite de oliva e orégano', amount: '3 colheres (sopa)' },
    ],
    steps: [
      { stepNumber: 1, title: 'Massa sem Glúten', description: 'Misture a farinha de grão-de-bico com água, azeite e sal até formar uma massa moldável.', duration: '10 min' },
      { stepNumber: 2, title: 'Rechear com Legumes', description: 'Disponha a abobrinha, berinjela e tomate seco em fatias rústicas.', duration: '10 min' },
      { stepNumber: 3, title: 'Assar no Forno', description: 'Asse a 180°C por 20 minutos até as bordas dourarem.', duration: '20 min' },
    ],
    nutrition: { carbs: '28g', protein: '9g', fat: '11g', fiber: '6.0g' },
  },
  {
    id: '10',
    title: 'Bowl de Açaí Puro com Banana, Granola & Fios de Mel',
    category: 'Sobremesa FIT',
    time: '8 min',
    difficulty: 'Fácil',
    calories: '270 kcal',
    servings: 1,
    rating: 4.9,
    reviewsCount: 260,
    tags: ['Energético', 'Zero Lactose', 'Sem Açúcar'],
    backgroundColor: '#F3E8FF',
    imageUrl: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4',
    videos: ['https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'],
    description: 'Polpa de açaí 100% pura batida com banana bem madura congelada, servida geladinha com granola artesanal e lascas de amêndoas.',
    author: {
      name: 'Chef Gabriel Silva',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      role: 'Especialista em Cozinha Tropical',
    },
    ingredients: [
      { item: 'Polpa de açaí puro', amount: '200g' },
      { item: 'Banana prata congelada', amount: '1 unidade' },
      { item: 'Granola sem açúcar', amount: '3 colheres (sopa)' },
      { item: 'Amêndoas em lâminas', amount: '1 colher (sopa)' },
      { item: 'Mel de abelha silvestre', amount: '1 colher (chá)' },
    ],
    steps: [
      { stepNumber: 1, title: 'Bater o Açaí', description: 'Processe o açaí levemente descongelado com a banana até obter um sorbet cremoso.', duration: '4 min' },
      { stepNumber: 2, title: 'Montar com Toppings', description: 'Transfira para um bowl e cubra com a granola, amêndoas e mel.', duration: '4 min' },
    ],
    nutrition: { carbs: '44g', protein: '6g', fat: '7g', fiber: '6.8g' },
  },
  {
    id: '11',
    title: 'Ratatouille Provençal',
    category: 'Prato francês',
    country: 'França',
    sourceUrl: 'https://www.bbcgoodfood.com/recipes/ratatouille',
    time: '55 min',
    difficulty: 'Intermediário',
    calories: '180 kcal',
    servings: 4,
    rating: 0,
    reviewsCount: 0,
    tags: ['Vegano', 'Sem Glúten', 'Zero Lactose'],
    backgroundColor: '#DCFCE7',
    imageUrl: 'https://images.immediate.co.uk/production/volatile/sites/30/2019/05/Ratatouille-ea27a5c.jpg?quality=90&webp=true&resize=440,400',
    images: [
      'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    videos: ['https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'],
    description: 'Prato tradicional da Provença preparado com berinjela, abobrinha, pimentão e tomate cozidos lentamente com ervas e azeite.',
    author: {
      name: 'Tempera',
      avatar: '',
      role: 'Receita tradicional',
    },
    ingredients: [
      { item: 'Berinjela em cubos', amount: '1 unidade grande' },
      { item: 'Abobrinha em rodelas', amount: '2 unidades' },
      { item: 'Pimentões', amount: '2 unidades' },
      { item: 'Tomates maduros', amount: '4 unidades' },
      { item: 'Cebola e alho', amount: '1 unidade e 3 dentes' },
      { item: 'Azeite, manjericão e tomilho', amount: 'A gosto' },
    ],
    steps: [
      { stepNumber: 1, title: 'Preparar os vegetais', description: 'Corte a berinjela, a abobrinha e os pimentões em pedaços. Pique a cebola, o alho e os tomates.', duration: '15 min' },
      { stepNumber: 2, title: 'Dourar separadamente', description: 'Em uma panela larga, doure a berinjela e depois a abobrinha e os pimentões em um pouco de azeite. Reserve.', duration: '15 min' },
      { stepNumber: 3, title: 'Fazer o molho', description: 'Refogue a cebola e o alho. Junte os tomates e o tomilho e cozinhe até formar um molho.', duration: '10 min' },
      { stepNumber: 4, title: 'Finalizar', description: 'Volte os vegetais à panela e cozinhe em fogo baixo até ficarem macios. Termine com manjericão fresco.', duration: '15 min' },
    ],
    nutrition: { carbs: '24g', protein: '5g', fat: '9g', fiber: '8g' },
  },
  {
    id: '12',
    title: 'Chana Masala de Grão-de-Bico',
    category: 'Prato indiano',
    country: 'Índia',
    sourceUrl: 'https://www.bbcgoodfood.com/recipes/chana-masala',
    time: '45 min',
    difficulty: 'Intermediário',
    calories: '290 kcal',
    servings: 4,
    rating: 0,
    reviewsCount: 0,
    tags: ['Vegano', 'Sem Glúten', 'Proteico'],
    backgroundColor: '#FEF3C7',
    imageUrl: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    videos: ['https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4'],
    description: 'Ensopado indiano de grão-de-bico com tomate, gengibre, pimenta e especiarias como cominho, coentro e garam masala.',
    author: {
      name: 'Tempera',
      avatar: '',
      role: 'Receita tradicional',
    },
    ingredients: [
      { item: 'Grão-de-bico cozido', amount: '800g' },
      { item: 'Cebolas', amount: '2 unidades' },
      { item: 'Alho e gengibre', amount: '3 dentes e 5cm' },
      { item: 'Tomates picados', amount: '400g' },
      { item: 'Cominho, coentro em pó, cúrcuma e garam masala', amount: 'A gosto' },
      { item: 'Pimenta verde, limão e coentro fresco', amount: 'A gosto' },
    ],
    steps: [
      { stepNumber: 1, title: 'Preparar os aromáticos', description: 'Pique ou processe a cebola, o alho, o gengibre e a pimenta. Refogue em uma panela com um pouco de óleo até amaciar.', duration: '10 min' },
      { stepNumber: 2, title: 'Adicionar as especiarias', description: 'Junte cominho, coentro em pó, cúrcuma e garam masala. Mexa por alguns minutos para liberar os aromas.', duration: '3 min' },
      { stepNumber: 3, title: 'Cozinhar o molho', description: 'Acrescente os tomates e cozinhe até que se desmanchem e formem um molho espesso.', duration: '10 min' },
      { stepNumber: 4, title: 'Finalizar o ensopado', description: 'Junte o grão-de-bico e um pouco de água. Cozinhe até incorporar os sabores; finalize com limão e coentro.', duration: '15 min' },
    ],
    nutrition: { carbs: '42g', protein: '14g', fat: '8g', fiber: '12g' },
  },
  {
    id: '13',
    title: 'Salada Grega com Feta e Azeitonas Kalamata',
    category: 'Salada grega',
    country: 'Grécia',
    sourceUrl: 'https://www.bbcgoodfood.com/recipes/greek-salad',
    time: '15 min',
    difficulty: 'Fácil',
    calories: '220 kcal',
    servings: 4,
    rating: 0,
    reviewsCount: 0,
    tags: ['Vegetariano', 'Sem Glúten', 'Rápido'],
    backgroundColor: '#E0F2FE',
    imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80',
    ],
    videoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    videos: ['https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4'],
    description: 'Salada grega fresca de tomate, pepino, cebola roxa, azeitonas Kalamata, feta, orégano e azeite de oliva.',
    author: {
      name: 'Tempera',
      avatar: '',
      role: 'Receita tradicional',
    },
    ingredients: [
      { item: 'Tomates maduros', amount: '4 unidades' },
      { item: 'Pepino', amount: '1 unidade' },
      { item: 'Cebola roxa', amount: '1/2 unidade' },
      { item: 'Azeitonas Kalamata', amount: '16 unidades' },
      { item: 'Queijo feta em pedaços', amount: '85g' },
      { item: 'Azeite extravirgem e orégano', amount: '4 colheres (sopa) e 1 colher (chá)' },
    ],
    steps: [
      { stepNumber: 1, title: 'Cortar os vegetais', description: 'Corte os tomates em gomos, o pepino em pedaços e fatie finamente a cebola roxa.', duration: '10 min' },
      { stepNumber: 2, title: 'Montar a salada', description: 'Junte os vegetais com as azeitonas e o orégano. Acrescente o feta em pedaços e regue com azeite.', duration: '5 min' },
      { stepNumber: 3, title: 'Servir', description: 'Tempere a gosto e sirva fresca.', duration: '0 min' },
    ],
    nutrition: { carbs: '12g', protein: '7g', fat: '17g', fiber: '4g' },
  },
];
