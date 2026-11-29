import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { StarIcon, CloseIcon } from '../../../components/common/VectorIcons';
import { AlertModal } from '../../../components/common/AlertModal';
import { getFriendlyErrorMessage } from '../../../utils/friendlyError';
import { useAuth } from '../../../contexts/AuthContext';
import { RatingNanoMascot } from './RatingNanoMascot';
import type { Review } from '../../../types/api';
import api from '../../../services/api';

interface RecipeReviewModalProps {
  visible: boolean;
  recipeId: string;
  recipeTitle: string;
  onClose: () => void;
  onSuccess?: (createdReview?: Review) => void;
  onDelete?: () => void;
  initialReview?: Review | null;
}

const INCLUSIVE_TAG_OPTIONS = [
  { id: 'LACTOSE_FREE_FRIENDLY', label: '100% Sem Lactose' },
  { id: 'GLUTEN_FREE_FRIENDLY', label: '100% Sem Glúten' },
  { id: 'SOFT_EASY_TEXTURE', label: 'Textura Macia' },
  { id: 'CRISPY_TEXTURE', label: 'Textura Crocante' },
  { id: 'CLEAR_FOR_BEGINNERS', label: 'Fácil p/ Iniciantes' },
  { id: 'LOW_SODIUM', label: 'Baixo Sódio' },
  { id: 'QUICK_AND_EASY', label: 'Rápido & Prático' },
  { id: 'MOTOR_ACCESSIBLE', label: 'Fácil com Gestos' },
];

