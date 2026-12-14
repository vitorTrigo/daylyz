import {
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { backupStyles as styles } from './backupStyles';

type SafetyBackupsModalProps = {
  visible: boolean;
  backups: string[];
  selectedBackup: string | null;
  recovering: boolean;
  disabled?: boolean;
  onSelect: (backupKey: string) => void;
  onCancel: () => void;
  onClose: () => void;
  onConfirm: () => void;
};

function formatRestoreBackupDate(backupKey: string): string {
  const match = backupKey.match(
    /^@dailyz:pre-restore:(\d+)-/
  );

  if (!match) {
    return 'Data desconhecida';
  }

  const date = new Date(Number(match[1]));

  if (Number.isNaN(date.getTime())) {
    return 'Data desconhecida';
  }

  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function SafetyBackupsModal({
  visible,
  backups,
  selectedBackup,
  recovering,
  disabled = false,
  onSelect,
  onCancel,
  onClose,
  onConfirm,
}: SafetyBackupsModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (recovering) return;

        if (selectedBackup !== null) {
          onCancel();
        } else {
          onClose();
        }
      }}
    >
      <View style={styles.backupOverlay}>
        <View style={styles.backupModal}>
          {selectedBackup !== null ? (
            <>
              <Text style={styles.backupTitle}>
                Recuperar cópia?
              </Text>

              <Text style={styles.backupDescription}>
                Cópia de segurança selecionada:
              </Text>

              <View style={styles.backupDivider} />

              <View style={styles.restoreBackupCard}>
                <Text style={styles.restoreBackupDate}>
                  {formatRestoreBackupDate(selectedBackup)}
                </Text>
              </View>

              <View style={styles.backupDivider} />

              <Text style={styles.backupWarningTitle}>
                Atenção
              </Text>

              <Text style={styles.backupDescription}>
                Seus hábitos atuais serão substituídos
                pelos registros desta cópia. Uma nova
                cópia preventiva será criada antes da
                recuperação.
              </Text>

              <View style={styles.inputActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  disabled={recovering}
                  onPress={onCancel}
                >
                  <Text style={styles.cancelText}>
                    Cancelar
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.saveButton,
                    (recovering || disabled) && {
                      opacity: 0.5,
                    },
                  ]}
                  disabled={recovering || disabled}
                  onPress={onConfirm}
                >
                  <Text style={styles.saveText}>
                    {recovering
                      ? 'Recuperando...'
                      : 'Recuperar'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.backupTitle}>
                Cópias de segurança
              </Text>

              <Text style={styles.backupDescription}>
                Recupere seus hábitos de uma versão anterior.
              </Text>

              <View style={styles.backupDivider} />

              {backups.length === 0 ? (
                <View style={styles.emptyBackups}>
                  <Text style={styles.emptyBackupsTitle}>
                    Nenhuma cópia disponível
                  </Text>

                  <Text style={styles.backupDescription}>
                    As cópias preventivas serão criadas
                    automaticamente ao restaurar um backup.
                  </Text>
                </View>
              ) : (
                <ScrollView style={{ maxHeight: 300 }}>
                  {backups.map((backupKey, index) => (
                    <TouchableOpacity
                      key={backupKey}
                      style={styles.restoreBackupCard}
                      activeOpacity={0.7}
                      disabled={recovering}
                      onPress={() => onSelect(backupKey)}
                    >
                      <Text style={styles.restoreBackupDate}>
                        {formatRestoreBackupDate(backupKey)}
                      </Text>

                      {index === 0 && (
                        <Text style={styles.recentBackupLabel}>
                          Mais recente
                        </Text>
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}

              <View style={styles.backupDivider} />

              <Text style={styles.backupDescription}>
                O Daily mantém até cinco cópias preventivas
                após restaurações bem-sucedidas.
              </Text>

              <View style={styles.inputActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={onClose}
                >
                  <Text style={styles.closeBackupsText}>
                    Fechar
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}
