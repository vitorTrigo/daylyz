import {
  Modal,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import type {
  DailyBackup,
} from '../../storage/backupValidation';

import { backupStyles as styles } from './backupStyles';

type RestoreBackupModalProps = {
  backup: DailyBackup | null;
  restoring: boolean;
  disabled?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function RestoreBackupModal({
  backup,
  restoring,
  disabled = false,
  onCancel,
  onConfirm,
}: RestoreBackupModalProps) {
  const completedDays = backup?.habits.reduce(
    (total, habit) => total + habit.completedDays.length,
    0
  ) ?? 0;

  return (
    <Modal
      visible={backup !== null}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!restoring) {
          onCancel();
        }
      }}
    >
      <View style={styles.backupOverlay}>
        <View style={styles.backupModal}>
          <Text style={styles.backupTitle}>
            Restaurar backup?
          </Text>

          <Text style={styles.backupDescription}>
            O arquivo selecionado é um backup válido do Daily.
          </Text>

          <View style={styles.backupDivider} />

          <View style={styles.backupInfoRow}>
            <Text style={styles.backupInfoLabel}>
              Hábitos encontrados
            </Text>

            <Text style={styles.backupInfoValue}>
              {backup?.habits.length ?? 0}
            </Text>
          </View>

          <View style={styles.backupInfoRow}>
            <Text style={styles.backupInfoLabel}>
              Dias registrados
            </Text>

            <Text style={styles.backupInfoValue}>
              {completedDays}
            </Text>
          </View>

          <View style={styles.backupDivider} />

          <Text style={styles.backupWarningTitle}>
            Atenção
          </Text>

          <Text style={styles.backupDescription}>
            Seus hábitos atuais serão substituídos.
            Uma cópia preventiva será criada antes da
            restauração.
          </Text>

          {backup?.habits.length === 0 && (
            <Text
              style={[
                styles.backupWarningTitle,
                { marginTop: 12 },
              ]}
            >
              Este backup está vazio. Todos os seus hábitos
              atuais serão removidos caso você confirme.
            </Text>
          )}

          <View style={styles.inputActions}>
            <TouchableOpacity
              style={styles.cancelButton}
              disabled={restoring}
              onPress={onCancel}
            >
              <Text style={styles.cancelText}>
                Cancelar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.saveButton,
                (restoring || disabled) && { opacity: 0.5 },
              ]}
              disabled={restoring || disabled}
              onPress={onConfirm}
            >
              <Text style={styles.saveText}>
                {restoring ? 'Restaurando...' : 'Restaurar'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
