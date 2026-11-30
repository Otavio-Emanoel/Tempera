import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../../constants/theme';
import { DietaryCard } from './DietaryCard';
import {
  RestrictionDetailModal,
  RestrictionDetailInfo,
} from './RestrictionDetailModal';
import {
  CheckIcon,
  DropIcon,
  HeartPulseIcon,
  BowlIcon,
  FlameIcon,
  SparklesIcon,
  MilkIcon,
  WheatIcon,
  LeafIcon,
  ShieldAlertIcon,
} from '../../../components/common/VectorIcons';

export interface DietaryOptionItem extends Omit<RestrictionDetailInfo, 'icon'> {
  id: string;
  title: string;
  renderIcon: (color: string) => React.ReactNode;
}

export type DietaryCategory = 'diseases' | 'diets' | 'allergies';

const CATEGORY_FUNCTION_DESCRIPTION: Record<DietaryCategory, string> = {
  diseases:
    'Função: filtramos ingredientes críticos e destacamos receitas compatíveis com o seu acompanhamento de saúde.',
  diets:
    'Função: o feed e as sugestões com IA exibem apenas pratos alinhados ao seu estilo alimentar.',
  allergies:
    'Função: bloqueamos receitas com esses alérgenos e sugerimos substituições seguras automaticamente.',
};

const DISEASES_CARDS_DATA: DietaryOptionItem[] = [
  {
    id: 'none_disease',
    title: 'Sem doenças médicas',
    subtitle: 'Mantém todas as receitas liberadas sem filtros clínicos.',
    description:
      'Selecione esta opção se você não possui nenhuma condição médica ou restrição clínica acompanhada.',
    recommended: ['Alimentação livre', 'Todas as receitas'],
    renderIcon: (color) => <CheckIcon size={18} color={color} />,
  },
  {
    id: 'diabetes',
    title: 'Diabetes',
    subtitle: 'Prioriza receitas com menor carga glicêmica e menos açúcar.',
    description:
      'Adapta as receitas reduzindo açúcares simples e carboidratos de alto índice glicêmico para ajudar no controle da glicose.',
    recommended: ['Fibras', 'Grãos integrais', 'Proteínas magras'],
    renderIcon: (color) => <DropIcon size={18} color={color} />,
  },
  {
    id: 'dash',
    title: 'Hipertensão (DASH)',
    subtitle: 'Reduz sódio nas sugestões e prioriza temperos naturais.',
    description:
      'Focada na redução de sódio e aumento de potássio e magnésio para apoiar o controle da pressão arterial.',
    recommended: ['Baixo sódio', 'Frutas frescas', 'Vegetais'],
    renderIcon: (color) => <HeartPulseIcon size={18} color={color} />,
  },
  {
    id: 'fodmap',
    title: 'Baixo FODMAP',
    subtitle: 'Evita carboidratos fermentáveis que causam desconforto digestivo.',
    description:
      'Filtra ingredientes ricos em FODMAPs que costumam provocar distensão, gases e sensibilidade intestinal.',
    recommended: ['Arroz', 'Cenoura', 'Abobrinha', 'Proteínas magras'],
    renderIcon: (color) => <BowlIcon size={18} color={color} />,
  },
  {
    id: 'anti_inflammatory',
    title: 'Anti-inflamatório',
    subtitle: 'Dá destaque a alimentos naturais ricos em antioxidantes e ômega-3.',
    description:
      'Privilegia ingredientes in natura ricos em antioxidantes e gorduras boas, reduzindo ultraprocessados e excesso de açúcar.',
    recommended: ['Azeite de oliva', 'Frutas vermelhas', 'Peixes'],
    renderIcon: (color) => <FlameIcon size={18} color={color} />,
  },
  {
    id: 'lactose',
    title: 'Intolerância à Lactose',
    subtitle: 'Evita leite e derivados com lactose, priorizando alternativas seguras.',
    description:
      'Adapta e filtra preparações com leite e derivados contendo lactose, priorizando opções zero lactose ou vegetais para evitar desconforto digestivo.',
    recommended: ['Bebidas vegetais', 'Opções zero lactose'],
    renderIcon: (color) => <MilkIcon size={18} color={color} />,
  },
];

