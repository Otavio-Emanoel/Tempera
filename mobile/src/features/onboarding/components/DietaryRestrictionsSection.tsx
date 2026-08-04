import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { theme } from '../../../constants/theme';
import { DietaryCard } from './DietaryCard';
import {
  RestrictionDetailModal,
  RestrictionDetailInfo,
} from './RestrictionDetailModal';
import {
  OkHandStickerIcon,
  DiabetesStickerIcon,
  FodmapStickerIcon,
  AntiInflammatoryStickerIcon,
  MindBrainStickerIcon,
  DashHeartStickerIcon,
  MilkIcon,
  WheatIcon,
  LeafIcon,
  ShieldAlertIcon,
  InfoCircleIcon,
} from '../../../components/common/VectorIcons';

export interface DietaryOptionItem extends RestrictionDetailInfo {
  id: string;
  title: string;
}

export type DietaryCategory = 'diseases' | 'diets' | 'allergies';

const DISEASES_CARDS_DATA: DietaryOptionItem[] = [
  {
    id: 'none_disease',
    title: 'Sem doenças médicas',
    subtitle: 'Alimentação livre',
    description: 'Selecione esta opção se você não possui nenhuma condição médica ou doença crônica acompanhada.',
    recommended: ['Alimentação livre', 'Todas as receitas'],
    icon: <OkHandStickerIcon size={34} color={theme.colors.blackContour} />,
  },
  {
    id: 'diabetes',
    title: 'Diabetes',
    subtitle: 'Controle glicêmico',
    description: 'Adapta as receitas reduzindo açúcares simples e carboidratos de alto índice glicêmico para evitar picos de glicose.',
    recommended: ['Fibras', 'Grãos integrais', 'Proteínas magras'],
    icon: <DiabetesStickerIcon size={34} color={theme.colors.blackContour} />,
  },
  {
    id: 'dash',
    title: 'Hipertensão (DASH)',
    subtitle: 'Saúde cardiovascular',
    description: 'Focada na redução de sódio e aumento de potássio e magnésio para controle da pressão arterial.',
    recommended: ['Baixo sódio', 'Frutas frescas', 'Vegetais'],
    icon: <DashHeartStickerIcon size={34} color={theme.colors.blackContour} />,
  },
  {
    id: 'fodmap',
    title: 'Baixo FODMAP',
    subtitle: 'Saúde digestiva',
    description: 'Evita carboidratos fermentáveis que causam distensão, gases e desconforto intestinal.',
    recommended: ['Arroz', 'Cenoura', 'Abobrinha', 'Proteínas magras'],
    icon: <FodmapStickerIcon size={34} color={theme.colors.blackContour} />,
  },
  {
    id: 'anti_inflammatory',
    title: 'Anti-inflamatório',
    subtitle: 'Redução de inflamações',
    description: 'Privilegia alimentos ricos em antioxidantes, ômega-3 e fitoquímicos que combatem a inflamação celular.',
    recommended: ['Azeite de oliva', 'Frutas vermelhas', 'Peixes'],
    icon: <AntiInflammatoryStickerIcon size={34} color={theme.colors.blackContour} />,
  },
  {
    id: 'mind',
    title: 'Dieta MIND',
    subtitle: 'Saúde cerebral',
    description: 'Combina as dietas Mediterrânea e DASH focando na proteção cognitiva e prevenção do envelhecimento cerebral.',
    recommended: ['Vegetais folhosos', 'Oleaginosas', 'Frutas cítricas'],
    icon: <MindBrainStickerIcon size={34} color={theme.colors.blackContour} />,
  },
];

const DIETS_CARDS_DATA: DietaryOptionItem[] = [
  {
    id: 'none_diet',
    title: 'Sem dieta específica',
    subtitle: 'Alimentação onívora',
    description: 'Selecione esta opção se você não segue nenhuma restrição de estilo de vida como veganismo ou vegetariano.',
    recommended: ['Variedade total', 'Sem filtros de estilo'],
    icon: <OkHandStickerIcon size={34} color={theme.colors.blackContour} />,
  },
  {
    id: 'vegan',
    title: 'Vegano',
    subtitle: 'Plant-Based total',
    description: 'Alimentação 100% à base de plantas, excluindo carnes, ovos, laticínios e mel.',
    recommended: ['Leguminosas', 'Grãos integrais', 'Tofu', 'Vegetais'],
    icon: <LeafIcon size={26} color={theme.colors.blackContour} />,
  },
  {
    id: 'vegetarian',
    title: 'Vegetariano',
    subtitle: 'Ovolactovegetariano',
    description: 'Exclui todos os tipos de carne (bovina, frango, peixe), mantendo ovos e laticínios nas preparações.',
    recommended: ['Ovos', 'Queijos', 'Leguminosas', 'Cogumelos'],
    icon: <LeafIcon size={26} color={theme.colors.blackContour} />,
  },
  {
    id: 'celiac',
    title: 'Sem Glúten (Celíaco)',
    subtitle: 'Gluten Free',
    description: 'Exclui rigorosamente trigo, cevada e centeio para pessoas com Doença Celíaca ou sensibilidade ao glúten.',
    recommended: ['Farinha de arroz', 'Mandioca', 'Tapioca', 'Milho'],
    icon: <WheatIcon size={26} color={theme.colors.blackContour} />,
  },
  {
    id: 'lactose',
    title: 'Zero Lactose',
    subtitle: 'Intolerância à Lactose',
    description: 'Exclui ou substitui produtos lácteos contendo lactose por alternativas vegetais ou enzimas lactase.',
    recommended: ['Bebidas vegetais', 'Queijos curados sem lactose'],
    icon: <MilkIcon size={26} color={theme.colors.blackContour} />,
  },
];

