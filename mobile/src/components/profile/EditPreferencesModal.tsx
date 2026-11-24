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
import { theme } from '../../constants/theme';
import { CloseIcon, CheckIcon } from '../common/VectorIcons';
import api from '../../services/api';
import { sanitizeErrorMessage } from '../../utils/friendlyError';
import type { DifficultyLevel, UserProfile } from '../../types/api';

const DISEASE_OPTIONS = [
  'Diabetes',
  'Hipertensão (DASH)',
  'Baixo FODMAP',
  'Anti-inflamatório',
  'Dieta MIND',
  'Doença Celíaca',
];

const DIET_OPTIONS = [
  'Vegano',
  'Vegetariano',
  'Sem Glúten',
  'Zero Lactose',
  'Low Carb',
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
  options: string[];
  selected: string[];
  accentColor: string;
  onToggle: (value: string) => void;
}

const ChipGroup: React.FC<ChipGroupProps> = ({
  title,
  options,
  selected,
  accentColor,
  onToggle,
}) => (
  <View style={styles.section}>
    <Text style={styles.sectionLabel}>{title}</Text>
    <View style={styles.chipsWrap}>
      {options.map((opt) => {
        const active = selected.some((s) => s.toLowerCase() === opt.toLowerCase());
        return (
          <TouchableOpacity
            key={opt}
            style={[
              styles.chip,
              active && { backgroundColor: accentColor, borderColor: '#0C0A09' },
            ]}
            onPress={() => onToggle(opt)}
            activeOpacity={0.75}
          >
            {active && <CheckIcon size={12} color="#0C0A09" />}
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
  const [displayName, setDisplayName] = useState('');
  const [literacy, setLiteracy] = useState<DifficultyLevel>('BEGINNER');
  const [preferredTime, setPreferredTime] = useState('30min');
  const [portions, setPortions] = useState(2);
  const [diseases, setDiseases] = useState<string[]>([]);
  const [diets, setDiets] = useState<string[]>([]);
  const [restrictions, setRestrictions] = useState<string[]>([]);
  const [textures, setTextures] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible || !profile) return;
    setDisplayName(profile.displayName || '');
    setLiteracy(profile.culinaryLiteracyLevel || 'BEGINNER');
    setPreferredTime(profile.preferredCookingTime || '30min');
    setPortions(profile.defaultPortions || 2);
    setDiseases(profile.diseases || []);
    setDiets(profile.diets || []);
    setRestrictions(profile.dietaryRestrictions || []);
    setTextures(profile.textureAversions || []);
  }, [visible, profile]);

  const toggleInList = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, value: string) => {
    const exists = list.some((item) => item.toLowerCase() === value.toLowerCase());
    if (exists) {
      setList(list.filter((item) => item.toLowerCase() !== value.toLowerCase()));
    } else {
      setList([...list, value]);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const updated = await api.auth.updateMe({
        displayName: displayName.trim() || profile?.displayName || undefined,
        culinaryLiteracyLevel: literacy,
        preferredCookingTime: preferredTime,
        defaultPortions: portions,
        diseases,
        diets,
        dietaryRestrictions: restrictions,
        textureAversions: textures,
      });
      onUpdated(updated);
      onClose();
    } catch (err: any) {
      Alert.alert(
        'Erro ao Salvar',
        sanitizeErrorMessage(err, 'Não foi possível atualizar suas preferências agora.', 'perfil')
      );
    } finally {
      setSaving(false);
    }
  };

  const healthConsentRevoked = profile?.lgpdConsent?.sensitiveHealthDataConsent === false;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Preferências & Restrições</Text>
              <Text style={styles.subtitle}>Personalize sua segurança e sugestões do Chef Nano</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <CloseIcon size={18} color="#0C0A09" />
            </TouchableOpacity>
          </View>

          {healthConsentRevoked && (
            <View style={styles.consentWarning}>
              <Text style={styles.consentWarningText}>
                Consentimento LGPD para dados de saúde revogado. Reative em Privacidade (LGPD) caso deseje filtrar por condições ou restrições.
              </Text>
            </View>
          )}

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Nome de Exibição</Text>
              <TextInput
                style={styles.input}
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Como devemos te chamar?"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Nível Culinário</Text>
              <View style={styles.chipsWrap}>
                {LITERACY_OPTIONS.map((opt) => {
                  const active = literacy === opt.value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      style={[styles.chip, active && { backgroundColor: '#FED74C' }]}
                      onPress={() => setLiteracy(opt.value)}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={styles.rowFields}>
              <View style={[styles.section, { flex: 1 }]}>
                <Text style={styles.sectionLabel}>Porções Padrão</Text>
                <View style={styles.stepper}>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => setPortions((p) => Math.max(1, p - 1))}
                  >
                    <Text style={styles.stepBtnText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.stepValue}>{portions}</Text>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => setPortions((p) => Math.min(12, p + 1))}
                  >
                    <Text style={styles.stepBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={[styles.section, { flex: 1.4 }]}>
                <Text style={styles.sectionLabel}>Tempo Ideal</Text>
                <View style={styles.chipsWrap}>
                  {TIME_OPTIONS.map((t) => {
                    const active = preferredTime === t;
                    return (
                      <TouchableOpacity
                        key={t}
                        style={[styles.chip, active && { backgroundColor: '#FED7AA' }]}
                        onPress={() => setPreferredTime(t)}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{t}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>

            <ChipGroup
              title="Restrições e Alérgenos"
              options={ALLERGEN_OPTIONS}
              selected={restrictions}
              accentColor="#FEE2E2"
              onToggle={(v) => toggleInList(restrictions, setRestrictions, v)}
            />

            <ChipGroup
              title="Condições de Saúde / Acompanhamento"
              options={DISEASE_OPTIONS}
              selected={diseases}
              accentColor="#DBEAFE"
              onToggle={(v) => toggleInList(diseases, setDiseases, v)}
            />

            <ChipGroup
              title="Dietas e Estilo Alimentar"
              options={DIET_OPTIONS}
              selected={diets}
              accentColor="#DCFCE7"
              onToggle={(v) => toggleInList(diets, setDiets, v)}
            />

            <ChipGroup
              title="Aversões a Texturas"
              options={TEXTURE_OPTIONS}
              selected={textures}
              accentColor="#FEF3C7"
              onToggle={(v) => toggleInList(textures, setTextures, v)}
            />
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={saving}>
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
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
    backgroundColor: 'rgba(12, 10, 9, 0.72)',
    justifyContent: 'flex-end',
  },
  card: {
    maxHeight: '88%',
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    padding: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0C0A09',
  },
  subtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentWarning: {
    backgroundColor: '#FEF3C7',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
  },
  consentWarningText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
    lineHeight: 16,
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    gap: 14,
    paddingBottom: 16,
  },
  section: {
    gap: 6,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '600',
    color: '#0C0A09',
  },
  rowFields: {
    flexDirection: 'row',
    gap: 12,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    padding: 6,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#FED74C',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0C0A09',
  },
  stepValue: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0C0A09',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  chipTextActive: {
    fontWeight: '800',
    color: '#0C0A09',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
  },
  saveBtn: {
    flex: 1.6,
    backgroundColor: '#FF6B00',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
});
