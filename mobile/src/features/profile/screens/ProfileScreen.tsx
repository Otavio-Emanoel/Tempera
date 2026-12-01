import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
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
  HandGestureIcon,
  EyeIcon,
  SparklesIcon,
} from '../../../components/common/VectorIcons';
import { GestureCalibrationModal } from '../../../components/gestures/GestureCalibrationModal';
import { VoiceCommandCheatSheetModal } from '../../../components/voice/VoiceCommandCheatSheetModal';
import { MicrophoneIcon } from '../../../components/common/VectorIcons';
import api from '../../../services/api';
import { tokenStorage } from '../../../services/tokenStorage';
import type { UserProfile } from '../../../types/api';
import { useTabBarMode } from '../../../navigation/tabBarMode';
import { useAuth } from '../../../contexts/AuthContext';
import { useAccessibility } from '../../../contexts/AccessibilityContext';
import { LockIcon } from '../../../components/common/VectorIcons';
import { formatDifficulty } from '../../../utils/formatters';
import {
  formatCookingTimeLabel,
  formatFavoriteIngredientLabel,
  formatPortionsLabel,
} from '../../onboarding/utils/preferencesMapper';

import * as ImagePicker from 'expo-image-picker';
import { AlertModal, AlertModalAction } from '../../../components/common/AlertModal';
import { AvatarActionModal } from '../../../components/profile/AvatarActionModal';
import { AvatarCropModal } from '../../../components/profile/AvatarCropModal';
import { AvatarViewModal } from '../../../components/profile/AvatarViewModal';
import { LgpdPrivacyModal } from '../../../components/profile/LgpdPrivacyModal';
import { resolveAvatarUrl } from '../../../utils/avatarUrl';
import { sanitizeErrorMessage } from '../../../utils/friendlyError';

