export interface IngredientItem {
  item: string;
  amount: string;
  icon?: string;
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
  time: string;
  difficulty: 'Fácil' | 'Intermediário' | 'Avançado';
  calories: string;
  servings: number;
  rating: number;
  reviewsCount: number;
  tags: string[];
  backgroundColor: string;
  emoji: string;
  imageUrl: string;
  videoUrl: string;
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
    emoji: '🍗',
    imageUrl: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    description: 'Filé de frango marinado em ervas aromáticas e limão siciliano, grelhado à perfeição e servido sobre um cremoso purê de mandioquinha rústica.',
    author: {
      name: 'Chef Helena Luz',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
      role: 'Nutricionista Culinária',
    },
    ingredients: [
      { item: 'Peito de frango em filés', amount: '350g', icon: '🍗' },
      { item: 'Mandioquinha (batata-baroa) cozida', amount: '400g', icon: '🥔' },
      { item: 'Azeite de oliva extra virgem', amount: '2 colheres (sopa)', icon: '🫒' },
      { item: 'Alho picado e ervas finas (alecrim, tomilho)', amount: '1 colher (sopa)', icon: '🌿' },
      { item: 'Limão siciliano (suco e raspas)', amount: '1 unidade', icon: '🍋' },
      { item: 'Sal rosa e pimenta-do-reino', amount: 'A gosto', icon: '🧂' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Marinar o Frango',
        description: 'Tempere os filés de frango com o suco de limão siciliano, alho picado, ervas finas, sal e azeite. Deixe descansar por 10 minutos.',
        duration: '10 min',
        tip: 'As raspas do limão adicionam uma fragrância citrica especial sem amargar.',
      },
      {
        stepNumber: 2,
        title: 'Preparar o Purê',
        description: 'Amasse a mandioquinha ainda bem quente com um garfo ou espremedor, adicionando 1 colher de azeite e uma pitada de sal até formar um purê macio.',
        duration: '5 min',
      },
      {
        stepNumber: 3,
        title: 'Grelhar na Frigideira',
        description: 'Aqueça uma frigideira antiaderente em fogo alto. Grelhe os filés por 4 minutos de cada lado até dourarem por fora e continuarem suculentos por dentro.',
        duration: '8 min',
        tip: 'Não aperte o frango com a espátula enquanto grelha para não perder os sucos naturais.',
      },
      {
        stepNumber: 4,
        title: 'Montagem e Servir',
        description: 'Acomode uma generosa porção de purê no prato, disponha o filé grelhado fatiado e decore com ramos de tomilho fresco e azeite.',
        duration: '2 min',
      },
    ],
    nutrition: {
      carbs: '32g',
      protein: '42g',
      fat: '11g',
      fiber: '4.5g',
    },
  },
  {
    id: '2',
    title: 'Moqueca Capixaba Vegana de Banana da Terra & Palmito',
    category: 'Jantar Especial',
    time: '30 min',
    difficulty: 'Intermediário',
    calories: '320 kcal',
    servings: 3,
    rating: 4.8,
    reviewsCount: 98,
    tags: ['Vegano', 'Anti-inflamatório', 'Sem Glúten', 'Zero Lactose'],
    backgroundColor: '#DCFCE7',
    emoji: '🥘',
    imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    description: 'Um clássico brasileiro adaptado de forma saudável e aromática, feito em panela de barro com leite de coco natural, pimentões coloridos e dendê.',
    author: {
      name: 'Chef Gabriel Silva',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      role: 'Especialista em Cozinha Tropical',
    },
    ingredients: [
      { item: 'Bananas da terra maduras em rodelas', amount: '2 unidades', icon: '🍌' },
      { item: 'Palmito pupunha fresco em rodelas', amount: '1 vidro (300g)', icon: '🎋' },
      { item: 'Leite de coco artesanal', amount: '200ml', icon: '🥥' },
      { item: 'Pimentões vermelho e amarelo em tiras', amount: '2 unidades', icon: '🫑' },
      { item: 'Tomates maduros fatiados', amount: '2 unidades', icon: '🍅' },
      { item: 'Azeite de dendê e coentro fresco', amount: '1 colher (sopa)', icon: '🌿' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Refogar a Base Aromática',
        description: 'Em uma panela de barro ou fundo grosso, aqueça o azeite de dendê e refogue a cebola, alho e pimentões por 5 minutos.',
        duration: '5 min',
      },
      {
        stepNumber: 2,
        title: 'Montar as Camadas',
        description: 'Disponha as rodelas de banana da terra e o palmito alternando com fatias de tomate e pimentões.',
        duration: '5 min',
      },
      {
        stepNumber: 3,
        title: 'Cozimento em Fogo Brando',
        description: 'Regue tudo com o leite de coco, tampe a panela e deixe cozinhar em fogo baixo por 15 minutos até a banana ficar macia.',
        duration: '15 min',
        tip: 'Evite mexer muito para que as rodelas de banana permaneçam inteiras.',
      },
      {
        stepNumber: 4,
        title: 'Finalização',
        description: 'Salpique bastante coentro picado e sirva bem quente acompanhado de farofa de dendê ou arroz integral.',
        duration: '2 min',
      },
    ],
    nutrition: {
      carbs: '48g',
      protein: '6g',
      fat: '14g',
      fiber: '7.2g',
    },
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
    emoji: '🫐',
    imageUrl: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    description: 'Smoothie cremoso e super denso batido com açaí puro, morangos e mirtilos congelados, servido com toppings crocantes de granola e coco.',
    author: {
      name: 'Dra. Camila Nogueira',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80',
      role: 'Nutricionista Funcional',
    },
    ingredients: [
      { item: 'Frutas vermelhas congeladas (mirtilo, amora, morango)', amount: '1.5 xícara', icon: '🫐' },
      { item: 'Banana nanica congelada', amount: '1 unidade', icon: '🍌' },
      { item: 'Leite vegetal de amêndoas', amount: '80ml', icon: '🥛' },
      { item: 'Sementes de chia', amount: '1 colher (sopa)', icon: '🌱' },
      { item: 'Granola sem açúcar e lascas de coco tostado', amount: '2 colheres (sopa)', icon: '🥥' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Bater as Frutas Congeladas',
        description: 'Coloque as frutas vermelhas, a banana congelada e o leite vegetal no liquidificador ou processador de alimentos.',
        duration: '3 min',
        tip: 'Use pouco líquido para obter uma consistência firme como sorvete.',
      },
      {
        stepNumber: 2,
        title: 'Texturizar',
        description: 'Bata utilizando a função pulsar, empurrando as frutas para as lâminas se necessário até virar um creme homogêneo.',
        duration: '4 min',
      },
      {
        stepNumber: 3,
        title: 'Decoração e Servir',
        description: 'Despeje em uma tigela gelada e monte fileiras decorativas com granola, chia, mirtilos frescos e lascas de coco.',
        duration: '3 min',
      },
    ],
    nutrition: {
      carbs: '38g',
      protein: '5g',
      fat: '4.5g',
      fiber: '8.0g',
    },
  },
  {
    id: '4',
    title: 'Risoto Cremoso de Cogumelos Shimeji & Cúrcuma Pura',
    category: 'Jantar Gourmet',
    time: '35 min',
    difficulty: 'Intermediário',
    calories: '410 kcal',
    servings: 2,
    rating: 4.7,
    reviewsCount: 84,
    tags: ['Baixo FODMAP', 'Sem Glúten', 'Chef Special'],
    backgroundColor: '#E0F2FE',
    emoji: '🍄',
    imageUrl: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    description: 'Um clássico da gastronomia italiana preparado com arroz arbóreo, cogumelos frescos salteados no azeite e o toque dourado da cúrcuma natural.',
    author: {
      name: 'Chef Matheus Serra',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
      role: 'Chef Internacional & Pesquisador',
    },
    ingredients: [
      { item: 'Arroz arbóreo italiano', amount: '1 xícara', icon: '🌾' },
      { item: 'Cogumelos Shimeji e Paris fatiados', amount: '250g', icon: '🍄' },
      { item: 'Cúrcuma (açafrão-da-terra) em pó', amount: '1 colher (chá)', icon: '✨' },
      { item: 'Caldo de legumes aromático morno', amount: '750ml', icon: '🍲' },
      { item: 'Azeite de oliva e levedura nutricional', amount: '2 colheres (sopa)', icon: '🫒' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Saltear os Cogumelos',
        description: 'Em uma frigideira bem quente, salteie os cogumelos fatiados com azeite e uma pitada de sal até dourarem. Reserve.',
        duration: '7 min',
      },
      {
        stepNumber: 2,
        title: 'Nacrar o Arroz',
        description: 'Em uma caçarola, toste o arroz arbóreo no azeite com a cúrcuma por 2 minutos até os grãos ficarem translúcidos.',
        duration: '3 min',
      },
      {
        stepNumber: 3,
        title: 'Adicionar Caldo Gradualmente',
        description: 'Verta o caldo quente de legumes concha por concha, mexendo suavemente em movimentos circulares até absorver.',
        duration: '20 min',
        tip: 'O segredo da cremosidade é mexer constantemente para liberar o amido do arroz.',
      },
      {
        stepNumber: 4,
        title: 'Manteclar e Finalizar',
        description: 'Desligue o fogo, junte os cogumelos salteados e a levedura nutricional, tampe por 2 minutos e sirva imediatamente.',
        duration: '5 min',
      },
    ],
    nutrition: {
      carbs: '64g',
      protein: '11g',
      fat: '9g',
      fiber: '3.8g',
    },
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
    emoji: '🥞',
    imageUrl: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    description: 'Panquecas fofinhas e chocolatudas enriquecidas com farinha de aveia, cacau 100% alcalino e recheio cremoso de morangos frescos picados.',
    author: {
      name: 'Giovanna Momesso',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      role: 'Chef Pâtissier Saudável',
    },
    ingredients: [
      { item: 'Ovo caipira', amount: '1 unidade', icon: '🥚' },
      { item: 'Farinha de aveia sem glúten', amount: '3 colheres (sopa)', icon: '🌾' },
      { item: 'Cacau em pó 70% puro', amount: '1 colher (sopa)', icon: '🍫' },
      { item: 'Morangos frescos fatiados', amount: '5 unidades', icon: '🍓' },
      { item: 'Pasta de amendoim integral sem açúcar', amount: '1 colher (sopa)', icon: '🥜' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Preparo da Massa',
        description: 'Bata o ovo com a farinha de aveia, cacau em pó e uma pitada de fermento em uma tigela pequena até obter uma massa lisa.',
        duration: '3 min',
      },
      {
        stepNumber: 2,
        title: 'Cozinhar na Frigideira',
        description: 'Aqueça uma frigideira antiaderente untada com óleo de coco. Despeje discos de massa e cozinhe por 2 minutos de cada lado.',
        duration: '5 min',
      },
      {
        stepNumber: 3,
        title: 'Recheio e Montagem',
        description: 'Empilhe as panquecas intercalando fatias de morango e colheradas de pasta de amendoim.',
        duration: '4 min',
      },
    ],
    nutrition: {
      carbs: '30g',
      protein: '16g',
      fat: '10g',
      fiber: '5.5g',
    },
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
    emoji: '🍲',
    imageUrl: 'https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    description: 'Sopa reconfortante e leve feita com abóbora cabotiá assada, toque termo-estimulante de gengibre e sementes de abóbora tostadas.',
    author: {
      name: 'Everton Mancio',
      avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=150&q=80',
      role: 'Especialista em Gastronomia Funcional',
    },
    ingredients: [
      { item: 'Abóbora cabotiá em cubos assada', amount: '500g', icon: '🎃' },
      { item: 'Gengibre fresco ralado', amount: '1 colher (chá)', icon: '🫚' },
      { item: 'Cebola roxa e dente de alho', amount: '1 unidade cada', icon: '🧅' },
      { item: 'Água fervente ou caldo vegetal', amount: '400ml', icon: '🫗' },
      { item: 'Sementes de girassol e abóbora crocantes', amount: '2 colheres (sopa)', icon: '🌻' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Refogar os Aromáticos',
        description: 'Em uma panela funda, refogue a cebola picada, o alho e o gengibre ralado no azeite de oliva até dourar.',
        duration: '5 min',
      },
      {
        stepNumber: 2,
        title: 'Processar o Creme',
        description: 'Adicione a abóbora cozida e a água quente. Utilize um mixer de mão ou liquidificador até obter um creme veludoso.',
        duration: '5 min',
      },
      {
        stepNumber: 3,
        title: 'Ajuste de Tempero e Servir',
        description: 'Cozinhe por mais 5 minutos para apurar o sabor. Sirva em tigelas fundas polvilhado com as sementes tostadas.',
        duration: '5 min',
      },
    ],
    nutrition: {
      carbs: '22g',
      protein: '4g',
      fat: '6g',
      fiber: '4.2g',
    },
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
    emoji: '🥗',
    imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnTheLoose.mp4',
    description: 'Salada completa e saciante com quinoa real cozida, grão-de-bico crocantinho assado com páprica doce e fatias de abacate macio.',
    author: {
      name: 'Hillary Isabelle',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80',
      role: 'Consultora de Plant-Based',
    },
    ingredients: [
      { item: 'Quinoa em grãos cozida', amount: '1 xícara', icon: '🌾' },
      { item: 'Grão-de-bico cozido e escorrido', amount: '1 xícara', icon: '🫘' },
      { item: 'Abacate hass fatiado', amount: '1/2 unidade', icon: '🥑' },
      { item: 'Tomates-cereja cortados ao meio', amount: '10 unidades', icon: '🍅' },
      { item: 'Páprica defumada e azeite de oliva', amount: '1 colher (chá)', icon: '🌶️' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Tostar o Grão-de-Bico',
        description: 'Em uma frigideira com azeite e páprica defumada, toste o grão-de-bico por 8 minutos até ficar crocante por fora.',
        duration: '8 min',
      },
      {
        stepNumber: 2,
        title: 'Misturar os Grãos',
        description: 'Em uma saladeira grande, junte a quinoa aquecida, os tomates-cereja e o grão-de-bico tostado.',
        duration: '4 min',
      },
      {
        stepNumber: 3,
        title: 'Montar com Abacate',
        description: 'Disponha as fatias delicadas de abacate por cima, regue com limão e azeite extra virgem.',
        duration: '3 min',
      },
    ],
    nutrition: {
      carbs: '42g',
      protein: '13g',
      fat: '12g',
      fiber: '9.5g',
    },
  },
  {
    id: '8',
    title: 'Poke Bowl Fit de Salmão, Manga Fresca & Gergelim',
    category: 'Prato Asiático',
    time: '15 min',
    difficulty: 'Fácil',
    calories: '430 kcal',
    servings: 1,
    rating: 5.0,
    reviewsCount: 320,
    tags: ['Ômega 3', 'Proteico', 'Sem Glúten', 'Zero Lactose'],
    backgroundColor: '#CCFBF1',
    emoji: '🍱',
    imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    description: 'Inspirado na culinária havaiana, cubos de salmão fresco selados no gergelim tostado com lâminas de manga, pepino japonês e edamame.',
    author: {
      name: 'Chef João Victor Muniz',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&q=80',
      role: 'Especialista em Cozinha Fusão Asiática',
    },
    ingredients: [
      { item: 'Filé de salmão fresco em cubos', amount: '180g', icon: '🐟' },
      { item: 'Manga palmer madura em cubinhos', amount: '1/2 unidade', icon: '🥭' },
      { item: 'Pepino japonês fatiado fino', amount: '1/2 unidade', icon: '🥒' },
      { item: 'Arroz para sushi ou quinoa cozida', amount: '1/2 xícara', icon: '🍚' },
      { item: 'Molho shoyu sem glúten (aminos de coco)', amount: '2 colheres (sopa)', icon: '🥢' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Marinar o Salmão',
        description: 'Corte o salmão em cubos uniformes e marinhe com aminos de coco, gotas de óleo de gergelim e raspas de gengibre.',
        duration: '5 min',
      },
      {
        stepNumber: 2,
        title: 'Montar a Base da Tigela',
        description: 'Coloque a quinoa ou o arroz morno na base de uma tigela funda estilo bowl.',
        duration: '2 min',
      },
      {
        stepNumber: 3,
        title: 'Organizar os Ingredientes',
        description: 'Acomode em setores o salmão marinado, a manga em cubos, o pepino fatiado em espiral e o gergelim tostado.',
        duration: '5 min',
      },
    ],
    nutrition: {
      carbs: '34g',
      protein: '32g',
      fat: '16g',
      fiber: '4.0g',
    },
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
    emoji: '🥧',
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
    description: 'Massa crocante sem glúten feita com farinha de grão-de-bico, recheada com abobrinha, berinjela e tomate seco assados.',
    author: {
      name: 'Chef Helena Luz',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
      role: 'Nutricionista Culinária',
    },
    ingredients: [
      { item: 'Farinha de grão-de-bico', amount: '1.5 xícara', icon: '🌾' },
      { item: 'Abobrinha italiana fatiada', amount: '1 unidade', icon: '🥒' },
      { item: 'Berinjela grelhada em fatias', amount: '1 unidade', icon: '🍆' },
      { item: 'Tomates secos sem óleo picados', amount: '50g', icon: '🍅' },
      { item: 'Azeite de oliva e orégano fresco', amount: '3 colheres (sopa)', icon: '🌿' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Massa sem Glúten',
        description: 'Misture a farinha de grão-de-bico com água, azeite e sal até formar uma massa moldável. Forre o fundo de uma forma.',
        duration: '10 min',
      },
      {
        stepNumber: 2,
        title: 'Rechear com Legumes',
        description: 'Disponha a abobrinha, berinjela e tomate seco intercalando as cores de forma rústica.',
        duration: '10 min',
      },
      {
        stepNumber: 3,
        title: 'Assar no Forno',
        description: 'Asse em forno preaquecido a 180°C por 20 minutos até as bordas ficarem douradas e crocantes.',
        duration: '20 min',
      },
    ],
    nutrition: {
      carbs: '28g',
      protein: '9g',
      fat: '11g',
      fiber: '6.0g',
    },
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
    emoji: '🍨',
    imageUrl: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4',
    description: 'Polpa de açaí 100% pura batida com banana bem madura congelada, servida geladinha com granola artesanal e lascas de amêndoas.',
    author: {
      name: 'Chef Gabriel Silva',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      role: 'Especialista em Cozinha Tropical',
    },
    ingredients: [
      { item: 'Polpa de açaí puro sem xarope', amount: '200g', icon: '🫐' },
      { item: 'Banana prata congelada', amount: '1 unidade', icon: '🍌' },
      { item: 'Granola sem açúcar crocante', amount: '3 colheres (sopa)', icon: '🌾' },
      { item: 'Amêndoas em lâminas', amount: '1 colher (sopa)', icon: '🥜' },
      { item: 'Mel de abelha silvestre', amount: '1 colher (chá)', icon: '🍯' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Bater o Açaí',
        description: 'Processe o açaí levemente descongelado com a banana em alta velocidade até obter um sorbet cremoso.',
        duration: '4 min',
      },
      {
        stepNumber: 2,
        title: 'Montar com Toppings',
        description: 'Transfira para um bowl e cubra com a granola, as amêndoas fatiadas e o fio de mel silvestre.',
        duration: '4 min',
      },
    ],
    nutrition: {
      carbs: '44g',
      protein: '6g',
      fat: '7g',
      fiber: '6.8g',
    },
  },
];
