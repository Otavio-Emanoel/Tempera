import type { DifficultyLevel, UserProfile } from '../../../types/api';
import type { SkillLevel } from '../components/SkillNanoHeader';
import type { CookingTimeOption } from '../components/TimeNanoHeader';

export const GUEST_SURVEY_STORAGE_KEY = 'tempera_guest_survey_v1';

export interface OnboardingSurveyData {
  diseases: string[];
  diets: string[];
  allergies: string[];
  textures: string[];
  skillLevel: SkillLevel;
  cookingTime: CookingTimeOption;
  portions: number;
  favoriteIngredients: string[];
  cameraEnabled: boolean;
  micEnabled: boolean;
}

const normalize = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const DISEASE_ID_TO_LABEL: Record<string, string> = {
  diabetes: 'Diabetes',
  dash: 'Hipertensão (DASH)',
  fodmap: 'Baixo FODMAP',
  anti_inflammatory: 'Anti-inflamatório',
  lactose: 'Intolerância à Lactose',
};

const DISEASE_ALIASES: Record<string, string> = {
  diabetes: 'diabetes',
  'hipertensao (dash)': 'dash',
  hipertensao: 'dash',
  dash: 'dash',
  'baixo fodmap': 'fodmap',
  fodmap: 'fodmap',
  'anti-inflamatorio': 'anti_inflammatory',
  anti_inflammatory: 'anti_inflammatory',
  'intolerancia a lactose': 'lactose',
  lactose: 'lactose',
};

const DIET_ID_TO_LABEL: Record<string, string> = {
  vegan: 'Vegano',
  vegetarian: 'Vegetariano',
  celiac: 'Sem Glúten (Celíaco)',
  mind: 'Dieta MIND',
};

const DIET_ALIASES: Record<string, string> = {
  vegano: 'vegan',
  vegan: 'vegan',
  vegetariano: 'vegetarian',
  vegetarian: 'vegetarian',
  'sem gluten (celiaco)': 'celiac',
  'sem gluten': 'celiac',
  'doenca celiaca': 'celiac',
  celiac: 'celiac',
  'dieta mind': 'mind',
  mind: 'mind',
};

const ALLERGY_ID_TO_LABEL: Record<string, string> = {
  allergy_seafood: 'Frutos do Mar',
  allergy_nuts: 'Amendoim e Nozes',
  allergy_egg: 'Ovos',
  allergy_soy: 'Soja',
};

const ALLERGY_ALIASES: Record<string, string> = {
  'frutos do mar': 'allergy_seafood',
  allergy_seafood: 'allergy_seafood',
  'amendoim e nozes': 'allergy_nuts',
  amendoim: 'allergy_nuts',
  castanhas: 'allergy_nuts',
  allergy_nuts: 'allergy_nuts',
  ovos: 'allergy_egg',
  ovo: 'allergy_egg',
  allergy_egg: 'allergy_egg',
  soja: 'allergy_soy',
  allergy_soy: 'allergy_soy',
};

const TEXTURE_ID_TO_LABEL: Record<string, string> = {
  avoid_crunchy: 'Crocantes ou Duros',
  avoid_puree: 'Pastosos ou Purês',
  avoid_fibrous: 'Fibrosos ou Pedaços Grandes',
  avoid_sticky: 'Viscosos ou Pegajosos',
  avoid_liquid: 'Líquidos ou Caldos Finos',
};

const TEXTURE_ALIASES: Record<string, string> = {
  'crocantes ou duros': 'avoid_crunchy',
  crocante: 'avoid_crunchy',
  avoid_crunchy: 'avoid_crunchy',
  'pastosos ou pures': 'avoid_puree',
  'muito pastoso': 'avoid_puree',
  avoid_puree: 'avoid_puree',
  'fibrosos ou pedacos grandes': 'avoid_fibrous',
  fibroso: 'avoid_fibrous',
  avoid_fibrous: 'avoid_fibrous',
  'viscosos ou pegajosos': 'avoid_sticky',
  viscoso: 'avoid_sticky',
  avoid_sticky: 'avoid_sticky',
  'liquidos ou caldos finos': 'avoid_liquid',
  avoid_liquid: 'avoid_liquid',
};

const FAVORITE_INGREDIENT_ID_TO_LABEL: Record<string, string> = {
  frango: 'Frango e Aves',
  carne: 'Carnes Vermelhas',
  peixe: 'Peixes e Frutos do Mar',
  vegetais: 'Legumes e Horta',
  massas: 'Massas e Grãos',
  queijos: 'Queijos e Laticínios',
};

const FAVORITE_INGREDIENT_ALIASES: Record<string, string> = {
  frango: 'frango',
  'frango e aves': 'frango',
  carne: 'carne',
  'carnes vermelhas': 'carne',
  peixe: 'peixe',
  'peixes e frutos do mar': 'peixe',
  vegetais: 'vegetais',
  'legumes e horta': 'vegetais',
  massas: 'massas',
  'massas e graos': 'massas',
  queijos: 'queijos',
  'queijos e laticinios': 'queijos',
};

const mapToKnownIds = (
  items: string[] | undefined,
  aliases: Record<string, string>
): string[] => {
  if (!Array.isArray(items)) return [];
  const mapped: string[] = [];
  for (const item of items) {
    if (typeof item !== 'string') continue;
    const id = aliases[normalize(item)];
    if (id && !mapped.includes(id)) {
      mapped.push(id);
    }
  }
  return mapped;
};