const DIETS_CARDS_DATA: DietaryOptionItem[] = [
  {
    id: 'none_diet',
    title: 'Sem dieta específica',
    subtitle: 'Exibe receitas variadas sem restrição de estilo alimentar.',
    description:
      'Selecione esta opção se você não segue nenhuma diretriz alimentar específica como veganismo ou dieta sem glúten.',
    recommended: ['Variedade total', 'Sem filtros de estilo'],
    renderIcon: (color) => <CheckIcon size={18} color={color} />,
  },
  {
    id: 'vegan',
    title: 'Vegano',
    subtitle: 'Mostra apenas preparos 100% vegetais, sem carnes, ovos ou lácteos.',
    description:
      'Alimentação 100% à base de plantas, excluindo carnes, ovos, laticínios, mel e demais derivados animais.',
    recommended: ['Leguminosas', 'Grãos integrais', 'Tofu', 'Vegetais'],
    renderIcon: (color) => <LeafIcon size={18} color={color} />,
  },
  {
    id: 'vegetarian',
    title: 'Vegetariano',
    subtitle: 'Exclui carnes e peixes, mantendo ovos e laticínios nas receitas.',
    description:
      'Remove carnes bovinas, aves e peixes das sugestões, mantendo preparações com ovos, queijos e vegetais.',
    recommended: ['Ovos', 'Queijos', 'Leguminosas', 'Cogumelos'],
    renderIcon: (color) => <LeafIcon size={18} color={color} />,
  },
  {
    id: 'celiac',
    title: 'Sem Glúten (Celíaco)',
    subtitle: 'Bloqueia trigo, cevada e centeio para preparo seguro sem glúten.',
    description:
      'Exclui trigo, cevada, centeio e derivados, priorizando farinhas e grãos naturalmente sem glúten.',
    recommended: ['Farinha de arroz', 'Mandioca', 'Tapioca', 'Milho'],
    renderIcon: (color) => <WheatIcon size={18} color={color} />,
  },
  {
    id: 'mind',
    title: 'Dieta MIND',
    subtitle: 'Prioriza vegetais folhosos, grãos e gorduras boas para foco cognitivo.',
    description:
      'Combina princípios das dietas Mediterrânea e DASH com foco na saúde e proteção cognitiva.',
    recommended: ['Vegetais folhosos', 'Oleaginosas', 'Frutas vermelhas'],
    renderIcon: (color) => <SparklesIcon size={18} color={color} />,
  },
];

const ALLERGIES_CARDS_DATA: DietaryOptionItem[] = [
  {
    id: 'none_allergy',
    title: 'Sem alergias',
    subtitle: 'Nenhuma exclusão alérgica automática será aplicada.',
    description:
      'Selecione esta opção se você não possui nenhuma alergia alimentar que exija bloqueio de ingredientes.',
    recommended: ['Sem exclusões alérgicas'],
    renderIcon: (color) => <CheckIcon size={18} color={color} />,
  },
  {
    id: 'allergy_seafood',
    title: 'Frutos do Mar',
    subtitle: 'Bloqueia camarão, peixes e moluscos em todas as recomendações.',
    description:
      'Filtra estritamente camarão, caranguejo, peixes, lula e demais derivados marinhos de todas as receitas.',
    recommended: ['Aves', 'Carnes vermelhas', 'Vegetais'],
    renderIcon: (color) => <ShieldAlertIcon size={18} color={color} />,
  },
  {
    id: 'allergy_nuts',
    title: 'Amendoim e Nozes',
    subtitle: 'Remove amendoim, castanhas e oleaginosas das sugestões.',
    description:
      'Exclui amendoim, castanha-de-caju, nozes e amêndoas para evitar qualquer exposição alérgica.',
    recommended: ['Sementes de girassol', 'Gergelim'],
    renderIcon: (color) => <ShieldAlertIcon size={18} color={color} />,
  },
  {
    id: 'allergy_egg',
    title: 'Ovos',
    subtitle: 'Bloqueia receitas com ovo e sugere substitutos vegetais.',
    description:
      'Exclui ovos e derivados em massas, empanados, maioneses e sobremesas.',
    recommended: ['Substitutos vegetais', 'Farinhas puras'],
    renderIcon: (color) => <ShieldAlertIcon size={18} color={color} />,
  },
  {
    id: 'allergy_soy',
    title: 'Soja',
    subtitle: 'Remove soja, shoyu e derivados da sua lista de receitas.',
    description:
      'Exclui grãos de soja, óleo de soja, shoyu e proteína texturizada de soja.',
    recommended: ['Azeite', 'Temperos naturais sem shoyu'],
    renderIcon: (color) => <ShieldAlertIcon size={18} color={color} />,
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

  const modalDetailInfo: RestrictionDetailInfo | null = selectedDetailItem
    ? {
        id: selectedDetailItem.id,
        title: selectedDetailItem.title,
        subtitle: selectedDetailItem.subtitle,
        description: selectedDetailItem.description,
        recommended: selectedDetailItem.recommended,
        icon: selectedDetailItem.renderIcon(theme.colors.secondary),
      }
    : null;

  return (
    <View style={styles.container}>
      <View style={styles.functionBanner}>
        <Text style={styles.functionText}>
          {CATEGORY_FUNCTION_DESCRIPTION[category]}
        </Text>
      </View>

      <View style={styles.listContainer}>
        {cardsData.map((item) => {
          const isSelected = selectedIds.includes(item.id);
          const iconColor = isSelected ? theme.colors.secondary : '#57534E';
          return (
            <DietaryCard
              key={item.id}
              id={item.id}
              title={item.title}
              subtitle={item.subtitle}
              icon={item.renderIcon(iconColor)}
              selected={isSelected}
              onSelect={() => onToggleOption(item.id)}
              onLongPressDetail={() => setSelectedDetailItem(item)}
            />
          );
        })}
      </View>

      <RestrictionDetailModal
        visible={modalDetailInfo !== null}
        item={modalDetailInfo}
        isSelected={selectedDetailItem ? selectedIds.includes(selectedDetailItem.id) : false}
        onClose={() => setSelectedDetailItem(null)}
        onToggleSelect={onToggleOption}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: 16,
  },
  functionBanner: {
    backgroundColor: '#F8F7F5',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    marginBottom: 12,
  },
  functionText: {
    fontSize: 12.5,
    color: '#57534E',
    lineHeight: 18,
  },
  listContainer: {
    gap: 10,
  },
});

export default DietaryRestrictionsSection;
