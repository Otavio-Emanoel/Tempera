import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { StarIcon, ChefHatIcon, TrashIcon, EditIcon } from '../../../components/common/VectorIcons';
import type { ReviewsSummary, Review, UserRole } from '../../../types/api';
import { formatInclusiveTag, formatReviewDate } from '../../../utils/formatters';
import { resolveAvatarUrl } from '../../../utils/avatarUrl';
import { resolveMediaUrl } from '../../../utils/mediaUrl';

interface RecipeReviewsSectionProps {
  summary: ReviewsSummary | null;
  myReview: Review | null;
  loading: boolean;
  currentUserId?: string | null;
  currentUserRole?: UserRole | string | null;
  onOpenReviewModal: () => void;
  onEditReview?: (review: Review) => void;
  onDeleteReview?: (review: Review) => void;
  onDeleteMyReview?: () => void;
}

const ReviewAvatar: React.FC<{ photoURL?: string | null; displayName?: string }> = ({
  photoURL,
  displayName,
}) => {
  const [hasError, setHasError] = React.useState(false);
  const initial = (displayName || 'C').trim().charAt(0).toUpperCase() || 'C';
  const resolvedAvatar = resolveAvatarUrl(photoURL);

  return (
    <View style={styles.userAvatar}>
      {resolvedAvatar && !hasError ? (
        <Image
          source={{ uri: resolvedAvatar }}
          style={styles.avatarImg}
          onError={() => setHasError(true)}
        />
      ) : (
        <Text style={styles.avatarInitial}>{initial}</Text>
      )}
    </View>
  );
};

