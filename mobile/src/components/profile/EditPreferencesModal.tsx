import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../constants/theme';
import { CloseIcon, CheckIcon } from '../common/VectorIcons';
import api from '../../services/api';
import { sanitizeErrorMessage } from '../../utils/friendlyError';
import type { DifficultyLevel, UserProfile } from '../../types/api';

const DISEASE_OPTIONS = [
  'Diabetes',
  'Hipertensão (DASH)',
  'Intolerância à Lactose',
  'Doença Celíaca',
  'Baixo FODMAP',
  'Anti-inflamatório',
];

const DIET_OPTIONS = [
  'Vegano',
  'Vegetariano',
  'Dieta MIND',
  'Sem Glúten',
  'Baixo em Carboidratos',
  'Mediterrânea',
];

const ALLERGEN_OPTIONS = [
  'Glúten',
  'Lactose',
  'Amendoim',
  'Castanhas',
  'Ovo',
  'Soja',
  'Frutos do Mar',
];

const TEXTURE_OPTIONS = [
  'Muito Pastoso',
  'Crocante',
  'Viscoso',
  'Granulado',
  'Fibroso',
  'Gelatinoso',
];

const LITERACY_OPTIONS: { value: DifficultyLevel; label: string }[] = [
  { value: 'BEGINNER', label: 'Iniciante' },
  { value: 'INTERMEDIATE', label: 'Intermediário' },
  { value: 'ADVANCED', label: 'Avançado' },
];

const TIME_OPTIONS = ['15min', '20min', '30min', '45min', '60min'];

interface EditPreferencesModalProps {
  visible: boolean;
  profile: UserProfile | null;
  onClose: () => void;
  onUpdated: (updated: UserProfile) => void;
}

interface ChipGroupProps {
  title: string;
  description: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
}

