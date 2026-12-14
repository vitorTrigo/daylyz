import { useRef, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  Download,
  Upload,
  History,
  ChevronRight,
} from 'lucide-react-native';

import {
  exportHabitsBackup,
  selectHabitsBackup,
} from '../../storage/backup';

import {
  restoreHabitsFromBackup,
  getRestoreBackups,
  recoverRestoreBackup,
} from '../../storage/habits';

import type {
  DailyBackup,
} from '../../storage/backupValidation';

import RestoreBackupModal from './RestoreBackupModal';
import SafetyBackupsModal from './SafetyBackupsModal';

type BackupOperation =
  | 'exporting'
  | 'selecting'
  | 'restoring'
  | 'listing'
  | 'recovering'
  | null;

type BackupSettingsProps = {
  onBusyChange?: (busy: boolean) => void;
};

export default function BackupSettings({
  onBusyChange,
}: BackupSettingsProps) {
  const [operation, setOperation] =
    useState<BackupOperation>(null);

  const [selectedBackup, setSelectedBackup] =
    useState<DailyBackup | null>(null);

  const [restoreBackups, setRestoreBackups] =
    useState<string[]>([]);

  const [restoreBackupsVisible, setRestoreBackupsVisible] =
    useState(false);

  const [selectedRestoreBackup, setSelectedRestoreBackup] =
    useState<string | null>(null);

  const operationLock = useRef(false);

  const busy = operation !== null;
  const restoring = operation === 'restoring';
  const recovering = operation === 'recovering';

  function beginOperation(
    nextOperation: NonNullable<BackupOperation>
  ): boolean {
    if (operationLock.current) return false;

    operationLock.current = true;
    setOperation(nextOperation);
    onBusyChange?.(true);

    return true;
  }

  function finishOperation() {
    operationLock.current = false;
    setOperation(null);
    onBusyChange?.(false);
  }

  const handleExportBackup = async () => {
    if (!beginOperation('exporting')) return;

    try {
      await exportHabitsBackup();
    } catch (error) {
      console.error('Erro ao exportar backup:', error);

      Alert.alert(
        'Erro no backup',
        'Não foi possível preparar ou compartilhar o arquivo.'
      );
    } finally {
      finishOperation();
    }
  };

  const handleSelectBackup = async () => {
    if (!beginOperation('selecting')) return;

    try {
      const backup = await selectHabitsBackup();

      if (backup === null) return;

      setSelectedBackup(backup);
    } catch (error) {
      console.error('Erro ao selecionar backup:', error);

      Alert.alert(
        'Backup inválido',
        error instanceof Error
          ? error.message
          : 'Não foi possível ler o arquivo selecionado.'
      );
    } finally {
      finishOperation();
    }
  };

  const handleRestoreBackup = async () => {
    if (!selectedBackup) return;

    if (!beginOperation('restoring')) return;

    try {
      await restoreHabitsFromBackup(selectedBackup);

      setSelectedBackup(null);

      Alert.alert(
        'Backup restaurado!',
        'Seus hábitos foram restaurados com sucesso.'
      );
    } catch (error) {
      console.error('Erro ao restaurar backup:', error);

      Alert.alert(
        'Erro na restauração',
        'Não foi possível concluir a restauração do backup.'
      );
    } finally {
      finishOperation();
    }
  };

  const handleShowRestoreBackups = async () => {
    if (!beginOperation('listing')) return;

    try {
      const backups = await getRestoreBackups();

      setRestoreBackups(backups);
      setSelectedRestoreBackup(null);
      setRestoreBackupsVisible(true);
    } catch (error) {
      console.error('Erro ao carregar cópias:', error);

      Alert.alert(
        'Erro',
        'Não foi possível carregar as cópias de segurança.'
      );
    } finally {
      finishOperation();
    }
  };

  const handleRecoverBackup = async () => {
    if (!selectedRestoreBackup) return;

    if (!beginOperation('recovering')) return;

    try {
      await recoverRestoreBackup(selectedRestoreBackup);

      setSelectedRestoreBackup(null);
      setRestoreBackupsVisible(false);

      Alert.alert(
        'Cópia recuperada!',
        'Seus hábitos foram recuperados com sucesso.'
      );
    } catch (error) {
      console.error('Erro ao recuperar cópia:', error);

      Alert.alert(
        'Erro na recuperação',
        'Não foi possível recuperar a cópia de segurança.'
      );
    } finally {
      finishOperation();
    }
  };

  return (
    <>
      <View style={styles.section}>
        <TouchableOpacity
          style={[styles.item, busy && styles.disabled]}
          activeOpacity={0.7}
          disabled={busy}
          onPress={handleExportBackup}
          accessibilityRole="button"
        >
          <Upload size={22} color="#3fb950" />

          <View style={styles.itemContent}>
            <Text style={styles.itemTitle}>
              {operation === 'exporting'
                ? 'Exportando...'
                : 'Exportar backup'}
            </Text>

            <Text style={styles.itemDescription}>
              Salve uma cópia dos seus hábitos
            </Text>
          </View>

          <ChevronRight size={18} color="#8b949e" />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity
          style={[styles.item, busy && styles.disabled]}
          activeOpacity={0.7}
          disabled={busy}
          onPress={handleSelectBackup}
          accessibilityRole="button"
        >
          <Download size={22} color="#3fb950" />

          <View style={styles.itemContent}>
            <Text style={styles.itemTitle}>
              {operation === 'selecting'
                ? 'Selecionando...'
                : 'Restaurar backup'}
            </Text>

            <Text style={styles.itemDescription}>
              Importe um backup existente
            </Text>
          </View>

          <ChevronRight size={18} color="#8b949e" />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity
          style={[styles.item, busy && styles.disabled]}
          activeOpacity={0.7}
          disabled={busy}
          onPress={handleShowRestoreBackups}
          accessibilityRole="button"
        >
          <History size={22} color="#3fb950" />

          <View style={styles.itemContent}>
            <Text style={styles.itemTitle}>
              {operation === 'listing'
                ? 'Carregando...'
                : 'Cópias de segurança'}
            </Text>

            <Text style={styles.itemDescription}>
              Recupere registros anteriores
            </Text>
          </View>

          <ChevronRight size={18} color="#8b949e" />
        </TouchableOpacity>
      </View>

      <RestoreBackupModal
        backup={selectedBackup}
        restoring={restoring}
        disabled={busy}
        onCancel={() => {
          if (!operationLock.current) {
            setSelectedBackup(null);
          }
        }}
        onConfirm={handleRestoreBackup}
      />

      <SafetyBackupsModal
        visible={restoreBackupsVisible}
        backups={restoreBackups}
        selectedBackup={selectedRestoreBackup}
        recovering={recovering}
        disabled={busy}
        onSelect={(backupKey) => {
          if (!operationLock.current) {
            setSelectedRestoreBackup(backupKey);
          }
        }}
        onCancel={() => {
          if (!operationLock.current) {
            setSelectedRestoreBackup(null);
          }
        }}
        onClose={() => {
          if (!operationLock.current) {
            setSelectedRestoreBackup(null);
            setRestoreBackupsVisible(false);
          }
        }}
        onConfirm={handleRecoverBackup}
      />
    </>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 14,
    paddingHorizontal: 16,
    marginBottom: 30,
  },

  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 18,
  },

  itemContent: {
    flex: 1,
    gap: 5,
  },

  itemTitle: {
    color: '#f0f6fc',
    fontSize: 15,
    fontWeight: '600',
  },

  itemDescription: {
    color: '#8b949e',
    fontSize: 12,
    lineHeight: 17,
  },

  divider: {
    height: 1,
    backgroundColor: '#30363d',
  },

  disabled: {
    opacity: 0.5,
  },
});
