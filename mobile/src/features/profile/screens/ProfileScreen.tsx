import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../../../constants/theme';
import {
  UserIcon,
  TrophyIcon,
  ClockIcon,
  CrownIcon,
  ChefHatIcon,
  LogOutIcon,
  ArrowRightIcon,
  CameraIcon,
  TrashIcon,
  SparklesIcon,
  HandGestureIcon,
} from '../../../components/common/VectorIcons';
import { GestureCalibrationModal } from '../../../components/gestures/GestureCalibrationModal';
import { VoiceCommandCheatSheetModal } from '../../../components/voice/VoiceCommandCheatSheetModal';
import { MicrophoneIcon } from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import { tokenStorage } from '../../../services/tokenStorage';
import type { UserProfile } from '../../../types/api';
import { useTabBarMode } from '../../../navigation/MainTabNavigator';
import { useAuth } from '../../../contexts/AuthContext';
import { LockIcon } from '../../../components/common/VectorIcons';
import { formatDifficulty } from '../../../utils/formatters';

interface ProfileScreenProps {
  navigation: any;
  onLogout?: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ navigation, onLogout }) => {
  const { isGuest, logout, navigateToAuth } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const { mode: navBarMode, toggleMode: toggleNavBarMode } = useTabBarMode();
  const [showGestureModal, setShowGestureModal] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);

  useEffect(() => {
    if (isGuest) {
      setLoading(false);
      return;
    }
    const loadProfile = async () => {
      try {
        setLoading(true);
        const data = await api.auth.getMe();
        setProfile(data);
      } catch (err: any) {
        Alert.alert('Erro', err?.message || 'Falha ao carregar perfil.');
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [isGuest]);

  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false);

  const handleAvatarOptions = () => {
    Alert.alert('Foto de Perfil', 'Escolha como deseja atualizar sua foto de perfil:', [
      {
        text: 'Avatar Mascote Nano',
        onPress: async () => {
          try {
            setIsUpdatingAvatar(true);
            const photoURL = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80';
            const updated = await api.auth.updateMe({ photoURL });
            setProfile(updated);
            Alert.alert('Sucesso', 'Foto de perfil atualizada!');
          } catch (err: any) {
            Alert.alert('Erro', err.message || 'Falha ao atualizar foto.');
          } finally {
            setIsUpdatingAvatar(false);
          }
        },
      },
      {
        text: 'Avatar Chef Clássico',
        onPress: async () => {
          try {
            setIsUpdatingAvatar(true);
            const photoURL = 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=400&q=80';
            const updated = await api.auth.updateMe({ photoURL });
            setProfile(updated);
            Alert.alert('Sucesso', 'Foto de perfil atualizada!');
          } catch (err: any) {
            Alert.alert('Erro', err.message || 'Falha ao atualizar foto.');
          } finally {
            setIsUpdatingAvatar(false);
          }
        },
      },
      ...(profile?.photoURL
        ? [
            {
              text: 'Remover Foto',
              style: 'destructive' as const,
              onPress: async () => {
                try {
                  setIsUpdatingAvatar(true);
                  await api.auth.removeAvatar();
                  setProfile((prev) => (prev ? { ...prev, photoURL: undefined } : null));
                  Alert.alert('Sucesso', 'Foto de perfil removida!');
                } catch (err: any) {
                  Alert.alert('Erro', err.message || 'Falha ao remover foto.');
                } finally {
                  setIsUpdatingAvatar(false);
                }
              },
            },
          ]
        : []),
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  const handleLogout = () => {
    Alert.alert(
      isGuest ? 'Sair do Modo Visitante' : 'Sair do Aplicativo',
      isGuest ? 'Deseja voltar para a tela de autenticação?' : 'Tem certeza que deseja encerrar sua sessão?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: () => {
            if (onLogout) {
              onLogout();
            }
            logout();
          },
        },
      ]
    );
  };

  if (isGuest) {
    return (
      <SafeAreaView style={styles.container}>
        {/* Header Visitante */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIconContainer}>
              <UserIcon size={24} color="#0C0A09" />
            </View>
            <View>
              <Text style={styles.headerTitle}>Meu Perfil</Text>
              <Text style={styles.headerSubtitle}>Modo Visitante (Sem Conta)</Text>
            </View>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Card Visitante */}
          <View style={styles.guestCard}>
            <View style={styles.guestAvatarContainer}>
              <View style={styles.guestAvatar}>
                <UserIcon size={38} color="#EA580C" />
              </View>
              <View style={styles.guestBadgePill}>
                <Text style={styles.guestBadgePillText}>VISITANTE</Text>
              </View>
            </View>

            <Text style={styles.guestCardTitle}>Visitante Tempera</Text>
            <Text style={styles.guestCardSub}>Sessão temporária ativa no aparelho</Text>
            <Text style={styles.guestCardDesc}>
              Você está explorando o app sem uma conta. Seus dados e preferências não estão sendo salvos na nuvem.
            </Text>

            <View style={styles.guestCardActions}>
              <TouchableOpacity
                style={styles.guestPrimaryBtn}
                onPress={() => navigateToAuth('Register')}
                activeOpacity={0.85}
              >
                <Text style={styles.guestPrimaryBtnText}>Criar Conta Gratuita</Text>
                <ArrowRightIcon size={16} color="#FFFFFF" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.guestSecondaryBtn}
                onPress={() => navigateToAuth('Login')}
                activeOpacity={0.7}
              >
                <Text style={styles.guestSecondaryBtnText}>Já tenho conta / Entrar</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Vitrine de Recursos Bloqueados */}
          <View style={styles.guestLockedSection}>
            <View style={styles.guestLockedSectionHeader}>
              <LockIcon size={16} color="#EA580C" />
              <Text style={styles.guestLockedSectionTitle}>Recursos Bloqueados para Visitantes</Text>
            </View>

            {[
              {
                title: 'Cardápio Semanal com IA',
                desc: 'Planejamento automático dos 7 dias adaptado aos seus horários.',
              },
              {
                title: 'Geladeira Inteligente',
                desc: 'Geração de pratos com os ingredientes que você tem em casa.',
              },
              {
                title: 'Lista de Compras Sincronizada',
                desc: 'Exportação direta do cardápio e organização por corredores.',
              },
              {
                title: 'Criação de Receitas Autorais',
                desc: 'Publique e compartilhe suas criações gastronômicas na comunidade.',
              },
              {
                title: 'Histórico & Conquistas',
                desc: 'Estatísticas de preparo e medalhas do cozinheiro inclusivo.',
              },
            ].map((item, idx) => (
              <View key={idx} style={styles.guestLockedItem}>
                <View style={styles.guestLockedIconBox}>
                  <LockIcon size={14} color="#78716C" />
                </View>
                <View style={styles.guestLockedTextBox}>
                  <Text style={styles.guestLockedItemTitle}>{item.title}</Text>
                  <Text style={styles.guestLockedItemDesc}>{item.desc}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Preferências Locais Permitidas */}
          <View style={styles.sectionCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <SparklesIcon size={18} color="#EA580C" />
              <Text style={styles.sectionTitle}>Aparência do Aplicativo</Text>
            </View>
            <Text style={styles.sectionDesc}>
              Personalize o estilo visual da barra de navegação inferior neste dispositivo:
            </Text>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={toggleNavBarMode}
              activeOpacity={0.7}
            >
              <View style={[styles.menuIconCircle, { backgroundColor: navBarMode === 'native' ? '#DBEAFE' : '#FED74C' }]}>
                <SparklesIcon size={18} color="#0C0A09" />
              </View>
              <View style={styles.menuTextContainer}>
                <Text style={styles.menuItemTitle}>
                  Navbar: {navBarMode === 'native' ? 'Dock Glass Minimalista' : 'Dock Glass Tempera'}
                </Text>
                <Text style={styles.menuItemSub}>
                  Toque para alternar o acabamento do dock oval
                </Text>
              </View>
              <ArrowRightIcon size={16} color="#0C0A09" />
            </TouchableOpacity>
          </View>

          {/* Botão Sair */}
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
            <LogOutIcon size={18} color="#EF4444" />
            <Text style={styles.logoutBtnText}>Sair do Modo Visitante</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIconContainer}>
            <UserIcon size={24} color="#0C0A09" />
          </View>
          <View>
            <Text style={styles.headerTitle}>Meu Perfil</Text>
            <Text style={styles.headerSubtitle}>Preferências Culinárias & Saúde</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Card do Usuário com Avatar Seguro */}
        <View style={styles.userCard}>
          <View style={styles.avatarWrapper}>
            <View style={styles.avatarCircle}>
              {profile?.photoURL ? (
                <Image source={{ uri: profile.photoURL }} style={styles.avatarImg} />
              ) : (
                <ChefHatIcon size={36} color="#0C0A09" />
              )}
              {isUpdatingAvatar && (
                <View style={styles.avatarLoadingOverlay}>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                </View>
              )}
            </View>
            <TouchableOpacity
              style={styles.cameraBadge}
              onPress={handleAvatarOptions}
              disabled={isUpdatingAvatar}
              activeOpacity={0.8}
            >
              <CameraIcon size={14} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <Text style={styles.userName}>{profile?.displayName || 'Chef Tempera'}</Text>
          <Text style={styles.userEmail}>{profile?.email || 'usuario@tempera.app'}</Text>

          <TouchableOpacity
            style={styles.changePhotoBtn}
            onPress={handleAvatarOptions}
            disabled={isUpdatingAvatar}
            activeOpacity={0.7}
          >
            <Text style={styles.changePhotoBtnText}>
              {profile?.photoURL ? 'Alterar foto de perfil' : '+ Adicionar foto de perfil'}
            </Text>
          </TouchableOpacity>

          <View style={styles.levelBadge}>
            <ChefHatIcon size={14} color="#0C0A09" />
            <Text style={styles.levelBadgeText}>
              Nível: {formatDifficulty(profile?.culinaryLiteracyLevel)}
            </Text>
          </View>
        </View>

        {/* Atalhos para Módulos Especiais */}
        <View style={styles.menuCard}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('Achievements')}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconCircle, { backgroundColor: '#FED74C' }]}>
              <TrophyIcon size={18} color="#0C0A09" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuItemTitle}>Conquistas & Troféus do Nano</Text>
              <Text style={styles.menuItemSub}>Ver insígnias desbloqueadas na cozinha</Text>
            </View>
            <ArrowRightIcon size={16} color="#0C0A09" />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('CookingHistory')}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconCircle, { backgroundColor: '#DCFCE7' }]}>
              <ClockIcon size={18} color="#0C0A09" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuItemTitle}>Meus Pratos & Histórico</Text>
              <Text style={styles.menuItemSub}>Galeria de fotos e pratos finalizados</Text>
            </View>
            <ArrowRightIcon size={16} color="#0C0A09" />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate('Subscription')}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconCircle, { backgroundColor: '#FEF08A' }]}>
              <CrownIcon size={18} color="#0C0A09" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuItemTitle}>Assinatura Tempera Chef</Text>
              <Text style={styles.menuItemSub}>Gerenciar plano e IA sem limites</Text>
            </View>
            <ArrowRightIcon size={16} color="#0C0A09" />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            style={styles.menuItem}
            onPress={toggleNavBarMode}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconCircle, { backgroundColor: navBarMode === 'native' ? '#DBEAFE' : '#FED74C' }]}>
              <SparklesIcon size={18} color="#0C0A09" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuItemTitle}>
                Navbar: {navBarMode === 'native' ? 'Dock Glass Minimalista' : 'Dock Glass Tempera'}
              </Text>
              <Text style={styles.menuItemSub}>
                Toque para alternar o acabamento do dock oval
              </Text>
            </View>
            <ArrowRightIcon size={16} color="#0C0A09" />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setShowGestureModal(true)}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconCircle, { backgroundColor: '#E0E7FF' }]}>
              <HandGestureIcon size={18} color="#0C0A09" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuItemTitle}>Calibração de Gestos Hands-Free</Text>
              <Text style={styles.menuItemSub}>Testar câmera e IA do MediaPipe para o Modo Cozinha</Text>
            </View>
            <ArrowRightIcon size={16} color="#0C0A09" />
          </TouchableOpacity>
          <View style={styles.menuDivider} />

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setShowVoiceModal(true)}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconCircle, { backgroundColor: '#FED7AA' }]}>
              <MicrophoneIcon size={18} color="#0C0A09" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuItemTitle}>Central de Comandos de Voz</Text>
              <Text style={styles.menuItemSub}>Ver e testar frases de comando para cozinhar</Text>
            </View>
            <ArrowRightIcon size={16} color="#0C0A09" />
          </TouchableOpacity>
        </View>

        {/* Restrições Alimentares Configuradas */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Suas Restrições Culinárias</Text>
          <Text style={styles.sectionDesc}>
            O Tempera filtra e adapta automaticamente todas as receitas para garantir sua segurança e conforto:
          </Text>

          <View style={styles.tagsWrap}>
            {profile?.dietaryRestrictions && profile.dietaryRestrictions.length > 0 ? (
              profile.dietaryRestrictions.map((tag, i) => (
                <View key={i} style={[styles.tagBadge, { backgroundColor: '#FEE2E2' }]}>
                  <Text style={styles.tagBadgeText}>Sem {tag}</Text>
                </View>
              ))
            ) : (
              <View style={[styles.tagBadge, { backgroundColor: '#DCFCE7' }]}>
                <Text style={styles.tagBadgeText}>Nenhum alérgeno cadastrado</Text>
              </View>
            )}

            {profile?.textureAversions && profile.textureAversions.length > 0 && (
              profile.textureAversions.map((tex, i) => (
                <View key={`tex_${i}`} style={[styles.tagBadge, { backgroundColor: '#FEF3C7' }]}>
                  <Text style={styles.tagBadgeText}>Evita: {tex}</Text>
                </View>
              ))
            )}
          </View>
        </View>

        {/* Botão de Sair */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <LogOutIcon size={18} color="#EF4444" />
          <Text style={styles.logoutBtnText}>Encerrar Sessão</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal de Calibração de Gestos MediaPipe */}
      <GestureCalibrationModal
        visible={showGestureModal}
        onClose={() => setShowGestureModal(false)}
      />

      {/* Modal de Comandos de Voz */}
      <VoiceCommandCheatSheetModal
        visible={showVoiceModal}
        onClose={() => setShowVoiceModal(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9F2',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 3,
    borderBottomColor: '#0C0A09',
    backgroundColor: '#FFF9F2',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FED74C',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0C0A09',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#787878',
    fontWeight: '500',
  },
  scrollContent: {
    padding: 16,
    gap: 16,
    paddingBottom: 110,
  },
  userCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#0C0A09',
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 8,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FED74C',
    borderWidth: 3,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 38,
  },
  avatarLoadingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FF6B00',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 1, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0C0A09',
  },
  userEmail: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  changePhotoBtn: {
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: '#FFF9F2',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#0C0A09',
  },
  changePhotoBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FF6B00',
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 6,
    marginTop: 10,
  },
  levelBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0C0A09',
  },
  menuCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  menuIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextContainer: {
    flex: 1,
  },
  menuItemTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0C0A09',
  },
  menuItemSub: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 1,
  },
  menuDivider: {
    height: 1.5,
    backgroundColor: '#F3F4F6',
    marginHorizontal: 14,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0C0A09',
  },
  sectionDesc: {
    fontSize: 12,
    color: '#4B5563',
    lineHeight: 17,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  tagBadge: {
    borderWidth: 1.8,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  tagBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0C0A09',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#EF4444',
    borderRadius: 14,
    paddingVertical: 14,
    gap: 8,
    shadowColor: '#EF4444',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 0,
    marginTop: 6,
  },
  logoutBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#EF4444',
  },
  // Estilos de Visitante
  guestCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#FED7AA',
    borderRadius: 22,
    padding: 22,
    alignItems: 'center',
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  guestAvatarContainer: {
    position: 'relative',
    alignItems: 'center',
    marginBottom: 12,
  },
  guestAvatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFF7ED',
    borderWidth: 2,
    borderColor: '#FDBA74',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestBadgePill: {
    position: 'absolute',
    bottom: -6,
    backgroundColor: '#EA580C',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  guestBadgePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  guestCardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1C1917',
    marginTop: 6,
    marginBottom: 2,
  },
  guestCardSub: {
    fontSize: 13,
    fontWeight: '600',
    color: '#EA580C',
    marginBottom: 8,
  },
  guestCardDesc: {
    fontSize: 13,
    lineHeight: 18,
    color: '#78716C',
    textAlign: 'center',
    marginBottom: 18,
  },
  guestCardActions: {
    width: '100%',
    gap: 8,
  },
  guestPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EA580C',
    paddingVertical: 13,
    borderRadius: 14,
    gap: 8,
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  guestPrimaryBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  guestSecondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#D6D3D1',
    paddingVertical: 12,
    borderRadius: 14,
  },
  guestSecondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#44403C',
  },
  guestLockedSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E7E5E4',
    padding: 18,
    gap: 12,
  },
  guestLockedSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F4',
  },
  guestLockedSectionTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#1C1917',
  },
  guestLockedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  guestLockedIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F5F5F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestLockedTextBox: {
    flex: 1,
  },
  guestLockedItemTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#292524',
    marginBottom: 1,
  },
  guestLockedItemDesc: {
    fontSize: 12,
    color: '#78716C',
    lineHeight: 16,
  },
});