interface ProfileScreenProps {
  navigation: any;
  onLogout?: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ navigation, onLogout }) => {
  const { isGuest, logout, navigateToAuth, setProfileUser } = useAuth();
  const {
    highContrastMode,
    largeFont,
    scaleFont,
    colors: a11yColors,
    setHighContrastMode,
    setLargeFont,
  } = useAccessibility();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const { mode: navBarMode, toggleMode: toggleNavBarMode } = useTabBarMode();
  const [showGestureModal, setShowGestureModal] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showLgpdModal, setShowLgpdModal] = useState(false);
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false);

  // Modais de Avatar e Edição
  const [showAvatarActions, setShowAvatarActions] = useState(false);
  const [showCropModal, setShowCropModal] = useState(false);
  const [showViewPhotoModal, setShowViewPhotoModal] = useState(false);
  const [selectedRawImageUri, setSelectedRawImageUri] = useState<string | null>(null);
  const [imageLoadFailed, setImageLoadFailed] = useState(false);

  useEffect(() => {
    setImageLoadFailed(false);
  }, [profile?.photoURL]);

  // Modal Customizado do Tempera
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant?: 'angry' | 'success' | 'info' | 'confused';
    buttonText?: string;
    actions?: AlertModalAction[];
  }>({
    visible: false,
    title: '',
    message: '',
    variant: 'angry',
  });

  useFocusEffect(
    useCallback(() => {
      if (isGuest) {
        setLoading(false);
        return;
      }
      let active = true;
      const loadProfile = async () => {
        try {
          if (!profile) setLoading(true);
          const data = await api.auth.getMe();
          if (active) {
            setProfile(data);
            setProfileUser(data);
          }
        } catch (err: any) {
          if (active) {
            setAlertConfig({
              visible: true,
              title: 'Erro ao Carregar',
              message: sanitizeErrorMessage(err, 'Falha ao carregar perfil.', 'perfil'),
              variant: 'angry',
            });
          }
        } finally {
          if (active) setLoading(false);
        }
      };
      loadProfile();
      return () => {
        active = false;
      };
    }, [isGuest])
  );

  const handleAvatarOptions = () => {
    setShowAvatarActions(true);
  };

  const handleSelectCamera = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setAlertConfig({
          visible: true,
          title: 'Permissão da Câmera',
          message: 'Precisamos de permissão para acessar a câmera para que você possa tirar sua foto de perfil.',
          variant: 'confused',
          buttonText: 'Entendi',
        });
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets[0]?.uri) {
        setSelectedRawImageUri(result.assets[0].uri);
        setShowCropModal(true);
      }
    } catch (err: any) {
      setAlertConfig({
        visible: true,
        title: 'Câmera Indisponível',
        message: sanitizeErrorMessage(err, 'Não foi possível abrir a câmera.', 'perfil'),
        variant: 'confused',
      });
    }
  };

  const handleSelectGallery = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setAlertConfig({
          visible: true,
          title: 'Permissão da Galeria',
          message: 'Precisamos de permissão para acessar suas fotos para que você possa escolher sua foto de perfil.',
          variant: 'confused',
          buttonText: 'Entendi',
        });
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets[0]?.uri) {
        setSelectedRawImageUri(result.assets[0].uri);
        setShowCropModal(true);
      }
    } catch (err: any) {
      setAlertConfig({
        visible: true,
        title: 'Galeria Indisponível',
        message: sanitizeErrorMessage(err, 'Não foi possível abrir a galeria de fotos.', 'perfil'),
        variant: 'confused',
      });
    }
  };

  const handleSaveCroppedImage = async (croppedUri: string, base64?: string) => {
    try {
      setIsUpdatingAvatar(true);
      const formData = new FormData();

      if (base64) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
        const clean = base64.replace(/[^A-Za-z0-9+/]/g, '');
        const len = clean.length;
        const bytesLen = (len * 3) >> 2;
        const bytes = new Uint8Array(bytesLen);
        let p = 0;
        for (let i = 0; i < len; i += 4) {
          const enc1 = chars.indexOf(clean[i]);
          const enc2 = chars.indexOf(clean[i + 1]);
          const enc3 = chars.indexOf(clean[i + 2]);
          const enc4 = chars.indexOf(clean[i + 3]);
          bytes[p++] = (enc1 << 2) | (enc2 >> 4);
          if (enc3 >= 0) bytes[p++] = ((enc2 & 15) << 4) | (enc3 >> 2);
          if (enc4 >= 0) bytes[p++] = ((enc3 & 3) << 6) | enc4;
        }

        if (Platform.OS === 'web') {
          const blob = new Blob([bytes], { type: 'image/jpeg' });
          formData.append('file', blob, 'avatar.jpg');
        } else {
          // Objeto compatível com o conversor FormData do runtime Expo Winter
          const filePart = {
            name: 'avatar.jpg',
            type: 'image/jpeg',
            bytes: async () => bytes,
          };
          formData.append('file', filePart as any);
        }
      } else {
        const resBlob = await fetch(croppedUri);
        const rawBlob = await resBlob.blob();
        formData.append('file', rawBlob, 'avatar.jpg');
      }

      const res = await api.auth.uploadAvatar(formData);
      const updatedUser = res.user || (profile ? { ...profile, photoURL: res.photoURL } : null);
      if (updatedUser) {
        setProfile(updatedUser);
        setProfileUser(updatedUser);
        tokenStorage.setUser(updatedUser);
      }

      setAlertConfig({
        visible: true,
        title: 'Foto Atualizada!',
        message: 'Sua foto de perfil foi ajustada e salva com sucesso!',
        variant: 'success',
        buttonText: 'Ficou ótimo!',
      });
    } catch (err: any) {
      setAlertConfig({
        visible: true,
        title: 'Falha ao Salvar Foto',
        message: sanitizeErrorMessage(err, 'Falha ao enviar a foto de perfil.', 'midia'),
        variant: 'confused',
      });
    } finally {
      setIsUpdatingAvatar(false);
    }
  };

  const handleSelectPreset = async (photoURL: string) => {
    try {
      setIsUpdatingAvatar(true);
      const updated = await api.auth.updateMe({ photoURL });
      setProfile(updated);
      setProfileUser(updated);
      tokenStorage.setUser(updated);

      setAlertConfig({
        visible: true,
        title: 'Avatar Atualizado!',
        message: 'O avatar do mascote Nano foi definido com sucesso!',
        variant: 'success',
        buttonText: 'Muito legal!',
      });
    } catch (err: any) {
      setAlertConfig({
        visible: true,
        title: 'Falha ao Atualizar',
        message: sanitizeErrorMessage(err, 'Falha ao atualizar avatar.', 'perfil'),
        variant: 'confused',
      });
    } finally {
      setIsUpdatingAvatar(false);
    }
  };

  const handlePromptRemovePhoto = () => {
    setAlertConfig({
      visible: true,
      title: 'Remover Foto de Perfil?',
      message: 'Tem certeza que deseja remover sua foto? Você voltará a exibir o ícone padrão do Chef Tempera.',
      variant: 'confused',
      actions: [
        {
          text: 'Sim, Remover',
          style: 'accent',
          onPress: async () => {
            setAlertConfig((prev) => ({ ...prev, visible: false }));
            try {
              setIsUpdatingAvatar(true);
              await api.auth.removeAvatar();
              const updated = profile ? { ...profile, photoURL: null } : null;
              setProfile(updated);
              setProfileUser(updated);
              if (updated) tokenStorage.setUser(updated);

              setAlertConfig({
                visible: true,
                title: 'Foto Removida',
                message: 'Sua foto de perfil foi removida com sucesso.',
                variant: 'success',
                buttonText: 'OK',
              });
            } catch (err: any) {
              setAlertConfig({
                visible: true,
                title: 'Falha ao Remover',
                message: sanitizeErrorMessage(err, 'Falha ao remover foto de perfil.', 'perfil'),
                variant: 'confused',
              });
            } finally {
              setIsUpdatingAvatar(false);
            }
          },
        },
        {
          text: 'Cancelar',
          style: 'cancel',
          onPress: () => setAlertConfig((prev) => ({ ...prev, visible: false })),
        },
      ],
    });
  };

  const handleLogout = () => {
    setAlertConfig({
      visible: true,
      title: isGuest ? 'Sair do Modo Visitante?' : 'Encerrar Sessão?',
      message: isGuest
        ? 'Deseja voltar para a tela inicial de autenticação?'
        : 'Tem certeza que deseja sair da sua conta no Tempera?',
      variant: 'confused',
      actions: [
        {
          text: 'Sair',
          style: 'accent',
          onPress: () => {
            setAlertConfig((prev) => ({ ...prev, visible: false }));
            if (onLogout) onLogout();
            logout();
          },
        },
        {
          text: 'Cancelar',
          style: 'cancel',
          onPress: () => setAlertConfig((prev) => ({ ...prev, visible: false })),
        },
      ],
    });
  };

  const renderVisualAccessibilityCard = () => (
    <View
      style={[
        styles.sectionCard,
        { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <EyeIcon size={18} color="#EA580C" />
        <Text
          style={[
            styles.sectionTitle,
            { color: a11yColors.textPrimary, fontSize: scaleFont(16) },
          ]}
        >
          Acessibilidade Visual
        </Text>
      </View>
      <Text
        style={[
          styles.sectionDesc,
          { color: a11yColors.textSecondary, fontSize: scaleFont(12) },
        ]}
      >
        Suas preferências visuais ficam salvas neste aparelho e na sua conta:
      </Text>

      <View style={styles.menuItem}>
        <View
          style={[
            styles.menuIconCircle,
            { backgroundColor: '#1F1F26', borderColor: a11yColors.border },
          ]}
        >
          <EyeIcon size={18} color="#FED74C" />
        </View>
        <View style={styles.menuTextContainer}>
          <Text
            style={[
              styles.menuItemTitle,
              { color: a11yColors.textPrimary, fontSize: scaleFont(14) },
            ]}
          >
            Modo de Alto Contraste
          </Text>
          <Text
            style={[
              styles.menuItemSub,
              { color: a11yColors.textSecondary, fontSize: scaleFont(11) },
            ]}
          >
            Fundo escuro e bordas de alta legibilidade
          </Text>
        </View>
        <Switch
          testID="a11y-high-contrast-switch"
          value={highContrastMode}
          onValueChange={(val) => {
            void setHighContrastMode(val);
          }}
          trackColor={{ false: highContrastMode ? '#3F3F46' : '#D1D5DB', true: '#FED74C' }}
          thumbColor={highContrastMode ? '#09090B' : '#F3F4F6'}
        />
      </View>

      <View
        style={[
          styles.menuDivider,
          highContrastMode && { backgroundColor: '#27272A' },
        ]}
      />

      <View style={styles.menuItem}>
        <View style={[styles.menuIconCircle, { backgroundColor: '#FED74C', borderColor: a11yColors.border }]}>
          <EyeIcon size={18} color="#0C0A09" />
        </View>
        <View style={styles.menuTextContainer}>
          <Text
            style={[
              styles.menuItemTitle,
              { color: a11yColors.textPrimary, fontSize: scaleFont(14) },
            ]}
          >
            Tipografia com Letras Grandes
          </Text>
          <Text
            style={[
              styles.menuItemSub,
              { color: a11yColors.textSecondary, fontSize: scaleFont(11) },
            ]}
          >
            Amplia textos nas receitas e telas principais
          </Text>
        </View>
        <Switch
          testID="a11y-large-font-switch"
          value={largeFont}
          onValueChange={(val) => {
            void setLargeFont(val);
          }}
          trackColor={{ false: highContrastMode ? '#3F3F46' : '#D1D5DB', true: '#FED74C' }}
          thumbColor={largeFont ? (highContrastMode ? '#09090B' : '#FF6B00') : highContrastMode ? '#E4E4E7' : '#F3F4F6'}
        />
      </View>
    </View>
  );

  if (isGuest) {
    return (
      <SafeAreaView
        testID="profile-screen"
        style={[styles.container, { backgroundColor: a11yColors.background }]}
      >
        {/* Header Visitante */}
        <View
          style={[
            styles.header,
            { backgroundColor: a11yColors.surface, borderBottomColor: a11yColors.border },
          ]}
        >
          <View style={styles.headerLeft}>
            <View style={styles.headerIconContainer}>
              <UserIcon size={24} color="#0C0A09" />
            </View>
            <View>
              <Text
                style={[
                  styles.headerTitle,
                  { color: a11yColors.textPrimary, fontSize: scaleFont(20) },
                ]}
              >
                Meu Perfil
              </Text>
              <Text
                style={[
                  styles.headerSubtitle,
                  { color: a11yColors.textSecondary, fontSize: scaleFont(12) },
                ]}
              >
                Modo Visitante (Sem Conta)
              </Text>
            </View>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Card Visitante */}
          <View
            style={[
              styles.guestCard,
              { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
            ]}
          >
            <View style={styles.guestAvatarContainer}>
              <View
                style={[
                  styles.guestAvatar,
                  highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                ]}
              >
                <UserIcon size={38} color={highContrastMode ? '#FFA94D' : '#EA580C'} />
              </View>
              <View style={styles.guestBadgePill}>
                <Text style={styles.guestBadgePillText}>VISITANTE</Text>
              </View>
            </View>

            <Text style={[styles.guestCardTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(20) }]}>
              Visitante Tempera
            </Text>
            <Text style={[styles.guestCardSub, { color: a11yColors.textSecondary, fontSize: scaleFont(13) }]}>
              Sessão temporária ativa no aparelho
            </Text>
            <Text style={[styles.guestCardDesc, { color: a11yColors.textSecondary, fontSize: scaleFont(13) }]}>
              Você está explorando o app sem uma conta. Seus dados e preferências não estão sendo salvos na nuvem.
            </Text>

            <View style={styles.guestCardActions}>
              <TouchableOpacity
                style={[
                  styles.guestPrimaryBtn,
                  highContrastMode && { backgroundColor: '#B43403', borderColor: '#FFFFFF' },
                ]}
                onPress={() => navigateToAuth('Register')}
                activeOpacity={0.85}
              >
                <Text style={styles.guestPrimaryBtnText}>Criar Conta Gratuita</Text>
                <ArrowRightIcon size={16} color="#FFFFFF" />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.guestSecondaryBtn,
                  highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                ]}
                onPress={() => navigateToAuth('Login')}
                activeOpacity={0.7}
              >
                <Text style={[styles.guestSecondaryBtnText, { color: a11yColors.textPrimary }]}>
                  Já tenho conta / Entrar
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Vitrine de Recursos Bloqueados */}
          <View
            style={[
              styles.guestLockedSection,
              { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
            ]}
          >
            <View style={styles.guestLockedSectionHeader}>
              <LockIcon size={16} color={highContrastMode ? '#FFA94D' : '#EA580C'} />
              <Text style={[styles.guestLockedSectionTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(15) }]}>
                Recursos Bloqueados para Visitantes
              </Text>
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
              <View
                key={idx}
                style={[
                  styles.guestLockedItem,
                  highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: '#3F3F46' },
                ]}
              >
                <View
                  style={[
                    styles.guestLockedIconBox,
                    highContrastMode && { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
                  ]}
                >
                  <LockIcon size={14} color={a11yColors.textSecondary} />
                </View>
                <View style={styles.guestLockedTextBox}>
                  <Text style={[styles.guestLockedItemTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(13) }]}>
                    {item.title}
                  </Text>
                  <Text style={[styles.guestLockedItemDesc, { color: a11yColors.textSecondary, fontSize: scaleFont(11) }]}>
                    {item.desc}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* Preferências Locais Permitidas */}
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <EyeIcon size={18} color="#EA580C" />
              <Text
                style={[
                  styles.sectionTitle,
                  { color: a11yColors.textPrimary, fontSize: scaleFont(16) },
                ]}
              >
                Aparência do Aplicativo
              </Text>
            </View>
            <Text
              style={[
                styles.sectionDesc,
                { color: a11yColors.textSecondary, fontSize: scaleFont(12) },
              ]}
            >
              Personalize suas preferências culinárias e o visual neste dispositivo:
            </Text>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() =>
                navigation.navigate('Personalization', {
                  mode: 'edit',
                  startAtOffer: false,
                })
              }
              activeOpacity={0.7}
            >
              <View style={[styles.menuIconCircle, { backgroundColor: '#FFEDD5' }]}>
                <SparklesIcon size={18} color="#0C0A09" />
              </View>
              <View style={styles.menuTextContainer}>
                <Text
                  style={[
                    styles.menuItemTitle,
                    { color: a11yColors.textPrimary, fontSize: scaleFont(14) },
                  ]}
                >
                  Personalizar Preferências
                </Text>
                <Text
                  style={[
                    styles.menuItemSub,
                    { color: a11yColors.textSecondary, fontSize: scaleFont(11) },
                  ]}
                >
                  Restrições, porções padrão, tempo e ingredientes
                </Text>
              </View>
              <ArrowRightIcon size={16} color={a11yColors.textPrimary} />
            </TouchableOpacity>
            <View style={[styles.menuDivider, highContrastMode && { backgroundColor: '#27272A' }]} />
            <TouchableOpacity
              style={styles.menuItem}
              onPress={toggleNavBarMode}
              activeOpacity={0.7}
            >
              <View style={[styles.menuIconCircle, { backgroundColor: navBarMode === 'native' ? '#DBEAFE' : '#FED74C' }]}>
                <EyeIcon size={18} color="#0C0A09" />
              </View>
              <View style={styles.menuTextContainer}>
                <Text
                  style={[
                    styles.menuItemTitle,
                    { color: a11yColors.textPrimary, fontSize: scaleFont(14) },
                  ]}
                >
                  Navbar: {navBarMode === 'native' ? 'Dock Glass Minimalista' : 'Dock Glass Tempera'}
                </Text>
                <Text
                  style={[
                    styles.menuItemSub,
                    { color: a11yColors.textSecondary, fontSize: scaleFont(11) },
                  ]}
                >
                  Toque para alternar o acabamento do dock oval
                </Text>
              </View>
              <ArrowRightIcon size={16} color={a11yColors.textPrimary} />
            </TouchableOpacity>
          </View>

          {renderVisualAccessibilityCard()}

          {/* Botão Sair */}
          <TouchableOpacity
            testID="profile-logout-btn"
            style={[
              styles.logoutBtn,
              highContrastMode && { backgroundColor: '#2A1215', borderColor: '#F87171' },
            ]}
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <LogOutIcon size={18} color={highContrastMode ? '#FECACA' : '#EF4444'} />
            <Text style={[styles.logoutBtnText, highContrastMode && { color: '#FECACA' }]}>
              Sair do Modo Visitante
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Modal de Alerta / Confirmação do Mascote Nano para Visitantes */}
        <AlertModal
          visible={alertConfig.visible}
          title={alertConfig.title}
          message={alertConfig.message}
          variant={alertConfig.variant}
          buttonText={alertConfig.buttonText}
          actions={alertConfig.actions}
          onClose={() => setAlertConfig((prev) => ({ ...prev, visible: false }))}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      testID="profile-screen"
      style={[styles.container, { backgroundColor: a11yColors.background }]}
    >
      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: a11yColors.surface, borderBottomColor: a11yColors.border },
        ]}
      >
        <View style={styles.headerLeft}>
          <View style={styles.headerIconContainer}>
            <UserIcon size={24} color="#0C0A09" />
          </View>
          <View>
            <Text
              style={[
                styles.headerTitle,
                { color: a11yColors.textPrimary, fontSize: scaleFont(20) },
              ]}
            >
              Meu Perfil
            </Text>
            <Text
              style={[
                styles.headerSubtitle,
                { color: a11yColors.textSecondary, fontSize: scaleFont(12) },
              ]}
            >
              Preferências Culinárias & Saúde
            </Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Card do Usuário com Avatar Seguro */}
        {(() => {
          const resolvedAvatarUri = resolveAvatarUrl(profile?.photoURL);
          return (
            <View
              style={[
                styles.userCard,
                { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
              ]}
            >
              <View style={styles.avatarWrapper}>
                <TouchableOpacity
                  style={styles.avatarCircle}
                  onPress={resolvedAvatarUri ? () => setShowViewPhotoModal(true) : handleAvatarOptions}
                  disabled={isUpdatingAvatar}
                  activeOpacity={resolvedAvatarUri ? 0.8 : 0.7}
                >
                  {resolvedAvatarUri && !imageLoadFailed ? (
                    <Image
                      source={{ uri: resolvedAvatarUri }}
                      style={styles.avatarImg}
                      resizeMode="cover"
                      onError={() => setImageLoadFailed(true)}
                    />
                  ) : (
                    <ChefHatIcon size={36} color="#0C0A09" />
                  )}
                  {isUpdatingAvatar && (
                    <View style={styles.avatarLoadingOverlay}>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    </View>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cameraBadge}
                  onPress={handleAvatarOptions}
                  disabled={isUpdatingAvatar}
                  activeOpacity={0.8}
                >
                  <CameraIcon size={14} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              <Text style={[styles.userName, { color: a11yColors.textPrimary, fontSize: scaleFont(20) }]}>
                {profile?.displayName || 'Chef Tempera'}
              </Text>
              <Text style={[styles.userEmail, { color: a11yColors.textSecondary, fontSize: scaleFont(13) }]}>
                {profile?.email || 'usuario@tempera.app'}
              </Text>

              {/* Botões de Ação para Foto de Perfil */}
              <View style={styles.avatarButtonsRow}>
                {resolvedAvatarUri && (
                  <TouchableOpacity
                    style={[
                      styles.viewPhotoBtn,
                      highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                    ]}
                    onPress={() => setShowViewPhotoModal(true)}
                    disabled={isUpdatingAvatar}
                    activeOpacity={0.7}
                  >
                    <EyeIcon size={13} color={a11yColors.textPrimary} />
                    <Text style={[styles.viewPhotoBtnText, { color: a11yColors.textPrimary }]}>Ver Foto</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  testID="profile-avatar-btn"
                  style={[
                    styles.changePhotoBtn,
                    highContrastMode && { backgroundColor: a11yColors.surfaceMuted, borderColor: a11yColors.border },
                  ]}
                  onPress={handleAvatarOptions}
                  disabled={isUpdatingAvatar}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.changePhotoBtnText, { color: a11yColors.textPrimary }]}>
                    {resolvedAvatarUri ? 'Alterar Foto' : '+ Adicionar foto de perfil'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.levelBadge,
                  highContrastMode && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
                ]}
              >
                <ChefHatIcon size={14} color="#0C0A09" />
                <Text style={styles.levelBadgeText}>
                  Nível: {formatDifficulty(profile?.culinaryLiteracyLevel)}
                </Text>
              </View>
            </View>
          );
        })()}

        {/* Atalhos para Módulos Especiais */}
        <View
          style={[
            styles.menuCard,
            { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
          ]}
        >
          <TouchableOpacity
            testID="profile-menu-personalize-btn"
            style={styles.menuItem}
            onPress={() =>
              navigation.navigate('Personalization', {
                mode: 'edit',
                startAtOffer: false,
              })
            }
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconCircle, { backgroundColor: '#FFEDD5', borderColor: a11yColors.border }]}>
              <SparklesIcon size={18} color="#0C0A09" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={[styles.menuItemTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(14) }]}>
                Personalizar Perfil Culinário
              </Text>
              <Text style={[styles.menuItemSub, { color: a11yColors.textSecondary, fontSize: scaleFont(11) }]}>
                Restrições, nível, porções padrão, tempo e ingredientes
              </Text>
            </View>
            <ArrowRightIcon size={16} color={a11yColors.textPrimary} />
          </TouchableOpacity>

          <View style={[styles.menuDivider, highContrastMode && { backgroundColor: '#27272A' }]} />

          <TouchableOpacity
            testID="profile-achievements-btn"
            style={styles.menuItem}
            onPress={() => navigation.navigate('Achievements')}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconCircle, { backgroundColor: '#FED74C', borderColor: a11yColors.border }]}>
              <TrophyIcon size={18} color="#0C0A09" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={[styles.menuItemTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(14) }]}>
                Conquistas & Troféus do Nano
              </Text>
              <Text style={[styles.menuItemSub, { color: a11yColors.textSecondary, fontSize: scaleFont(11) }]}>
                Ver insígnias desbloqueadas na cozinha
              </Text>
            </View>
            <ArrowRightIcon size={16} color={a11yColors.textPrimary} />
          </TouchableOpacity>

          <View style={[styles.menuDivider, highContrastMode && { backgroundColor: '#27272A' }]} />

          <TouchableOpacity
            testID="profile-history-btn"
            style={styles.menuItem}
            onPress={() => navigation.navigate('CookingHistory')}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconCircle, { backgroundColor: '#DCFCE7', borderColor: a11yColors.border }]}>
              <ClockIcon size={18} color="#0C0A09" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={[styles.menuItemTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(14) }]}>
                Meus Pratos & Histórico
              </Text>
              <Text style={[styles.menuItemSub, { color: a11yColors.textSecondary, fontSize: scaleFont(11) }]}>
                Galeria de fotos e pratos finalizados
              </Text>
            </View>
            <ArrowRightIcon size={16} color={a11yColors.textPrimary} />
          </TouchableOpacity>

          <View style={[styles.menuDivider, highContrastMode && { backgroundColor: '#27272A' }]} />

          <TouchableOpacity
            testID="profile-subscription-btn"
            style={styles.menuItem}
            onPress={() => navigation.navigate('Subscription')}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconCircle, { backgroundColor: '#FEF08A', borderColor: a11yColors.border }]}>
              <CrownIcon size={18} color="#0C0A09" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={[styles.menuItemTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(14) }]}>
                Assinatura Tempera Chef
              </Text>
              <Text style={[styles.menuItemSub, { color: a11yColors.textSecondary, fontSize: scaleFont(11) }]}>
                Gerenciar plano e IA sem limites
              </Text>
            </View>
            <ArrowRightIcon size={16} color={a11yColors.textPrimary} />
          </TouchableOpacity>

          <View style={[styles.menuDivider, highContrastMode && { backgroundColor: '#27272A' }]} />

          <TouchableOpacity
            style={styles.menuItem}
            onPress={toggleNavBarMode}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.menuIconCircle,
                {
                  backgroundColor: navBarMode === 'native' ? '#DBEAFE' : '#FED74C',
                  borderColor: a11yColors.border,
                },
              ]}
            >
              <EyeIcon size={18} color="#0C0A09" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={[styles.menuItemTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(14) }]}>
                Navbar: {navBarMode === 'native' ? 'Dock Glass Minimalista' : 'Dock Glass Tempera'}
              </Text>
              <Text style={[styles.menuItemSub, { color: a11yColors.textSecondary, fontSize: scaleFont(11) }]}>
                Toque para alternar o acabamento do dock oval
              </Text>
            </View>
            <ArrowRightIcon size={16} color={a11yColors.textPrimary} />
          </TouchableOpacity>

          <View style={[styles.menuDivider, highContrastMode && { backgroundColor: '#27272A' }]} />

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setShowGestureModal(true)}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconCircle, { backgroundColor: '#E0E7FF', borderColor: a11yColors.border }]}>
              <HandGestureIcon size={18} color="#0C0A09" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={[styles.menuItemTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(14) }]}>
                Calibração de Gestos Hands-Free
              </Text>
              <Text style={[styles.menuItemSub, { color: a11yColors.textSecondary, fontSize: scaleFont(11) }]}>
                Testar câmera e controle por gestos para o Modo Cozinha
              </Text>
            </View>
            <ArrowRightIcon size={16} color={a11yColors.textPrimary} />
          </TouchableOpacity>
          <View style={[styles.menuDivider, highContrastMode && { backgroundColor: '#27272A' }]} />

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setShowVoiceModal(true)}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconCircle, { backgroundColor: '#FED7AA', borderColor: a11yColors.border }]}>
              <MicrophoneIcon size={18} color="#0C0A09" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={[styles.menuItemTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(14) }]}>
                Central de Comandos de Voz
              </Text>
              <Text style={[styles.menuItemSub, { color: a11yColors.textSecondary, fontSize: scaleFont(11) }]}>
                Ver e testar frases de comando para cozinhar
              </Text>
            </View>
            <ArrowRightIcon size={16} color={a11yColors.textPrimary} />
          </TouchableOpacity>

          <View style={[styles.menuDivider, highContrastMode && { backgroundColor: '#27272A' }]} />

          <TouchableOpacity
            testID="profile-lgpd-btn"
            style={styles.menuItem}
            onPress={() => setShowLgpdModal(true)}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconCircle, { backgroundColor: '#DCFCE7', borderColor: a11yColors.border }]}>
              <LockIcon size={18} color="#0C0A09" />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={[styles.menuItemTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(14) }]}>
                Privacidade e Dados (LGPD)
              </Text>
              <Text style={[styles.menuItemSub, { color: a11yColors.textSecondary, fontSize: scaleFont(11) }]}>
                Consentimentos, exportar JSON (Art. 18) e excluir conta
              </Text>
            </View>
            <ArrowRightIcon size={16} color={a11yColors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Restrições Alimentares Configuradas */}
        {renderVisualAccessibilityCard()}

        <View
          style={[
            styles.sectionCard,
            { backgroundColor: a11yColors.surface, borderColor: a11yColors.border },
          ]}
        >
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: a11yColors.textPrimary, fontSize: scaleFont(16) }]}>
              Seu Perfil Culinário
            </Text>
            <TouchableOpacity
              testID="profile-edit-prefs-btn"
              style={[
                styles.editPrefsBtn,
                highContrastMode && { backgroundColor: '#FED74C', borderColor: '#FFFFFF' },
              ]}
              onPress={() =>
                navigation.navigate('Personalization', {
                  mode: 'edit',
                  startAtOffer: false,
                })
              }
              activeOpacity={0.75}
            >
              <Text style={[styles.editPrefsBtnText, highContrastMode && { color: '#09090B' }]}>Personalizar</Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.sectionDesc, { color: a11yColors.textSecondary, fontSize: scaleFont(12) }]}>
            O Tempera usa suas preferências para adaptar porções, filtrar receitas e personalizar a IA:
          </Text>

          <View style={styles.tagsWrap}>
            <View
              style={[
                styles.tagBadge,
                highContrastMode
                  ? { backgroundColor: '#261C0A', borderColor: '#FBBF24' }
                  : { backgroundColor: '#FFEDD5' },
              ]}
            >
              <Text style={[styles.tagBadgeText, highContrastMode && { color: '#FDE68A' }]}>
                Porções padrão: {formatPortionsLabel(profile?.defaultPortions)}
              </Text>
            </View>

            <View
              style={[
                styles.tagBadge,
                highContrastMode
                  ? { backgroundColor: '#0C1E35', borderColor: '#38BDF8' }
                  : { backgroundColor: '#E0F2FE' },
              ]}
            >
              <Text style={[styles.tagBadgeText, highContrastMode && { color: '#BAE6FD' }]}>
                Tempo ideal: {formatCookingTimeLabel(profile?.preferredCookingTime)}
              </Text>
            </View>

            <View
              style={[
                styles.tagBadge,
                highContrastMode
                  ? { backgroundColor: '#1E1B4B', borderColor: '#A5B4FC' }
                  : { backgroundColor: '#EEF2FF' },
              ]}
            >
              <Text style={[styles.tagBadgeText, highContrastMode && { color: '#C7D2FE' }]}>
                Nível: {formatDifficulty(profile?.culinaryLiteracyLevel)}
              </Text>
            </View>

            {profile?.favoriteIngredients &&
              profile.favoriteIngredients.map((fav, i) => (
                <View
                  key={`fav_${i}`}
                  style={[
                    styles.tagBadge,
                    highContrastMode
                      ? { backgroundColor: '#261C0A', borderColor: '#FB923C' }
                      : { backgroundColor: '#FEF3C7' },
                  ]}
                >
                  <Text style={[styles.tagBadgeText, highContrastMode && { color: '#FED7AA' }]}>
                    Favorito: {formatFavoriteIngredientLabel(fav)}
                  </Text>
                </View>
              ))}

            {profile?.dietaryRestrictions &&
              profile.dietaryRestrictions.map((tag, i) => (
                <View
                  key={i}
                  style={[
                    styles.tagBadge,
                    highContrastMode
                      ? { backgroundColor: '#2A1215', borderColor: '#F87171' }
                      : { backgroundColor: '#FEE2E2' },
                  ]}
                >
                  <Text style={[styles.tagBadgeText, highContrastMode && { color: '#FECACA' }]}>
                    Sem {tag}
                  </Text>
                </View>
              ))}

            {profile?.diseases && profile.diseases.map((disease, i) => (
              <View
                key={`dis_${i}`}
                style={[
                  styles.tagBadge,
                  highContrastMode
                    ? { backgroundColor: '#0C1E35', borderColor: '#38BDF8' }
                    : { backgroundColor: '#DBEAFE' },
                ]}
              >
                <Text style={[styles.tagBadgeText, highContrastMode && { color: '#BAE6FD' }]}>
                  Saúde: {disease}
                </Text>
              </View>
            ))}

            {profile?.diets && profile.diets.map((diet, i) => (
              <View
                key={`diet_${i}`}
                style={[
                  styles.tagBadge,
                  highContrastMode
                    ? { backgroundColor: '#0B2617', borderColor: '#4ADE80' }
                    : { backgroundColor: '#DCFCE7' },
                ]}
              >
                <Text style={[styles.tagBadgeText, highContrastMode && { color: '#BBF7D0' }]}>
                  Dieta: {diet}
                </Text>
              </View>
            ))}

            {profile?.textureAversions && profile.textureAversions.length > 0 && (
              profile.textureAversions.map((tex, i) => (
                <View
                  key={`tex_${i}`}
                  style={[
                    styles.tagBadge,
                    highContrastMode
                      ? { backgroundColor: '#261C0A', borderColor: '#FBBF24' }
                      : { backgroundColor: '#FEF3C7' },
                  ]}
                >
                  <Text style={[styles.tagBadgeText, highContrastMode && { color: '#FDE68A' }]}>
                    Evita: {tex}
                  </Text>
                </View>
              ))
            )}

            {!(profile?.dietaryRestrictions?.length) &&
              !(profile?.diseases?.length) &&
              !(profile?.diets?.length) &&
              !(profile?.textureAversions?.length) && (
                <View
                  style={[
                    styles.tagBadge,
                    highContrastMode
                      ? { backgroundColor: '#0B2617', borderColor: '#4ADE80' }
                      : { backgroundColor: '#DCFCE7' },
                  ]}
                >
                  <Text style={[styles.tagBadgeText, highContrastMode && { color: '#BBF7D0' }]}>
                    Nenhuma restrição alimentar cadastrada
                  </Text>
                </View>
              )}
          </View>
        </View>

        {/* Botão de Sair */}
        <TouchableOpacity
          testID="profile-logout-btn"
          style={[
            styles.logoutBtn,
            highContrastMode && { backgroundColor: '#2A1215', borderColor: '#F87171' },
          ]}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <LogOutIcon size={18} color={highContrastMode ? '#FECACA' : '#EF4444'} />
          <Text style={[styles.logoutBtnText, highContrastMode && { color: '#FECACA' }]}>
            Encerrar Sessão
          </Text>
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

      {/* Modal de Ações da Foto de Perfil */}
      <AvatarActionModal
        visible={showAvatarActions}
        onClose={() => setShowAvatarActions(false)}
        onSelectCamera={handleSelectCamera}
        onSelectGallery={handleSelectGallery}
        onSelectPreset={handleSelectPreset}
        onRemovePhoto={handlePromptRemovePhoto}
        onViewPhoto={() => setShowViewPhotoModal(true)}
        hasCurrentPhoto={Boolean(profile?.photoURL)}
      />

      {/* Modal de Visualização da Foto de Perfil */}
      <AvatarViewModal
        visible={showViewPhotoModal}
        onClose={() => setShowViewPhotoModal(false)}
        photoURL={profile?.photoURL}
        userName={profile?.displayName}
        onChangePhoto={handleAvatarOptions}
      />

      {/* Modal de Recorte e Edição 1:1 de Foto */}
      <AvatarCropModal
        visible={showCropModal}
        imageUri={selectedRawImageUri}
        onClose={() => {
          setShowCropModal(false);
          setSelectedRawImageUri(null);
        }}
        onSaveCroppedImage={handleSaveCroppedImage}
      />

      {/* Modal de Privacidade e Direitos LGPD (Art. 18) */}
      <LgpdPrivacyModal
        visible={showLgpdModal}
        onClose={() => setShowLgpdModal(false)}
        onProfileUpdated={(updated) => {
          setProfile(updated);
          setProfileUser(updated);
        }}
        onAccountDeleted={() => {
          if (onLogout) onLogout();
          logout();
        }}
      />

      {/* Modal de Alerta / Confirmação Neo-Brutalista com o Mascote Nano */}
      <AlertModal
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        variant={alertConfig.variant}
        buttonText={alertConfig.buttonText}
        actions={alertConfig.actions}
        onClose={() => setAlertConfig((prev) => ({ ...prev, visible: false }))}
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
  avatarButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  viewPhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#0C0A09',
  },
  viewPhotoBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#15803D',
  },
  changePhotoBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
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
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  editPrefsBtn: {
    backgroundColor: '#FED74C',
    borderWidth: 2,
    borderColor: '#0C0A09',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  editPrefsBtnText: {
    fontSize: 12,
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