export const RecipeReviewsSection: React.FC<RecipeReviewsSectionProps> = ({
  summary,
  myReview,
  loading,
  currentUserId,
  currentUserRole,
  onOpenReviewModal,
  onEditReview,
  onDeleteReview,
  onDeleteMyReview,
}) => {
  const totalReviews = summary?.totalReviews || (myReview ? 1 : 0);
  const averageRating =
    summary && summary.averageRating > 0
      ? summary.averageRating
      : myReview
      ? Number(myReview.rating) || 0
      : 0;
  const starsBreakdown = summary?.starsBreakdown || {};

  // Filtra as avaliações de outros usuários para não duplicar a "Sua Avaliação"
  const communityReviews = (summary?.reviews || []).filter(
    (r) => !myReview || (r.userId !== myReview.userId && r.id !== myReview.id)
  );

  return (
    <View style={styles.sectionContainer}>
      {/* Título da Seção */}
      <View style={styles.sectionHeader}>
        <View style={styles.sectionHeaderIcon}>
          <StarIcon size={20} color="#0C0A09" />
        </View>
        <View style={styles.sectionHeaderTextBox}>
          <Text style={styles.sectionTitle}>Avaliações da Comunidade</Text>
          <Text style={styles.sectionSubtitle}>
            Opiniões, notas e dicas de quem já cozinhou esta receita
          </Text>
        </View>
      </View>

      {/* CARD DESTACADO: SUA AVALIAÇÃO (Aparece para você quando você avaliou!) */}
      {myReview && (() => {
        const myPhoto = resolveMediaUrl(myReview.photoUrl);
        const myEdited = Boolean(
          myReview.updatedAt && myReview.createdAt && myReview.updatedAt !== myReview.createdAt
        );
        return (
          <View style={styles.myReviewCard}>
            <View style={styles.myReviewHeader}>
              <View style={styles.myReviewBadge}>
                <Text style={styles.myReviewBadgeText}>SUA AVALIAÇÃO</Text>
              </View>
              <Text style={styles.myReviewDate}>
                {formatReviewDate(myReview.createdAt || myReview.updatedAt)}
                {myEdited ? ' · (editado)' : ''}
              </Text>
            </View>

            {/* Estrelas da sua avaliação */}
            <View style={styles.myReviewStarsRow}>
              {[1, 2, 3, 4, 5].map((s) => (
                <StarIcon
                  key={s}
                  size={20}
                  color={s <= myReview.rating ? '#F57820' : '#E5E7EB'}
                />
              ))}
              <Text style={styles.myReviewRatingText}>{myReview.rating} de 5 estrelas</Text>
            </View>

            {/* Seu comentário */}
            {myReview.comment ? (
              <View style={styles.myReviewCommentBox}>
                <Text style={styles.myReviewCommentText}>"{myReview.comment}"</Text>
              </View>
            ) : (
              <Text style={styles.myReviewNoComment}>Você avaliou com nota sem comentário.</Text>
            )}

            {myPhoto && (
              <Image source={{ uri: myPhoto }} style={styles.reviewPhoto} resizeMode="cover" />
            )}

            {/* Suas tags inclusivas marcadas */}
            {myReview.inclusiveTags && myReview.inclusiveTags.length > 0 && (
              <View style={styles.tagsWrap}>
                {myReview.inclusiveTags.map((tag, idx) => (
                  <View key={idx} style={styles.myTagChip}>
                    <Text style={styles.myTagChipText}>{formatInclusiveTag(tag)}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Botões de Editar e Excluir Minha Avaliação */}
            <View style={styles.myReviewActionsRow}>
              <TouchableOpacity
                testID="review-edit-my-btn"
                style={[styles.editMyReviewBtn, { flex: 1 }]}
                onPress={() => (onEditReview ? onEditReview(myReview) : onOpenReviewModal())}
                activeOpacity={0.8}
              >
                <EditIcon size={14} color="#0C0A09" />
                <Text style={styles.editMyReviewBtnText}>Editar Minha Avaliação</Text>
              </TouchableOpacity>
              {(onDeleteReview || onDeleteMyReview) && (
                <TouchableOpacity
                  testID="review-delete-my-btn"
                  style={styles.deleteMyReviewBtn}
                  onPress={() => (onDeleteReview ? onDeleteReview(myReview) : onDeleteMyReview?.())}
                  activeOpacity={0.8}
                  accessibilityLabel="Excluir minha avaliação"
                >
                  <TrashIcon size={15} color="#B91C1C" />
                  <Text style={styles.deleteMyReviewBtnText}>Excluir</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        );
      })()}

      {/* CARD RESUMO E MÉDIA GERAL */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryTopRow}>
          <View style={styles.summaryScoreBox}>
            <Text style={styles.summaryAverageText}>
              {totalReviews > 0 && averageRating > 0 ? averageRating.toFixed(1) : '—'}
            </Text>
            <View style={styles.summaryStarsRow}>
              {[1, 2, 3, 4, 5].map((s) => (
                <StarIcon
                  key={s}
                  size={16}
                  color={totalReviews > 0 && s <= Math.round(averageRating) ? '#F57820' : '#E5E7EB'}
                />
              ))}
            </View>
            <Text style={styles.summaryTotalText}>
              {totalReviews === 0
                ? 'Nenhuma avaliação ainda'
                : totalReviews === 1
                ? '1 avaliação registrada'
                : `${totalReviews} avaliações registradas`}
            </Text>
          </View>

          {/* Botão de Avaliar ou Editar */}
          <TouchableOpacity
            testID="review-open-modal-btn"
            style={styles.ctaReviewBtn}
            onPress={onOpenReviewModal}
            activeOpacity={0.8}
          >
            <Text style={styles.ctaReviewBtnText}>
              {myReview ? 'Editar Nota' : 'Avaliar Receita'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* BARRAS DE DISTRIBUIÇÃO DAS ESTRELAS (5 a 1) */}
        {totalReviews > 0 && (
          <View style={styles.breakdownContainer}>
            {[5, 4, 3, 2, 1].map((starLevel) => {
              const count = Number(starsBreakdown[starLevel] || 0);
              const percentage = totalReviews > 0 ? Math.min(100, Math.round((count / totalReviews) * 100)) : 0;

              return (
                <View key={starLevel} style={styles.breakdownRow}>
                  <Text style={styles.breakdownStarLabel}>{starLevel}★</Text>
                  <View style={styles.breakdownTrack}>
                    <View
                      style={[
                        styles.breakdownFill,
                        {
                          width: `${percentage}%`,
                          backgroundColor: starLevel >= 4 ? '#FED74C' : starLevel === 3 ? '#FDE68A' : '#F97316',
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.breakdownCountText}>{count}</Text>
                </View>
              );
            })}
          </View>
        )}

        {/* DESTAQUES INCLUSIVOS & CARACTERÍSTICAS DA COMUNIDADE */}
        {summary?.topInclusiveTags && summary.topInclusiveTags.length > 0 && (
          <View style={styles.topTagsContainer}>
            <Text style={styles.topTagsTitle}>Destaques apontados pelos cozinheiros:</Text>
            <View style={styles.tagsWrap}>
              {summary.topInclusiveTags.map((item, idx) => (
                <View key={idx} style={styles.inclusiveTagBadge}>
                  <Text style={styles.inclusiveTagBadgeText}>
                    {formatInclusiveTag(item.tag || item.label)} ({item.count})
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* LISTA DE AVALIAÇÕES DA COMUNIDADE */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color="#F57820" />
          <Text style={styles.loadingText}>Carregando avaliações...</Text>
        </View>
      ) : communityReviews.length > 0 ? (
        <View style={styles.reviewsList}>
          <Text style={styles.listSectionTitle}>Comentários dos Membros ({communityReviews.length})</Text>

          {communityReviews.map((rev) => {
            const isEdited = Boolean(
              rev.updatedAt && rev.createdAt && rev.updatedAt !== rev.createdAt
            );
            const canManage = Boolean(
              currentUserRole === 'ADMIN' || (currentUserId && rev.userId === currentUserId)
            );
            const dishPhoto = resolveMediaUrl(rev.photoUrl);

            return (
              <View key={rev.id || `${rev.userId}-${rev.createdAt}`} style={styles.reviewItemCard}>
                <View style={styles.reviewItemHeader}>
                  <ReviewAvatar photoURL={rev.userPhotoURL} displayName={rev.userDisplayName} />
                  <View style={styles.userInfoBox}>
                    <Text style={styles.userName}>{rev.userDisplayName || 'Cozinheiro Tempera'}</Text>
                    <View style={styles.reviewMetaRow}>
                      <View style={styles.starsRowInline}>
                        {[1, 2, 3, 4, 5].map((s) => (
                          <StarIcon
                            key={s}
                            size={13}
                            color={s <= rev.rating ? '#F57820' : '#E5E7EB'}
                          />
                        ))}
                      </View>
                      <Text style={styles.reviewDateText}>
                        {formatReviewDate(rev.createdAt || rev.updatedAt)}
                        {isEdited ? ' · (editado)' : ''}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.reviewRatingPill}>
                    <StarIcon size={12} color="#0C0A09" />
                    <Text style={styles.reviewRatingPillText}>{Number(rev.rating).toFixed(1)}</Text>
                  </View>
                </View>

                {rev.comment ? (
                  <View style={styles.reviewCommentBox}>
                    <Text style={styles.reviewCommentText}>{rev.comment}</Text>
                  </View>
                ) : null}

                {dishPhoto && (
                  <Image source={{ uri: dishPhoto }} style={styles.reviewPhoto} resizeMode="cover" />
                )}

                {rev.inclusiveTags && rev.inclusiveTags.length > 0 && (
                  <View style={styles.tagsWrap}>
                    {rev.inclusiveTags.map((t, i) => (
                      <View key={i} style={styles.memberTagChip}>
                        <Text style={styles.memberTagChipText}>{formatInclusiveTag(t)}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {canManage && (onEditReview || onDeleteReview) && (
                  <View style={styles.reviewItemActionsRow}>
                    {onEditReview && (
                      <TouchableOpacity
                        style={styles.reviewEditBtn}
                        onPress={() => onEditReview(rev)}
                        activeOpacity={0.8}
                        accessibilityLabel={`Editar avaliação de ${rev.userDisplayName || 'membro'}`}
                      >
                        <EditIcon size={13} color="#0C0A09" />
                        <Text style={styles.reviewEditBtnText}>Editar</Text>
                      </TouchableOpacity>
                    )}
                    {onDeleteReview && (
                      <TouchableOpacity
                        style={styles.reviewDeleteBtn}
                        onPress={() => onDeleteReview(rev)}
                        activeOpacity={0.8}
                        accessibilityLabel={`Excluir avaliação de ${rev.userDisplayName || 'membro'}`}
                      >
                        <TrashIcon size={13} color="#B91C1C" />
                        <Text style={styles.reviewDeleteBtnText}>Excluir</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      ) : !myReview ? (
        /* ESTADO VAZIO: NENHUMA AVALIAÇÃO AINDA */
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconCircle}>
            <ChefHatIcon size={32} color="#0C0A09" />
          </View>
          <Text style={styles.emptyTitle}>Seja o primeiro a avaliar!</Text>
          <Text style={styles.emptySubtitle}>
            Compartilhe como foi a textura, os sabores e suas adaptações com toda a comunidade Tempera.
          </Text>
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={onOpenReviewModal}
            activeOpacity={0.8}
          >
            <Text style={styles.emptyActionBtnText}>Deixar Primeira Avaliação</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    marginTop: 20,
    marginBottom: 24,
    gap: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 2,
  },
  sectionHeaderIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeaderTextBox: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0C0A09',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    marginTop: 1,
  },

  /* CARD DA SUA AVALIAÇÃO */
  myReviewCard: {
    backgroundColor: '#FEFCE8',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    gap: 10,
  },
  myReviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  myReviewBadge: {
    backgroundColor: '#FED74C',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  myReviewBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#0C0A09',
    letterSpacing: 0.5,
  },
  myReviewDate: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
  },
  myReviewStarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  myReviewRatingText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#D97706',
    marginLeft: 4,
  },
  myReviewCommentBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 10,
    padding: 10,
  },
  myReviewCommentText: {
    fontSize: 13,
    color: '#1F2937',
    fontStyle: 'italic',
    lineHeight: 18,
  },
  myReviewNoComment: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  myTagChip: {
    backgroundColor: '#FED74C',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  myTagChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  editMyReviewBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
    marginTop: 2,
  },
  editMyReviewBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  myReviewActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  deleteMyReviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#FEE2E2',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  deleteMyReviewBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#B91C1C',
  },

  /* CARD GERAL DE RESUMO */
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    gap: 14,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryScoreBox: {
    gap: 2,
  },
  summaryAverageText: {
    fontSize: 32,
    fontWeight: '900',
    color: '#0C0A09',
  },
  summaryStarsRow: {
    flexDirection: 'row',
    gap: 4,
    marginVertical: 2,
  },
  summaryTotalText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
  },
  ctaReviewBtn: {
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  ctaReviewBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },

  /* BARRAS DE DISTRIBUIÇÃO */
  breakdownContainer: {
    borderTopWidth: 1.5,
    borderTopColor: '#F3F4F6',
    paddingTop: 12,
    gap: 6,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  breakdownStarLabel: {
    width: 22,
    fontSize: 11,
    fontWeight: '800',
    color: '#374151',
    textAlign: 'right',
  },
  breakdownTrack: {
    flex: 1,
    height: 9,
    backgroundColor: '#F3F4F6',
    borderRadius: 5,
    borderWidth: 1.2,
    borderColor: '#0C0A09',
    overflow: 'hidden',
  },
  breakdownFill: {
    height: '100%',
    borderRadius: 4,
  },
  breakdownCountText: {
    width: 22,
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
    textAlign: 'left',
  },

  /* TAGS INCLUSIVAS EM DESTAQUE */
  topTagsContainer: {
    borderTopWidth: 1.5,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
    gap: 8,
  },
  topTagsTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0C0A09',
  },
  inclusiveTagBadge: {
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  inclusiveTagBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#374151',
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },

  /* LISTA DE OUTRAS AVALIAÇÕES */
  reviewsList: {
    gap: 12,
    marginTop: 6,
  },
  listSectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
    marginLeft: 2,
  },
  reviewItemCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 14,
    padding: 14,
    gap: 8,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  reviewItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FED74C',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarInitial: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0C0A09',
  },
  userInfoBox: {
    flex: 1,
  },
  userName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },
  reviewMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  starsRowInline: {
    flexDirection: 'row',
    gap: 2,
  },
  reviewDateText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
  },
  reviewRatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FED74C',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  reviewRatingPillText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0C0A09',
  },
  reviewCommentBox: {
    backgroundColor: '#FFF9F2',
    borderWidth: 1.5,
    borderColor: '#E7E5E4',
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  reviewCommentText: {
    fontSize: 13,
    color: '#1C1917',
    lineHeight: 19,
    fontWeight: '500',
  },
  reviewPhoto: {
    width: '100%',
    height: 150,
    borderRadius: 10,
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    backgroundColor: '#F3F4F6',
  },
  reviewItemActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    paddingTop: 6,
    borderTopWidth: 1.5,
    borderTopColor: '#F3F4F6',
  },
  reviewEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF9C3',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  reviewEditBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  reviewDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  reviewDeleteBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B91C1C',
  },
  memberTagChip: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1.2,
    borderColor: '#0C0A09',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  memberTagChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#4B5563',
  },

  /* ESTADO VAZIO */
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.2,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    gap: 8,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FFF9F2',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0C0A09',
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 17,
    paddingHorizontal: 12,
  },
  emptyActionBtn: {
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 9,
    marginTop: 6,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  emptyActionBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0C0A09',
  },

  /* LOADING */
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
  },
  loadingText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
});
