import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import {
  CloseIcon,
  MicrophoneIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
  RotateCcwIcon,
  PlayIcon,
  ShoppingBagIcon,
  CheckIcon,
  VolumeUpIcon,
} from '../common/VectorIcons';
import type { VoiceCommandType } from '../../services/voice/types';

interface VoiceCommandCheatSheetModalProps {
  visible: boolean;
  onClose: () => void;
  onSimulateCommand?: (type: VoiceCommandType, text: string) => void;
}

export const VoiceCommandCheatSheetModal: React.FC<VoiceCommandCheatSheetModalProps> = ({
  visible,
  onClose,
  onSimulateCommand,
}) => {
  const commandsList = [
    {
      type: 'NEXT_STEP' as VoiceCommandType,
      title: 'Próximo Passo',
      keywords: ['"Próximo"', '"Avançar"', '"Continuar"', '"Seguir"'],
      icon: <ArrowRightIcon size={18} color="#15803D" />,
      color: '#DCFCE7',
      sample: 'Próximo passo',
    },
    {
      type: 'PREV_STEP' as VoiceCommandType,
      title: 'Passo Anterior',
      keywords: ['"Voltar"', '"Anterior"', '"Retornar"'],
      icon: <ArrowLeftIcon size={18} color="#B45309" />,
      color: '#FEF3C7',
      sample: 'Passo anterior',
    },
    {
      type: 'REPEAT_STEP' as VoiceCommandType,
      title: 'Repetir Instrução',
      keywords: ['"Repetir"', '"Ler de novo"', '"Falar de novo"', '"O que é pra fazer"'],
      icon: <RotateCcwIcon size={18} color="#1D4ED8" />,
      color: '#DBEAFE',
      sample: 'Repetir instrução',
    },
    {
      type: 'TOGGLE_TIMER' as VoiceCommandType,
      title: 'Timer / Cronômetro',
      keywords: ['"Iniciar timer"', '"Pausar timer"', '"Timer"', '"Tempo"'],
      icon: <PlayIcon size={18} color="#C2410C" />,
      color: '#FFEDD5',
      sample: 'Iniciar timer',
    },
    {
      type: 'READ_INGREDIENTS' as VoiceCommandType,
      title: 'Ingredientes',
      keywords: ['"Ingredientes"', '"Quais ingredientes"', '"O que preciso"'],
      icon: <ShoppingBagIcon size={18} color="#7E22CE" />,
      color: '#F3E8FF',
      sample: 'Quais ingredientes',
    },
    {
      type: 'FINISH_RECIPE' as VoiceCommandType,
      title: 'Finalizar Receita',
      keywords: ['"Finalizar"', '"Concluir"', '"Terminei"', '"Pronto"'],
      icon: <CheckIcon size={18} color="#15803D" />,
      color: '#DCFCE7',
      sample: 'Concluir receita',
    },
  ];

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Topo do Modal */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <View style={styles.micCircle}>
                <MicrophoneIcon size={18} color="#0C0A09" />
              </View>
              <View>
                <Text style={styles.headerTitle}>Comandos de Voz</Text>
                <Text style={styles.headerSub}>Fale naturalmente ou clique para testar</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <CloseIcon size={18} color="#0C0A09" />
            </TouchableOpacity>
          </View>

          {/* Dica de Microfone Contínuo */}
          <View style={styles.tipCard}>
            <VolumeUpIcon size={18} color="#F57820" />
            <Text style={styles.tipText}>
              O microfone fica ouvindo continuamente. Você pode falar a qualquer momento durante o preparo.
            </Text>
          </View>

          {/* Lista de Comandos */}
          <ScrollView style={styles.commandsScroll} showsVerticalScrollIndicator={false}>
            {commandsList.map((cmd) => (
              <View
                key={cmd.type}
                style={[styles.commandItem, { backgroundColor: cmd.color }]}
              >
                <View style={styles.commandLeft}>
                  <View style={styles.commandIconBox}>{cmd.icon}</View>
                  <View style={styles.commandTextBox}>
                    <Text style={styles.commandTitle}>{cmd.title}</Text>
                    <Text style={styles.commandKeywords} numberOfLines={1}>
                      Ex: {cmd.keywords.join(' ou ')}
                    </Text>
                  </View>
                </View>

                {onSimulateCommand && (
                  <TouchableOpacity
                    style={styles.testBtn}
                    onPress={() => {
                      onSimulateCommand(cmd.type, cmd.sample);
                      onClose();
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.testBtnText}>Testar</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </ScrollView>

          {/* Rodapé do Modal */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.confirmBtn}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Text style={styles.confirmBtnText}>Entendido, Cozinhar! 🍳</Text>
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
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '82%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 2.5,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FED74C',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 2.5,
    borderColor: '#0C0A09',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  micCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0C0A09',
  },
  headerSub: {
    fontSize: 10,
    fontWeight: '700',
    color: '#44403C',
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF9F2',
    borderBottomWidth: 1.5,
    borderColor: '#E7E5E4',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  tipText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: '#44403C',
    lineHeight: 15,
  },
  commandsScroll: {
    padding: 14,
  },
  commandItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#0C0A09',
    marginBottom: 8,
    shadowColor: '#0C0A09',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  commandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  commandIconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    alignItems: 'center',
    justifyContent: 'center',
  },
  commandTextBox: {
    flex: 1,
  },
  commandTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0C0A09',
  },
  commandKeywords: {
    fontSize: 10,
    fontWeight: '600',
    color: '#44403C',
    marginTop: 1,
  },
  testBtn: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#0C0A09',
    shadowColor: '#0C0A09',
    shadowOffset: { width: 1, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  testBtnText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#0C0A09',
  },
  footer: {
    padding: 12,
    backgroundColor: '#F5F5F4',
    borderTopWidth: 2,
    borderColor: '#0C0A09',
  },
  confirmBtn: {
    backgroundColor: '#0C0A09',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
});

export default VoiceCommandCheatSheetModal;
