import { exportHabitsBackup, selectHabitsBackup, } from '../storage/backup';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState, useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Pressable,
  Modal,
} from 'react-native';

import {
  Habit,
  createHabit,
  getHabits,
  restoreHabitsFromBackup,
  getRestoreBackups,
  recoverRestoreBackup,
} from '../storage/habits';

import type { DailyBackup } from '../storage/backupValidation';


function getCurrentWeek() {
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(startOfWeek);
    date.setDate(startOfWeek.getDate() + index);

    const dateKey = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0'),
    ].join('-');

    return {
      dateKey,
      isToday: date.getTime() === today.getTime(),
      isFuture: date.getTime() > today.getTime(),
    };
  });
}

const WEEK_DAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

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

export default function HomeScreen() {
  const router = useRouter();

  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInput, setShowInput] = useState(false);
  const [habitName, setHabitName] = useState('');
  const [saving, setSaving] = useState(false);
  const [selectedBackup, setSelectedBackup] =
  useState<DailyBackup | null>(null);

  const [selectingBackup, setSelectingBackup] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const [selectedRestoreBackup, setSelectedRestoreBackup] =
  useState<string | null>(null);

const [recovering, setRecovering] = useState(false);

  const [restoreBackups, setRestoreBackups] =
    useState<string[]>([]);

  const [restoreBackupsVisible, setRestoreBackupsVisible] =
    useState(false);

  const backupOperationLock = useRef(false);
  const handleExportBackup = async () => {
  try {
    await exportHabitsBackup();
  } catch (error) {
    console.error('Erro ao exportar backup:', error);

    Alert.alert(
      'Erro no backup',
      'Não foi possível preparar ou compartilhar o arquivo.'
    );
  }
};

  const handleSelectBackup = async () => {
    if (backupOperationLock.current || saving || loading) {
      return;
    }

    backupOperationLock.current = true;
    setSelectingBackup(true);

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
      backupOperationLock.current = false;
      setSelectingBackup(false);
    }
  };

  const handleRestoreBackup = async () => {
    if (
      !selectedBackup ||
      backupOperationLock.current ||
      saving ||
      loading
    ) {
      return;
    }

    backupOperationLock.current = true;
    setRestoring(true);

    try {
      await restoreHabitsFromBackup(selectedBackup);

      setSelectedBackup(null);
      setShowInput(false);
      setHabitName('');

      try {
        const updatedHabits = await getHabits();
        setHabits([...updatedHabits]);

        Alert.alert(
          'Backup restaurado!',
          'Seus hábitos foram restaurados com sucesso.'
        );
      } catch {
        Alert.alert(
          'Backup restaurado',
          'Os dados foram salvos, mas não foi possível atualizar a tela. Reabra o aplicativo.'
        );
      }
    } catch (error) {
      console.error('Erro ao restaurar backup:', error);

      Alert.alert(
        'Erro na restauração',
        'Não foi possível concluir a restauração do backup.'
      );
    } finally {
      backupOperationLock.current = false;
      setRestoring(false);
    }
  };

  const handleShowRestoreBackups = async () => {
    if (
      backupOperationLock.current ||
      saving ||
      loading ||
      selectedBackup !== null
    ) {
      return;
    }

    backupOperationLock.current = true;

    try {
      const backups = await getRestoreBackups();

      setRestoreBackups(backups);
      setRestoreBackupsVisible(true);
    } catch (error) {
      console.error('Erro ao carregar cópias:', error);

      Alert.alert(
        'Erro',
        'Não foi possível carregar as cópias de segurança.'
      );
    } finally {
      backupOperationLock.current = false;
    }
  };

  const handleRecoverBackup = async () => {
    if (
      !selectedRestoreBackup ||
      backupOperationLock.current ||
      saving ||
      loading
    ) {
      return;
    }

    backupOperationLock.current = true;
    setRecovering(true);

    try {
      await recoverRestoreBackup(selectedRestoreBackup);

      setSelectedRestoreBackup(null);
      setRestoreBackupsVisible(false);
      setShowInput(false);
      setHabitName('');

      try {
        const updatedHabits = await getHabits();

        setHabits([...updatedHabits]);

        Alert.alert(
          'Cópia recuperada!',
          'Seus hábitos foram recuperados com sucesso.'
        );
      } catch {
        Alert.alert(
          'Cópia recuperada',
          'Os dados foram salvos, mas não foi possível atualizar a tela. Reabra o aplicativo.'
        );
      }
    } catch (error) {
      console.error('Erro ao recuperar cópia:', error);

      Alert.alert(
        'Erro na recuperação',
        'Não foi possível recuperar a cópia de segurança.'
      );
    } finally {
      backupOperationLock.current = false;
      setRecovering(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadHabits() {
        try {
          const data = await getHabits();

          if (active) {
            setHabits([...data]);
          }
        } catch {
          if (active) {
            Alert.alert('Erro', 'Não foi possível carregar os hábitos.');
          }
        } finally {
          if (active) setLoading(false);
        }
      }

      loadHabits();

      return () => {
        active = false;
      };
    }, [])
  );

  async function addHabit() {
    if (!habitName.trim()) {
      Alert.alert('Atenção', 'Digite o nome do hábito.');
      return;
    }

    if (saving) return;

    setSaving(true);

    try {
      const newHabit = await createHabit(habitName);

      setHabits((previous) => [...previous, newHabit]);
      setHabitName('');
      setShowInput(false);
    } catch {
      Alert.alert('Erro', 'Não foi possível salvar o hábito.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.logo}>daily.</Text>
          <Text style={styles.subtitle}>
            Pequenos passos, grandes mudanças.
          </Text>
        </View>

        <Pressable onPress={handleExportBackup}>
          <Text style={{ color: '#3fb950', marginVertical: 12 }}>
            Exportar backup
          </Text>
        </Pressable>

        <Pressable
          onPress={handleSelectBackup}
          disabled={selectingBackup || restoring || saving || loading}
          style={{
            opacity:
              selectingBackup || restoring || saving || loading
                ? 0.5
                : 1,
          }}
        >
          <Text style={{ color: '#3fb950', marginVertical: 12 }}>
            Selecionar backup
          </Text>
        </Pressable>

        <Pressable
          onPress={handleShowRestoreBackups}
          disabled={selectingBackup || restoring || saving || loading}
          style={{
            opacity:
              selectingBackup || restoring || saving || loading
                ? 0.5
                : 1,
          }}
        >
          <Text style={{ color: '#3fb950', marginVertical: 12 }}>
            Cópias de segurança
          </Text>
        </Pressable>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Meus hábitos</Text>
          <Text style={styles.counter}>
            {habits.length} hábitos
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator color="#3fb950" size="large" />
        ) : (
          <>
            {habits.map((habit) => (
              <TouchableOpacity
                key={habit.id}
                style={styles.habitCard}
                activeOpacity={0.8}
                onPress={() =>
                  router.push({
                    pathname: '/habit/[id]',
                    params: { id: habit.id },
                  })
                }
              >
                <View style={styles.habitHeader}> 
                  <View style={styles.habitInfo}>
                    <View style={styles.habitText}>
                      <Text style={styles.habitName}>
                        {habit.name}
                      </Text>
                      <Text style={styles.habitStats}>
                        {habit.completedDays.length} dias concluídos
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.arrow}>›</Text>
                </View>
                
                <View style={styles.graph}>
                  {getCurrentWeek().map((day, index) => {
                    const completed = habit.completedDays.includes(
                      day.dateKey
                    );

                    return (
                      <View
                        key={day.dateKey}
                        style={styles.weekDay}
                      >
                        <Text
                          style={[
                            styles.weekDayLabel,
                            day.isToday && styles.weekDayLabelToday,
                          ]}
                        >
                          {WEEK_DAYS[index]}
                        </Text>

                        <View
                          style={[
                            styles.graphSquare,
                            day.isFuture && styles.graphSquareFuture,
                            completed && styles.graphSquareActive,
                            day.isToday && styles.graphSquareToday,
                          ]}
                        />
                      </View>
                    );
                  })}
                </View>
              </TouchableOpacity>
            ))}

            {showInput ? (
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>
                  Nome do novo hábito
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="Ex: Ler 20 páginas"
                  placeholderTextColor="#8b949e"
                  value={habitName}
                  onChangeText={setHabitName}
                  maxLength={50}
                />

                <View style={styles.inputActions}>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => {
                      setShowInput(false);
                      setHabitName('');
                    }}
                  >
                    <Text style={styles.cancelText}>
                      Cancelar
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.saveButton,
                      saving && { opacity: 0.5 },
                    ]}
                    onPress={addHabit}
                    disabled={saving}
                  >
                    <Text style={styles.saveText}>
                      {saving ? 'Salvando...' : 'Salvar hábito'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => setShowInput(true)}
              >
                <Text style={styles.addButtonText}>
                  + Criar novo hábito
                </Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </ScrollView>
      <Modal
        visible={selectedBackup !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!restoring && !backupOperationLock.current) {
            setSelectedBackup(null);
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
                {selectedBackup?.habits.length ?? 0}
              </Text>
            </View>

            <View style={styles.backupInfoRow}>
              <Text style={styles.backupInfoLabel}>
                Dias registrados
              </Text>

              <Text style={styles.backupInfoValue}>
                {selectedBackup?.habits.reduce(
                  (total, habit) =>
                    total + habit.completedDays.length,
                  0
                ) ?? 0}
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

            <View style={styles.inputActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                disabled={restoring}
                onPress={() => {
                  if (!backupOperationLock.current) {
                    setSelectedBackup(null);
                  }
                }}
              >
                <Text style={styles.cancelText}>
                  Cancelar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.saveButton,
                  restoring && { opacity: 0.5 },
                ]}
                disabled={restoring || saving || loading}
                onPress={handleRestoreBackup}
              >
                <Text style={styles.saveText}>
                  {restoring ? 'Restaurando...' : 'Restaurar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <Modal
        visible={restoreBackupsVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (recovering || backupOperationLock.current) {
            return;
          }

          if (selectedRestoreBackup !== null) {
            setSelectedRestoreBackup(null);
          } else {
            setRestoreBackupsVisible(false);
          }
        }}
      >
        <View style={styles.backupOverlay}>
          <View style={styles.backupModal}>
            {selectedRestoreBackup !== null ? (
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
                    {formatRestoreBackupDate(
                      selectedRestoreBackup
                    )}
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
                    onPress={() => {
                      if (!backupOperationLock.current) {
                        setSelectedRestoreBackup(null);
                      }
                    }}
                  >
                    <Text style={styles.cancelText}>
                      Cancelar
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.saveButton,
                      recovering && { opacity: 0.5 },
                    ]}
                    disabled={recovering || saving || loading}
                    onPress={handleRecoverBackup}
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

                {restoreBackups.length === 0 ? (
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
                    {restoreBackups.map((backupKey, index) => (
                      <TouchableOpacity
                        key={backupKey}
                        style={styles.restoreBackupCard}
                        activeOpacity={0.7}
                        disabled={recovering}
                        onPress={() => {
                          if (!backupOperationLock.current) {
                            setSelectedRestoreBackup(backupKey);
                          }
                        }}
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
                    onPress={() =>
                      setRestoreBackupsVisible(false)
                    }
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d1117',
  },
  content: {
    padding: 24,
    paddingTop: 60,
    paddingBottom: 50,
  },
  header: {
    marginBottom: 42,
  },
  logo: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#3fb950',
  },
  subtitle: {
    fontSize: 14,
    color: '#8b949e',
    marginTop: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#f0f6fc',
  },
  counter: {
    fontSize: 13,
    color: '#8b949e',
  },
  habitCard: {
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 14,
    padding: 18,
    marginBottom: 14,
  },
  habitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  habitInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  habitText: {
    flexShrink: 1,
  },
  habitName: {
    color: '#f0f6fc',
    fontSize: 17,
    fontWeight: '600',
  },
  habitStats: {
    color: '#8b949e',
    fontSize: 12,
    marginTop: 5,
  },
  arrow: {
    fontSize: 30,
    color: '#8b949e',
    marginLeft: 10,
  },
  graph: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 16,
  },
  graphSquare: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 5,
    backgroundColor: '#21262d',
    borderWidth: 1,
    borderColor: '#30363d',
  },
  graphSquareActive: {
    backgroundColor: '#3fb950',
    borderColor: '#3fb950',
  },
  weekDay: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  weekDayLabel: {
    color: '#8b949e',
    fontSize: 11,
    fontWeight: '500',
  },
  weekDayLabelToday: {
    color: '#3fb950',
    fontWeight: 'bold',
  },
  graphSquareFuture: {
    backgroundColor: '#161b22',
    borderColor: '#242a31',
  },
  graphSquareToday: {
    borderWidth: 2,
    borderColor: '#3fb950',
  },
  addButton: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#3fb950',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    marginTop: 12,
  },
  addButtonText: {
    color: '#3fb950',
    fontSize: 15,
    fontWeight: '600',
  },
  inputContainer: {
    backgroundColor: '#161b22',
    borderRadius: 14,
    padding: 18,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#30363d',
  },
  inputLabel: {
    color: '#f0f6fc',
    fontSize: 14,
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 8,
    padding: 12,
    color: '#f0f6fc',
  },
  inputActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
  },
  cancelButton: {
    padding: 12,
  },
  cancelText: {
    color: '#8b949e',
  },
  saveButton: {
    backgroundColor: '#238636',
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  saveText: {
    color: '#ffffff',
    fontWeight: '600',
  },

  backupOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    padding: 24,
  },

  backupModal: {
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 18,
    padding: 22,
  },

  backupTitle: {
    color: '#f0f6fc',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 12,
  },

  backupDescription: {
    color: '#8b949e',
    fontSize: 14,
    lineHeight: 21,
  },

  backupDivider: {
    height: 1,
    backgroundColor: '#30363d',
    marginVertical: 18,
  },

  backupInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 6,
  },

  backupInfoLabel: {
    color: '#8b949e',
    fontSize: 14,
  },

  backupInfoValue: {
    color: '#f0f6fc',
    fontSize: 16,
    fontWeight: '600',
  },

  backupWarningTitle: {
    color: '#d29922',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
  },

  emptyBackups: {
    paddingVertical: 24,
    alignItems: 'center',
    gap: 10,
  },

  emptyBackupsTitle: {
    color: '#f0f6fc',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },

  restoreBackupCard: {
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
  },

  restoreBackupDate: {
    color: '#f0f6fc',
    fontSize: 14,
    fontWeight: '600',
  },

  recentBackupLabel: {
    color: '#3fb950',
    fontSize: 12,
    marginTop: 6,
  },

  closeBackupsText: {
    color: '#3fb950',
    fontSize: 14,
    fontWeight: '600',
  },
});
