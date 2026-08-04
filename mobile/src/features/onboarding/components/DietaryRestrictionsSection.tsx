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

const DIETARY_CARDS_DATA: DietaryOptionItem[] = [
  {
    id: 'none',
    title: 'Sem restrições médicas',
    subtitle: 'Alimentação livre',
    description: 'Selecione esta opção se você não segue nenhuma dieta ou restrição recomendada por médicos.',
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
    recommended: ['Azeite de oliva', 'Frutas vermelhas', 'Peixes', 'Cúrcuma'],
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
  {
    id: 'dash',
    title: 'Dieta DASH',
    subtitle: 'Hipertensão / Cardíaca',
    description: 'Focada na redução de sódio e aumento de potássio e magnésio para controle da pressão arterial.',
    recommended: ['Baixo sódio', 'Frutas frescas', 'Vegetais', 'Cerais'],
    icon: <DashHeartStickerIcon size={34} color={theme.colors.blackContour} />,
  },
  {
    id: 'lactose',
    title: 'Intolerância à Lactose',
    subtitle: 'Zero Lactose',
    description: 'Exclui ou substitui produtos lácteos contendo lactose por alternativas vegetais ou enzimas lactase.',
    recommended: ['Bebidas vegetais', 'Queijos curados sem lactose'],
    icon: <MilkIcon size={26} color={theme.colors.blackContour} />,
  },
  {
    id: 'celiac',
    title: 'Sem Glúten (Celíaco)',
    subtitle: 'Gluten Free',
    description: 'Exclui rigorosamente trigo, cevada e centeio para pessoas com Doença Celíaca ou sensibilidade.',
    recommended: ['Farinha de arroz', 'Mandioca', 'Tapioca', 'Milho'],
    icon: <WheatIcon size={26} color={theme.colors.blackContour} />,
  },
  {
    id: 'vegan',
    title: 'Vegano',
    subtitle: 'Plant-Based',
    description: 'Alimentação 100% à base de plantas, excluindo carnes, ovos, laticínios e mel.',
    recommended: ['Leguminosas', 'Grãos', 'Tofu', 'Vegetais'],
    icon: <LeafIcon size={26} color={theme.colors.blackContour} />,
  },
  {
    id: 'allergies',
    title: 'Alergias Alimentares',
    subtitle: 'Frutos do mar, nozes, etc',
    description: 'Filtra alérgenos comuns como frutos do mar, castanhas, ovo ou soja para garantir segurança alimentar.',
    recommended: ['Ingredientes puros', 'Substituições seguras'],
    icon: <ShieldAlertIcon size={26} color={theme.colors.blackContour} />,
  },
];

interface DietaryRestrictionsSectionProps {
  selectedIds: string[];
  onToggleOption: (id: string) => void;
}

export const DietaryRestrictionsSection: React.FC<DietaryRestrictionsSectionProps> = ({
  selectedIds,
  onToggleOption,
}) => {
  const [selectedDetailItem, setSelectedDetailItem] = useState<DietaryOptionItem | null>(null);

  const handleOpenDetail = (item: DietaryOptionItem) => {
    setSelectedDetailItem(item);
  };

  const handleCloseDetail = () => {
    setSelectedDetailItem(null);
  };

  return (
    <View style={styles.container}>
      {/* TÍTULO E BANNER INFORMATIVO "POR QUE PERGUNTAMOS ISSO?" */}
      <Text style={styles.sectionHeaderTitle}>Você segue uma dieta médica ou terapêutica?</Text>

      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.whyInfoBanner}
        onPress={() => handleOpenDetail(DIETARY_CARDS_DATA[1])} // Exemplo explicativo ao clicar
      >
        <View style={styles.infoIconBadge}>
          <InfoCircleIcon size={16} color={theme.colors.blackContour} />
        </View>
        <Text style={styles.whyInfoText}>
          <Text style={styles.whyInfoBold}>Por que perguntamos isso? </Text>
          Nós marcamos cada receita para garantir a sua segurança. Segure em um card para detalhar!
        </Text>
      </TouchableOpacity>

      {/* GRID DE CARDS EM 2 COLUNAS (ESTILO REFERÊNCIA) */}
      <View style={styles.gridContainer}>
        {DIETARY_CARDS_DATA.map((item) => {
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