const ALLERGIES_CARDS_DATA: DietaryOptionItem[] = [
  {
    id: 'none_allergy',
    title: 'Sem alergias',
    subtitle: 'Sem risco alérgico',
    description: 'Selecione esta opção se você não possui nenhuma alergia grave ou restrição alérgica imediata.',
    recommended: ['Sem exclusões alérgicas'],
    icon: <OkHandStickerIcon size={34} color={theme.colors.blackContour} />,
  },
  {
    id: 'allergy_seafood',
    title: 'Frutos do Mar',
    subtitle: 'Camarão, Peixes, Moluscos',
    description: 'Filtra estritamente camarão, caranguejo, peixes e derivados marinhos de todas as receitas.',
    recommended: ['Aves', 'Carnes vermelhas', 'Vegetais'],
    icon: <ShieldAlertIcon size={26} color={theme.colors.blackContour} />,
  },
  {
    id: 'allergy_nuts',
    title: 'Amendoim & Nozes',
    subtitle: 'Oleaginosas e Castanhas',
    description: 'Exclui amendoim, castanha-de-caju, nozes e amêndoas para evitar reações anafiláticas.',
    recommended: ['Sementes de girassol', 'Gergelim'],
    icon: <ShieldAlertIcon size={26} color={theme.colors.blackContour} />,
  },
  {
    id: 'allergy_egg',
    title: 'Ovos',
    subtitle: 'Proteína do ovo',
    description: 'Exclui ovos e derivados em massas, empanados, maioneses e sobremesas.',
    recommended: ['Substitutos vegetais', 'Farinhas puras'],
    icon: <ShieldAlertIcon size={26} color={theme.colors.blackContour} />,
  },
  {
    id: 'allergy_soy',
    title: 'Soja',
    subtitle: 'Derivados de Soja',
    description: 'Exclui grãos de soja, óleo de soja, shoyu e textura de soja.',
    recommended: ['Azeite', 'Temperos naturais sem shoyu'],
    icon: <ShieldAlertIcon size={26} color={theme.colors.blackContour} />,
  },
];

interface DietaryRestrictionsSectionProps {
  category?: DietaryCategory;
  selectedIds: string[];
  onToggleOption: (id: string) => void;
}

export const DietaryRestrictionsSection: React.FC<DietaryRestrictionsSectionProps> = ({
  category = 'diseases',
  selectedIds,
  onToggleOption,
}) => {
  const [selectedDetailItem, setSelectedDetailItem] = useState<DietaryOptionItem | null>(null);

  const cardsData =
    category === 'diseases'
      ? DISEASES_CARDS_DATA
      : category === 'diets'
      ? DIETS_CARDS_DATA
      : ALLERGIES_CARDS_DATA;

  const headerTitle =
    category === 'diseases'
      ? 'Você possui alguma doença ou condição médica?'
      : category === 'diets'
      ? 'Você segue algum estilo de dieta específico?'
      : 'Você possui alguma alergia alimentar grave?';

  const handleOpenDetail = (item: DietaryOptionItem) => {
    setSelectedDetailItem(item);
  };

  const handleCloseDetail = () => {
    setSelectedDetailItem(null);
  };

  return (
    <View style={styles.container}>
      {/* TÍTULO E BANNER INFORMATIVO */}
      <Text style={styles.sectionHeaderTitle}>{headerTitle}</Text>

      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.whyInfoBanner}
        onPress={() => handleOpenDetail(cardsData[0])}
      >
        <View style={styles.infoIconBadge}>
          <InfoCircleIcon size={16} color={theme.colors.blackContour} />
        </View>
        <Text style={styles.whyInfoText}>
          <Text style={styles.whyInfoBold}>Por que perguntamos isso? </Text>
          Nós filtramos cada ingrediente para a sua segurança. Segure em um card para ver detalhes!
        </Text>
      </TouchableOpacity>

      {/* GRID DE CARDS EM 2 COLUNAS */}
      <View style={styles.gridContainer}>
        {cardsData.map((item) => {
          const isSelected = selectedIds.includes(item.id);
          return (
            <DietaryCard
              key={item.id}
              id={item.id}
              title={item.title}
              icon={item.icon}
              selected={isSelected}
              onSelect={() => onToggleOption(item.id)}
              onLongPressDetail={() => handleOpenDetail(item)}
            />
          );
        })}
      </View>

      {/* MODAL DE DETALHES AO SEGURAR / TOQUE LONGO */}
      <RestrictionDetailModal
        visible={selectedDetailItem !== null}
        item={selectedDetailItem}
        isSelected={selectedDetailItem ? selectedIds.includes(selectedDetailItem.id) : false}
        onClose={handleCloseDetail}
        onToggleSelect={onToggleOption}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: theme.spacing.md,
  },
  sectionHeaderTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.black,
    color: theme.colors.blackContour,
    marginBottom: theme.spacing.xs,
  },

  whyInfoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.blackContour,
    marginBottom: theme.spacing.md,
  },
  infoIconBadge: {
    marginRight: theme.spacing.xs,
  },
  whyInfoText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.blackContour,
    flex: 1,
    lineHeight: 16,
  },
  whyInfoBold: {
    fontWeight: theme.typography.weights.black,
  },

  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
});

export default DietaryRestrictionsSection;
