/// <reference types="jest" />

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  getHabits,
  toggleHabitDay,
  restoreHabitsFromBackup,
  getRestoreBackups,
  recoverRestoreBackup,
} from './habits';

jest.mock(
  '@react-native-async-storage/async-storage',
  () =>
    require(
      '@react-native-async-storage/async-storage/jest/async-storage-mock'
    )
);

describe('Armazenamento dos hábitos', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('preserva duas marcações simultâneas', async () => {
    const habits = await getHabits();
    const habitId = habits[0].id;

    await Promise.all([
      toggleHabitDay(habitId, '2026-11-10'),
      toggleHabitDay(habitId, '2026-11-11'),
    ]);

    const updatedHabits = await getHabits();

    const updatedHabit = updatedHabits.find(
      (habit) => habit.id === habitId
    );

    expect(updatedHabit).toBeDefined();

    expect(updatedHabit?.completedDays).toContain(
      '2026-11-10'
    );

    expect(updatedHabit?.completedDays).toContain(
      '2026-11-11'
    );

    expect(updatedHabit?.completedDays).toHaveLength(2);
  });

  test('continua funcionando após uma falha de gravação', async () => {
    const habits = await getHabits();
    const habitId = habits[0]?.id;

    if (!habitId) {
        throw new Error('Nenhum hábito encontrado para o teste.');
    }

    const setItemMock = AsyncStorage.setItem as jest.MockedFunction<
        typeof AsyncStorage.setItem
    >;

    // Apenas a próxima gravação irá falhar.
    setItemMock.mockRejectedValueOnce(
        new Error('Falha simulada de armazenamento')
    );

    // Primeira operação: deve falhar.
    await expect(
        toggleHabitDay(habitId, '2026-11-12')
    ).rejects.toThrow('Falha simulada de armazenamento');

    // Segunda operação: deve funcionar normalmente.
    await toggleHabitDay(habitId, '2026-11-13');

    const updatedHabits = await getHabits();

    const updatedHabit = updatedHabits.find(
        (habit) => habit.id === habitId
    );

    expect(updatedHabit?.completedDays).toContain(
        '2026-11-13'
    );

    expect(updatedHabit?.completedDays).not.toContain(
        '2026-11-12'
    );
  });

  test('inicializa os hábitos com duas leituras simultâneas', async () => {
    const [firstResult, secondResult] = await Promise.all([
        getHabits(),
        getHabits(),
    ]);

    expect(firstResult).toHaveLength(3);
    expect(secondResult).toEqual(firstResult);

    const storedData = await AsyncStorage.getItem(
        '@dailyz:habits'
    );

    expect(storedData).not.toBeNull();

    const storedHabits = JSON.parse(storedData!);

    expect(storedHabits).toEqual(firstResult);
  });

  test('os hábitos armazenados são compatíveis com o novo validador', async () => {
    const { isValidHabit } = require('./habitValidation');

    const habits = await getHabits();

    expect(habits.every(isValidHabit)).toBe(true);
  });

  test('restaura um backup e preserva os hábitos anteriores', async () => {
    // Cria e recupera os hábitos atuais.
    const originalHabits = await getHabits();

    const backup = {
      app: 'dailyz',
      version: 1,
      exportedAt: new Date().toISOString(),
      habits: [
        {
          id: 'restored-1',
          name: 'Hábito restaurado',
          emoji: '🎯',
          completedDays: ['2026-11-15'],
        },
      ],
    };

    await restoreHabitsFromBackup(backup);

    // Verifica se os dados restaurados foram gravados.
    const restoredHabits = await getHabits();

    expect(restoredHabits).toEqual(backup.habits);

    // Verifica se existe uma cópia dos dados anteriores.
    const keys = await AsyncStorage.getAllKeys();

    const backupKeys = keys.filter((key) =>
      key.startsWith('@dailyz:pre-restore:')
    );

    expect(backupKeys).toHaveLength(1);

    const preservedData = await AsyncStorage.getItem(
      backupKeys[0]
    );

    expect(JSON.parse(preservedData!)).toEqual(originalHabits);
  });

  test('não altera os hábitos quando o backup é inválido', async () => {
    const originalHabits = await getHabits();

    const invalidBackup = {
      app: 'dailyz',
      version: 1,
      exportedAt: new Date().toISOString(),
      habits: [
        {
          id: 'invalid-1',
          name: '',
          emoji: '🎯',
          completedDays: [],
        },
      ],
    };

    await expect(
      restoreHabitsFromBackup(invalidBackup)
    ).rejects.toThrow();

    const currentHabits = await getHabits();

    expect(currentHabits).toEqual(originalHabits);

    const keys = await AsyncStorage.getAllKeys();

    const backupKeys = keys.filter((key) =>
      key.startsWith('@dailyz:pre-restore:')
    );

    expect(backupKeys).toHaveLength(0);
  });

  test('não substitui os hábitos se a cópia de segurança falhar', async () => {
    const originalHabits = await getHabits();

    const backup = {
      app: 'dailyz',
      version: 1,
      exportedAt: new Date().toISOString(),
      habits: [
        {
          id: 'restored-test',
          name: 'Hábito de teste',
          emoji: '🎯',
          completedDays: ['2026-11-15'],
        },
      ],
    };

    const setItemMock = AsyncStorage.setItem as jest.MockedFunction<
      typeof AsyncStorage.setItem
    >;

    // Simula uma falha na próxima gravação.
    setItemMock.mockRejectedValueOnce(
      new Error('Falha ao criar cópia de segurança')
    );

    await expect(
      restoreHabitsFromBackup(backup)
    ).rejects.toThrow('Falha ao criar cópia de segurança');

    // Os hábitos originais devem continuar intactos.
    const currentHabits = await getHabits();

    expect(currentHabits).toEqual(originalHabits);

    // Não deve existir uma cópia incompleta criada.
    const keys = await AsyncStorage.getAllKeys();

    const backupKeys = keys.filter((key) =>
      key.startsWith('@dailyz:pre-restore:')
    );

    expect(backupKeys).toHaveLength(0);
  });

  test('preserva os dados antigos se a gravação final falhar', async () => {
    const originalHabits = await getHabits();

    const backup = {
      app: 'dailyz',
      version: 1,
      exportedAt: new Date().toISOString(),
      habits: [
        {
          id: 'restored-test',
          name: 'Hábito restaurado',
          emoji: '🎯',
          completedDays: ['2026-11-15'],
        },
      ],
    };

    const setItemMock = AsyncStorage.setItem as jest.MockedFunction<
      typeof AsyncStorage.setItem
    >;

    const originalImplementation = setItemMock.getMockImplementation();

    if (!originalImplementation) {
      throw new Error('Mock do AsyncStorage não configurado.');
    }

    // A cópia de segurança funciona.
    // A gravação dos hábitos restaurados falha.
    setItemMock.mockImplementationOnce(originalImplementation);

    setItemMock.mockRejectedValueOnce(
      new Error('Falha na gravação final')
    );

    await expect(
      restoreHabitsFromBackup(backup)
    ).rejects.toThrow('Falha na gravação final');

    // Os hábitos antigos devem continuar disponíveis.
    const currentHabits = await getHabits();

    expect(currentHabits).toEqual(originalHabits);

    // A cópia anterior deve ter sido preservada.
    const keys = await AsyncStorage.getAllKeys();

    const backupKeys = keys.filter((key) =>
      key.startsWith('@dailyz:pre-restore:')
    );

    expect(backupKeys).toHaveLength(1);

    const preservedData = await AsyncStorage.getItem(
      backupKeys[0]
    );

    expect(JSON.parse(preservedData!)).toEqual(originalHabits);
  });

  test('lista as cópias de segurança da mais recente para a mais antiga', async () => {
    await getHabits();

    const olderKey = '@dailyz:pre-restore:1796000000000-old';
    const newerKey = '@dailyz:pre-restore:1796000001000-new';

    await AsyncStorage.setItem(olderKey, '[]');
    await AsyncStorage.setItem(newerKey, '[]');

    await AsyncStorage.setItem(
      '@dailyz:unrelated-test',
      '[]'
    );

    const backups = await getRestoreBackups();

    expect(backups).toEqual([
      newerKey,
      olderKey,
    ]);
  });

  test('retorna uma lista vazia quando não existem cópias de segurança', async () => {
    await getHabits();

    const backups = await getRestoreBackups();

    expect(backups).toEqual([]);
  });
  
  test('recupera os hábitos anteriores após uma restauração', async () => {
    const originalHabits = await getHabits();

    const backup = {
      app: 'dailyz',
      version: 1,
      exportedAt: new Date().toISOString(),
      habits: [
        {
          id: 'restored-1',
          name: 'Hábito restaurado',
          emoji: '🎯',
          completedDays: ['2026-11-15'],
        },
      ],
    };

    await restoreHabitsFromBackup(backup);

    const backups = await getRestoreBackups();
    const backupKey = backups[0];

    if (!backupKey) {
      throw new Error('Cópia de segurança não encontrada.');
    }

    await recoverRestoreBackup(backupKey);

    const recoveredHabits = await getHabits();

    expect(recoveredHabits).toEqual(originalHabits);

    // Verifica se os hábitos importados também foram preservados.
    const updatedBackups = await getRestoreBackups();

    expect(updatedBackups).toHaveLength(2);

    const newBackupKey = updatedBackups.find(
      (key) => key !== backupKey
    );

    if (!newBackupKey) {
      throw new Error('Nova cópia de segurança não encontrada.');
    }

    const preservedData = await AsyncStorage.getItem(newBackupKey);

    expect(preservedData).not.toBeNull();
    expect(JSON.parse(preservedData!)).toEqual(backup.habits);
  });

  test('rejeita uma cópia de segurança inexistente', async () => {
    const originalHabits = await getHabits();

    await expect(
      recoverRestoreBackup('@dailyz:pre-restore:inexistente')
    ).rejects.toThrow(
      'Cópia de segurança não encontrada.'
    );

    expect(await getHabits()).toEqual(originalHabits);
    expect(await getRestoreBackups()).toHaveLength(0);
  });

  test('rejeita uma cópia de segurança corrompida', async () => {
    const originalHabits = await getHabits();

    const backupKey = '@dailyz:pre-restore:corrompido';

    await AsyncStorage.setItem(
      backupKey,
      'conteudo-invalido'
    );

    await expect(
      recoverRestoreBackup(backupKey)
    ).rejects.toThrow();

    expect(await getHabits()).toEqual(originalHabits);

    expect(await getRestoreBackups()).toEqual([
      backupKey,
    ]);
  });

  test('mantém apenas cinco cópias de segurança', async () => {
    const originalHabits = await getHabits();

    const backup = {
      app: 'dailyz',
      version: 1,
      exportedAt: new Date().toISOString(),
      habits: [
        {
          id: 'restored-1',
          name: 'Hábito restaurado',
          emoji: '🎯',
          completedDays: [],
        },
      ],
    };

    // Cria seis cópias antigas.
    for (let i = 0; i < 6; i++) {
      const key =
        `@dailyz:pre-restore:${1600000000000 + i}-test`;

      await AsyncStorage.setItem(
        key,
        JSON.stringify(originalHabits)
      );
    }

    await restoreHabitsFromBackup(backup);

    const backups = await getRestoreBackups();

    // Apenas cinco cópias devem permanecer.
    expect(backups).toHaveLength(5);

    // As duas cópias mais antigas devem ser removidas.
    for (let i = 0; i < 2; i++) {
      expect(backups).not.toContain(
        `@dailyz:pre-restore:${1600000000000 + i}-test`
      );
    }

    // As quatro cópias antigas mais recentes devem permanecer.
    for (let i = 2; i < 6; i++) {
      expect(backups).toContain(
        `@dailyz:pre-restore:${1600000000000 + i}-test`
      );
    }

    // A cópia recém-criada deve permanecer.
    const newBackupKey = backups.find(
      (key) => !key.endsWith('-test')
    );

    expect(newBackupKey).toBeDefined();

    // Os hábitos restaurados devem estar ativos.
    expect(await getHabits()).toEqual(backup.habits);
  });

  test('conclui a restauração mesmo se a limpeza falhar', async () => {
    const originalHabits = await getHabits();

    const backup = {
      app: 'dailyz',
      version: 1,
      exportedAt: new Date().toISOString(),
      habits: [
        {
          id: 'restored-2',
          name: 'Hábito restaurado',
          emoji: '🎯',
          completedDays: [],
        },
      ],
    };

    // Cria cinco cópias antigas.
    for (let i = 0; i < 5; i++) {
      await AsyncStorage.setItem(
        `@dailyz:pre-restore:${1600000000000 + i}-test`,
        JSON.stringify(originalHabits)
      );
    }

    const multiRemoveMock =
      AsyncStorage.multiRemove as jest.MockedFunction<
        typeof AsyncStorage.multiRemove
      >;

    multiRemoveMock.mockRejectedValueOnce(
      new Error('Falha simulada na limpeza')
    );

    await expect(
      restoreHabitsFromBackup(backup)
    ).resolves.toBeUndefined();

    // A restauração deve ter sido concluída.
    expect(await getHabits()).toEqual(backup.habits);

    // As seis cópias devem permanecer neste cenário.
    expect(await getRestoreBackups()).toHaveLength(6);
  });
});