const mapIdsToLabels = (
  ids: string[] | undefined,
  labelMap: Record<string, string>,
  ignoreId: string
): string[] => {
  if (!Array.isArray(ids)) return [];
  const labels: string[] = [];
  for (const id of ids) {
    if (!id || id === ignoreId) continue;
    const label = labelMap[id] || id;
    if (!labels.includes(label)) {
      labels.push(label);
    }
  }
  return labels;
};

export const difficultyToSkillLevel = (level?: DifficultyLevel): SkillLevel => {
  if (level === 'INTERMEDIATE') return 1;
  if (level === 'ADVANCED') return 2;
  return 0;
};

export const skillLevelToDifficulty = (skill: SkillLevel): DifficultyLevel => {
  if (skill === 1) return 'INTERMEDIATE';
  if (skill === 2) return 'ADVANCED';
  return 'BEGINNER';
};

export const profileTimeToOption = (value?: string): CookingTimeOption => {
  const norm = normalize(value || '');
  if (norm === '15min') return '15min';
  if (norm === '60min' || norm === '45min') return '60min';
  if (norm === 'weekend') return 'weekend';
  return '30min';
};

export const createDefaultSurveyData = (): OnboardingSurveyData => ({
  diseases: [],
  diets: [],
  allergies: [],
  textures: [],
  skillLevel: 0,
  cookingTime: '30min',
  portions: 2,
  favoriteIngredients: [],
  cameraEnabled: true,
  micEnabled: true,
});

export const profileToSurveyData = (profile: UserProfile | null): OnboardingSurveyData => {
  if (!profile) {
    return createDefaultSurveyData();
  }

  const diseases = mapToKnownIds(profile.diseases, DISEASE_ALIASES);
  const diets = mapToKnownIds(profile.diets, DIET_ALIASES);

  // Legado do EditPreferencesModal às vezes colocava Glúten/Lactose/Doença Celíaca em listas diferentes
  const rawAllergies = profile.dietaryRestrictions || [];
  const allergies = mapToKnownIds(rawAllergies, ALLERGY_ALIASES);
  for (const raw of rawAllergies) {
    const norm = normalize(raw);
    if ((norm === 'gluten' || norm === 'sem gluten') && !diets.includes('celiac')) {
      diets.push('celiac');
    }
    if ((norm === 'lactose' || norm === 'zero lactose') && !diseases.includes('lactose')) {
      diseases.push('lactose');
    }
  }
  for (const raw of profile.diseases || []) {
    if (normalize(raw) === 'doenca celiaca' && !diets.includes('celiac')) {
      diets.push('celiac');
    }
  }

  return {
    diseases,
    diets,
    allergies,
    textures: mapToKnownIds(profile.textureAversions, TEXTURE_ALIASES),
    skillLevel: difficultyToSkillLevel(profile.culinaryLiteracyLevel),
    cookingTime: profileTimeToOption(profile.preferredCookingTime),
    portions: Math.max(1, Math.round(Number(profile.defaultPortions) || 2)),
    favoriteIngredients: mapToKnownIds(profile.favoriteIngredients, FAVORITE_INGREDIENT_ALIASES),
    cameraEnabled: profile.accessibilitySettings?.gestureControlEnabled ?? true,
    micEnabled: profile.accessibilitySettings?.voiceControlEnabled ?? true,
  };
};

export const surveyDataToProfilePayload = (
  survey: OnboardingSurveyData,
  options?: { skipHealthData?: boolean }
): Partial<UserProfile> => {
  const payload: Partial<UserProfile> = {
    culinaryLiteracyLevel: skillLevelToDifficulty(survey.skillLevel),
    preferredCookingTime: survey.cookingTime,
    defaultPortions: Math.max(1, Math.round(Number(survey.portions) || 2)),
    favoriteIngredients: Array.from(
      new Set(
        (survey.favoriteIngredients || []).map(
          (id) => FAVORITE_INGREDIENT_ALIASES[normalize(id)] || id
        )
      )
    ),
    accessibilitySettings: {
      gestureControlEnabled: survey.cameraEnabled,
      voiceControlEnabled: survey.micEnabled,
    },
  };

  if (!options?.skipHealthData) {
    payload.diseases = mapIdsToLabels(survey.diseases, DISEASE_ID_TO_LABEL, 'none_disease');
    payload.diets = mapIdsToLabels(survey.diets, DIET_ID_TO_LABEL, 'none_diet');
    payload.dietaryRestrictions = mapIdsToLabels(
      survey.allergies,
      ALLERGY_ID_TO_LABEL,
      'none_allergy'
    );
    payload.textureAversions = mapIdsToLabels(survey.textures, TEXTURE_ID_TO_LABEL, 'none_texture');
  }

  return payload;
};

export const formatCookingTimeLabel = (value?: string): string => {
  const norm = normalize(value || '');
  if (norm === '15min') return 'Até 15 min';
  if (norm === '30min') return '15 a 30 min';
  if (norm === '60min') return '30 a 60 min';
  if (norm === 'weekend') return 'Mais de 1h';
  return value?.trim() || '15 a 30 min';
};

export const formatFavoriteIngredientLabel = (id: string): string => {
  const mappedId = FAVORITE_INGREDIENT_ALIASES[normalize(id)] || normalize(id);
  return FAVORITE_INGREDIENT_ID_TO_LABEL[mappedId] || id;
};

export const formatPortionsLabel = (portions?: number): string => {
  const count = Math.max(1, Math.round(Number(portions) || 2));
  return count === 1 ? '1 pessoa' : `${count} pessoas`;
};