export const RecipeReviewModal: React.FC<RecipeReviewModalProps> = ({
  visible,
  recipeId,
  recipeTitle,
  onClose,
  onSuccess,
  onDelete,
  initialReview,
}) => {
  const { isGuest, user, navigateToAuth } = useAuth();
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Estado para o AlertModal customizado Neo-Brutalist
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title?: string;
    message: string;
    buttonText?: string;
    variant?: 'angry' | 'success' | 'info';
    secondaryButtonText?: string;
    onSecondaryPress?: () => void;
    onClose?: () => void;
    rating?: number;
  }>({
    visible: false,
    message: '',
  });

  const closeAlert = () => {
    setAlertConfig((prev) => ({ ...prev, visible: false }));
  };

  useEffect(() => {
    if (visible) {
      if (initialReview) {
        setRating(initialReview.rating || 5);
        setSelectedTags(initialReview.inclusiveTags || []);
        setComment(initialReview.comment || '');
      } else {
        setRating(5);
        setSelectedTags([]);
        setComment('');
      }
      setIsSubmitting(false);
      setAlertConfig({ visible: false, message: '' });
    }
  }, [visible, initialReview]);

  const toggleTag = (tagId: string) => {
    if (selectedTags.includes(tagId)) {
      setSelectedTags(selectedTags.filter((t) => t !== tagId));
    } else {
      setSelectedTags([...selectedTags, tagId]);
    }
  };

  const handleSubmit = async () => {
    // 1. Validação de Convidado / Autenticação
    if (isGuest) {
      setAlertConfig({
        visible: true,
        title: 'Crie uma Conta para Avaliar',
        message:
          'Para registrar sua nota e dicas nas receitas do Tempera, faça login ou crie sua conta gratuitamente.',
        buttonText: 'Fazer Login',
        variant: 'info',
        secondaryButtonText: 'Agora Não',
        onSecondaryPress: closeAlert,
        onClose: () => {
          closeAlert();
          onClose();
          navigateToAuth?.('Login');
        },
      });
      return;
    }

    // 2. Validação da Nota de 1 a 5 estrelas
    if (!rating || rating < 1 || rating > 5) {
      setAlertConfig({
        visible: true,
        title: 'Escolha uma Nota',
        message: 'Por favor, selecione de 1 a 5 estrelas para compartilhar o que achou da receita.',
        variant: 'angry',
        buttonText: 'Entendi',
        onClose: closeAlert,
      });
      return;
    }

    // 3. Validação do tamanho do comentário (máximo 500 caracteres)
    if (comment.trim().length > 500) {
      setAlertConfig({
        visible: true,
        title: 'Comentário Muito Longo',
        message: `Seu comentário tem ${comment.trim().length} caracteres. O limite máximo permitido é de 500 caracteres.`,
        variant: 'angry',
        buttonText: 'Ajustar Texto',
        onClose: closeAlert,
      });
      return;
    }

    try {
      setIsSubmitting(true);
      const isEditing = Boolean(initialReview);
      const targetUserId = initialReview?.userId || user?.uid;
      const savedReview =
        isEditing && targetUserId
          ? await api.reviews.update(recipeId, targetUserId, {
              rating,
              comment: comment.trim(),
              inclusiveTags: selectedTags,
            })
          : await api.reviews.create(recipeId, {
              rating,
              comment: comment.trim(),
              inclusiveTags: selectedTags,
            });

      let successTitle = isEditing ? 'Avaliação Atualizada!' : 'Avaliação Enviada!';
      let successMsg = 'Sua avaliação ajuda toda a comunidade a cozinhar com muito mais segurança e sabor!';
      if (rating <= 2) {
        successTitle = 'Obrigado pelo Feedback Sincero!';
        successMsg = 'Anotamos suas observações para aprimorar a receita. O Chef Nano agradece sua honestidade!';
      } else if (rating === 5) {
        successTitle = isEditing ? 'Avaliação Atualizada!' : 'Avaliação Enviada!';
        successMsg = 'O Chef Nano ficou radiante! Sua avaliação de gala vai inspirar muitos cozinheiros!';
      }

      setAlertConfig({
        visible: true,
        title: successTitle,
        message: successMsg,
        buttonText: 'Maravilha!',
        variant: 'success',
        rating,
        onClose: () => {
          closeAlert();
          onSuccess?.(savedReview);
          onClose();
        },
      });
    } catch (err: any) {
      const friendly = getFriendlyErrorMessage(err, 'avaliar');
      setAlertConfig({
        visible: true,
        title: friendly.title,
        message: friendly.message,
        buttonText: friendly.buttonText,
        variant: 'angry',
        onClose: () => {
          closeAlert();
          if (friendly.isAuthError) {
            onClose();
            navigateToAuth?.('Login');
          }
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View testID="review-modal" style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Header Neo-Brutalist */}
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderTitleBox}>
              <Text style={styles.modalTitle}>{initialReview ? 'Editar Avaliação' : 'Avaliação'}</Text>
              <Text style={styles.modalSubtitle} numberOfLines={1}>
                {recipeTitle}
              </Text>
            </View>
            <TouchableOpacity testID="review-close-button" style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <CloseIcon size={16} color="#0C0A09" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody} showsVerticalScrollIndicator={false}>
            {/* Seletor de Estrelas com Mascote Nano Reativo */}
            <View style={styles.starsSection}>
              <Text style={styles.sectionLabel}>Como foi sua experiência culinária?</Text>

              {/* Mascote Nano Reativo à Quantidade de Estrelas (Quanto menos mais triste, quanto mais mais feliz) */}
              <RatingNanoMascot rating={rating} />

              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity
                    key={star}
                    testID={`review-star-${star}`}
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

            {/* Chips de Características e Destaques */}
            <View style={styles.tagsSection}>
              <Text style={styles.sectionLabel}>Destaques & Características:</Text>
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

            {/* Comentário com Contador de Caracteres */}
            <View style={styles.commentSection}>
              <View style={styles.commentHeader}>
                <Text style={styles.sectionLabel}>Seu Comentário ou Dica:</Text>
                <Text style={[styles.charCount, comment.length > 500 && styles.charCountOver]}>
                  {comment.length}/500
                </Text>
              </View>
              <TextInput
                testID="review-comment-input"
                style={[styles.commentInput, comment.length > 500 && styles.commentInputOver]}
                placeholder="Conte o que achou da textura, sabor e facilidade..."
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={3}
                maxLength={600}
                value={comment}
                onChangeText={setComment}
              />
            </View>
          </ScrollView>

          {/* Rodapé com Botão Neo-Brutalist */}
          <View style={styles.modalFooter}>
            {initialReview && onDelete && (
              <TouchableOpacity
                testID="review-delete-button"
                style={[styles.deleteReviewButton, isSubmitting && styles.buttonDisabled]}
                onPress={() => {
                  setAlertConfig({
                    visible: true,
                    title: 'Excluir Avaliação?',
                    message: 'Tem certeza que deseja apagar sua avaliação desta receita?',
                    variant: 'angry',
                    buttonText: 'Excluir',
                    secondaryButtonText: 'Cancelar',
                    onSecondaryPress: closeAlert,
                    onClose: async () => {
                      closeAlert();
                      try {
                        setIsSubmitting(true);
                        await api.reviews.delete(recipeId, initialReview?.userId);
                        onClose();
                        onDelete();
                      } catch (err: any) {
                        const friendly = getFriendlyErrorMessage(err, 'remover');
                        setAlertConfig({
                          visible: true,
                          title: friendly.title,
                          message: friendly.message,
                          variant: 'angry',
                          buttonText: friendly.buttonText,
                          onClose: closeAlert,
                        });
                      } finally {
                        setIsSubmitting(false);
                      }
                    },
                  });
                }}
                disabled={isSubmitting}
                activeOpacity={0.8}
              >
                <Text style={styles.deleteReviewButtonText}>Excluir</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              testID="review-submit-button"
              style={[styles.submitButton, { flex: 1 }, isSubmitting && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#0C0A09" />
              ) : (
                <Text style={styles.submitButtonText}>{initialReview ? 'Atualizar Avaliação' : 'Publicar Avaliação'}</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* AlertModal Inline (useNativeModal={false} para sobreposição fluida sem conflito de Modal) */}
          <AlertModal
            visible={alertConfig.visible}
            title={alertConfig.title}
            message={alertConfig.message}
            buttonText={alertConfig.buttonText}
            variant={alertConfig.variant}
            secondaryButtonText={alertConfig.secondaryButtonText}
            onSecondaryPress={alertConfig.onSecondaryPress}
            onClose={alertConfig.onClose || closeAlert}
            useNativeModal={false}
            rating={alertConfig.rating}
          />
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
    maxHeight: '88%',
    paddingBottom: 24,
    position: 'relative',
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
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  charCount: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  charCountOver: {
    color: '#EF4444',
    fontWeight: '800',
  },
  commentInput: {
    height: 76,
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    color: '#0C0A09',
    backgroundColor: '#FAFAF9',
    textAlignVertical: 'top',
  },
  commentInputOver: {
    borderColor: '#EF4444',
    borderWidth: 2,
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    marginTop: 8,
  },
  deleteReviewButton: {
    backgroundColor: '#FEE2E2',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  deleteReviewButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#B91C1C',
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
