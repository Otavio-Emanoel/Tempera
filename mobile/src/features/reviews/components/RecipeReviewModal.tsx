import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { theme } from '../../../constants/theme';
import { StarIcon, CloseIcon, CheckIcon, CameraIcon } from '../../../components/common/VectorIcons';
import api from '../../../services/api';

interface RecipeReviewModalProps {
  visible: boolean;
  recipeId: string;
  recipeTitle: string;
  onClose: () => void;
}

const INCLUSIVE_TAG_OPTIONS = [
  { id: 'zero-lactose', label: '🌿 100% Sem Lactose' },
  { id: 'sem-gluten', label: '🌾 100% Sem Glúten' },
  { id: 'textura-macia', label: '🥄 Textura Macia' },
  { id: 'textura-crocante', label: '🥨 Textura Crocante' },
  { id: 'facil-iniciante', label: '👶 Fácil para Iniciante' },
  { id: 'baixo-sodio', label: '🧂 Baixo Sódio' },
  { id: 'acessivel-gestos', label: '🖐️ Fácil com Gestos' },
];

export const RecipeReviewModal: React.FC<RecipeReviewModalProps> = ({
  visible,
  recipeId,
  recipeTitle,
  onClose,
}) => {
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['zero-lactose']);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleTag = (tagId: string) => {
    if (selectedTags.includes(tagId)) {
      setSelectedTags(selectedTags.filter((t) => t !== tagId));
    } else {
      setSelectedTags([...selectedTags, tagId]);
    }
  };

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      await api.reviews.create(recipeId, {
        rating,
        comment,
        inclusiveTags: selectedTags,
      });

      // Também grava no histórico de cozimento
      await api.history.recordCooking({
        recipeId,
        notes: comment,
        timeSpentMinutes: 20,
      });

      Alert.alert(
        '⭐ Avaliação Enviada!',
        'Sua avaliação inclusiva ajuda outras pessoas a cozinharem com segurança e confiança!',
        [{ text: 'Maravilha!', onPress: onClose }]
      );
    } catch (err: any) {
      Alert.alert('Erro ao enviar', err?.message || 'Falha ao registrar avaliação.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderTitleBox}>
              <Text style={styles.modalTitle}>Avaliação Inclusiva</Text>
              <Text style={styles.modalSubtitle} numberOfLines={1}>
                {recipeTitle}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <CloseIcon size={16} color="#0C0A09" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody} showsVerticalScrollIndicator={false}>
            {/* Seletor de Estrelas */}
            <View style={styles.starsSection}>
              <Text style={styles.sectionLabel}>Como foi sua experiência culinária?</Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity
                    key={star}
                    style={styles.starBtn}
                    onPress={() => setRating(star)}
                    activeOpacity={0.7}
                  >
                    <StarIcon
                      size={32}
                      color={star <= rating ? '#F57820' : '#E5E7EB'}
                    />
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.ratingText}>{rating} de 5 estrelas</Text>
            </View>

            {/* Chips de Tags Inclusivas */}
            <View style={styles.tagsSection}>
              <Text style={styles.sectionLabel}>Destaques de Inclusão & Textura:</Text>
              <View style={styles.tagsWrap}>
                {INCLUSIVE_TAG_OPTIONS.map((tag) => {
                  const isSelected = selectedTags.includes(tag.id);
                  return (
                    <TouchableOpacity
                      key={tag.id}
                      style={[styles.tagChip, isSelected && styles.tagChipActive]}
                      onPress={() => toggleTag(tag.id)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.tagChipText, isSelected && styles.tagChipTextActive]}>
                        {tag.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Comentário */}
            <View style={styles.commentSection}>
              <Text style={styles.sectionLabel}>Seu Comentário ou Dica:</Text>
              <TextInput
                style={styles.commentInput}
                placeholder="Conte o que achou da textura, sabor e facilidade..."
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={3}
                value={comment}
                onChangeText={setComment}
              />
            </View>
          </ScrollView>

          {/* Rodapé com Ação */}
          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.submitButton, isSubmitting && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#0C0A09" />
              ) : (
                <Text style={styles.submitButtonText}>Publicar Avaliação</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 9, 0.65)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFF9F2',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 3,
    borderColor: '#0C0A09',
    maxHeight: '85%',
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 2.5,
    borderBottomColor: '#0C0A09',
  },
  modalHeaderTitleBox: {
    flex: 1,
    marginRight: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0C0A09',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#787878',
    fontWeight: '600',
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
  modalBody: {
    padding: 16,
    gap: 16,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
    marginBottom: 8,
  },
  starsSection: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
  },
  starsRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 6,
  },
  starBtn: {
    padding: 4,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F57820',
  },
  tagsSection: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 14,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tagChipActive: {
    backgroundColor: '#FED74C',
    borderColor: '#0C0A09',
  },
  tagChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
  },
  tagChipTextActive: {
    color: '#0C0A09',
    fontWeight: '800',
  },
  commentSection: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 14,
  },
  commentInput: {
    height: 70,
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    color: '#0C0A09',
    backgroundColor: '#FAFAF9',
    textAlignVertical: 'top',
  },
  modalFooter: {
    paddingHorizontal: 16,
    marginTop: 8,
  },
  submitButton: {
    backgroundColor: '#FED74C',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0C0A09',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