const ChipGroup: React.FC<ChipGroupProps> = ({
  title,
  description,
  options,
  selected,
  onToggle,
}) => (
  <View style={styles.section}>
    <Text style={styles.sectionLabel}>{title}</Text>
    <Text style={styles.sectionDescription}>{description}</Text>
    <View style={styles.chipsWrap}>
      {options.map((opt) => {
        const active = selected.some((s) => s.toLowerCase() === opt.toLowerCase());
        return (
          <TouchableOpacity
            key={opt}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onToggle(opt)}
            activeOpacity={0.8}
          >
            {active && <CheckIcon size={12} color={theme.colors.secondary} />}
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  </View>
);

export const EditPreferencesModal: React.FC<EditPreferencesModalProps> = ({
  visible,
  profile,
  onClose,
  onUpdated,
}) => {
  const insets = useSafeAreaInsets();
  const [displayName, setDisplayName] = useState('');
  const [literacy, setLiteracy] = useState<DifficultyLevel>('BEGINNER');
  const [preferredTime, setPreferredTime] = useState('30min');
  const [portions, setPortions] = useState(2);
  const [diseases, setDiseases] = useState<string[]>([]);
  const [diets, setDiets] = useState<string[]>([]);
  const [restrictions, setRestrictions] = useState<string[]>([]);
  const [textures, setTextures] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !profile) return;
    setFormError(null);
    setDisplayName(profile.displayName || '');
    setLiteracy(profile.culinaryLiteracyLevel || 'BEGINNER');
    setPreferredTime(profile.preferredCookingTime || '30min');
    setPortions(profile.defaultPortions || 2);
    setDiseases(profile.diseases || []);
    setDiets(profile.diets || []);
    setRestrictions(profile.dietaryRestrictions || []);
    setTextures(profile.textureAversions || []);
  }, [visible, profile]);

  const toggleInList = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    value: string
  ) => {
    const exists = list.some((item) => item.toLowerCase() === value.toLowerCase());
    if (exists) {
      setList(list.filter((item) => item.toLowerCase() !== value.toLowerCase()));
    } else {
      setList([...list, value]);
    }
  };

  const healthConsentRevoked = profile?.lgpdConsent?.sensitiveHealthDataConsent === false;

  const handleSave = async () => {
    const trimmedName = displayName.trim();
    if (trimmedName.length > 0 && (trimmedName.length < 2 || trimmedName.length > 60)) {
      setFormError('O nome de exibição deve ter entre 2 e 60 caracteres.');
      return;
    }

    try {
      setFormError(null);
      setSaving(true);
      const updated = await api.auth.updateMe({
        displayName: trimmedName || profile?.displayName || undefined,
        culinaryLiteracyLevel: literacy,
        preferredCookingTime: preferredTime,
        defaultPortions: portions,
        ...(healthConsentRevoked
          ? {}
          : {
              diseases,
              diets,
              dietaryRestrictions: restrictions,
              textureAversions: textures,
            }),
      });
      onUpdated(updated);
      onClose();
    } catch (err: any) {
      const friendlyMsg = sanitizeErrorMessage(
        err,
        'Não foi possível atualizar suas preferências agora.',
        'perfil'
      );
      setFormError(friendlyMsg);
      Alert.alert('Erro ao Salvar', friendlyMsg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View testID="edit-prefs-modal" style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerTextCol}>
              <Text style={styles.title}>Preferências e Restrições</Text>
              <Text style={styles.subtitle}>
                Ajuste como o Tempera filtra, adapta e recomenda suas receitas
              </Text>
            </View>
            <TouchableOpacity testID="edit-prefs-close-btn" style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <CloseIcon size={18} color="#1C1917" />
            </TouchableOpacity>
          </View>

          {formError && (
            <View style={[styles.consentWarning, { backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' }]}>
              <Text style={[styles.consentWarningText, { color: '#991B1B' }]}>{formError}</Text>
            </View>
          )}

          {healthConsentRevoked && (
            <View style={styles.consentWarning}>
              <Text style={styles.consentWarningText}>
                Consentimento LGPD para dados de saúde está desativado. Reative em Privacidade (LGPD) para aplicar filtros de condições médicas.
              </Text>
            </View>
          )}

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Nome de Exibição</Text>
              <Text style={styles.sectionDescription}>
                Função: define como você aparece no app e nas receitas publicadas.
              </Text>
              <TextInput
                testID="edit-prefs-name-input"
                style={styles.input}
                value={displayName}
                onChangeText={setDisplayName}
                maxLength={60}
                placeholder="Como devemos te chamar?"
                placeholderTextColor="#A8A29E"
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Nível Culinário</Text>
              <Text style={styles.sectionDescription}>
                Função: ajusta o nível de detalhe das instruções e dicas durante o preparo.
              </Text>
              <View style={styles.chipsWrap}>
                {LITERACY_OPTIONS.map((opt) => {
                  const active = literacy === opt.value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setLiteracy(opt.value)}
                      activeOpacity={0.8}
                    >
                      {active && <CheckIcon size={12} color={theme.colors.secondary} />}
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Porções Padrão</Text>
              <Text style={styles.sectionDescription}>
                Função: recalcula automaticamente as quantidades de ingredientes e a lista de compras.
              </Text>
              <View style={styles.stepper}>
                <TouchableOpacity
                  style={styles.stepBtnOutline}
                  onPress={() => setPortions((p) => Math.max(1, p - 1))}
                  activeOpacity={0.8}
                >
                  <Text style={styles.stepBtnOutlineText}>-</Text>
                </TouchableOpacity>
                <Text style={styles.stepValue}>{portions} {portions === 1 ? 'pessoa' : 'pessoas'}</Text>
                <TouchableOpacity
                  style={styles.stepBtnFilled}
                  onPress={() => setPortions((p) => Math.min(12, p + 1))}
                  activeOpacity={0.8}
                >
                  <Text style={styles.stepBtnFilledText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Tempo Ideal de Preparo</Text>
              <Text style={styles.sectionDescription}>
                Função: prioriza no feed e no cardápio receitas que cabem no tempo selecionado.
              </Text>
              <View style={styles.chipsWrap}>
                {TIME_OPTIONS.map((t) => {
                  const active = preferredTime === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setPreferredTime(t)}
                      activeOpacity={0.8}
                    >
                      {active && <CheckIcon size={12} color={theme.colors.secondary} />}
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{t}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {!healthConsentRevoked && (
              <>
                <ChipGroup
                  title="Restrições e Alérgenos"
                  description="Função: bloqueia receitas com esses ingredientes e sugere substituições seguras."
                  options={ALLERGEN_OPTIONS}
                  selected={restrictions}
                  onToggle={(v) => toggleInList(restrictions, setRestrictions, v)}
                />

                <ChipGroup
                  title="Condições de Saúde"
                  description="Função: adapta recomendações considerando restrições clínicas (como sódio ou açúcar)."
                  options={DISEASE_OPTIONS}
                  selected={diseases}
                  onToggle={(v) => toggleInList(diseases, setDiseases, v)}
                />

                <ChipGroup
                  title="Dietas e Estilo Alimentar"
                  description="Função: filtra o feed e os planos da IA para respeitar seu estilo de alimentação."
                  options={DIET_OPTIONS}
                  selected={diets}
                  onToggle={(v) => toggleInList(diets, setDiets, v)}
                />

                <ChipGroup
                  title="Aversões a Texturas"
                  description="Função: evita recomendar pratos com consistências que causam desconforto."
                  options={TEXTURE_OPTIONS}
                  selected={textures}
                  onToggle={(v) => toggleInList(textures, setTextures, v)}
                />
              </>
            )}
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={saving}>
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="edit-prefs-save-btn" style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>Salvar Preferências</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 9, 0.52)',
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    maxHeight: '92%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 12,
  },
  headerTextCol: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1C1917',
  },
  subtitle: {
    fontSize: 12.5,
    color: '#57534E',
    marginTop: 2,
    lineHeight: 17,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#F5F5F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentWarning: {
    backgroundColor: '#FFF4EB',
    borderWidth: 1,
    borderColor: '#FCD5B5',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  consentWarningText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9A3412',
    lineHeight: 17,
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    gap: 18,
    paddingBottom: 20,
  },
  section: {
    gap: 6,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1C1917',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  sectionDescription: {
    fontSize: 12.5,
    color: '#57534E',
    lineHeight: 17,
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#F8F7F5',
    borderWidth: 1.5,
    borderColor: '#E7E5E4',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
    fontWeight: '500',
    color: '#1C1917',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8F7F5',
    borderWidth: 1.5,
    borderColor: '#E7E5E4',
    borderRadius: 12,
    padding: 8,
  },
  stepBtnOutline: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E7E5E4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnOutlineText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1C1917',
  },
  stepBtnFilled: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: theme.colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnFilledText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  stepValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1C1917',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E7E5E4',
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: '#FFF4EB',
    borderColor: theme.colors.secondary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#57534E',
  },
  chipTextActive: {
    fontWeight: '700',
    color: theme.colors.secondary,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F0ECE7',
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#F5F5F4',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#1C1917',
  },
  saveBtn: {
    flex: 1.6,
    backgroundColor: theme.colors.secondary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
