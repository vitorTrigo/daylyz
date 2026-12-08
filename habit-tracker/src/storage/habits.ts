import AsyncStorage from '@react-native-async-storage/async-storage';
import { validateDailyBackup } from './backupValidation';
import {
  isValidHabit,
  isValidMonthKey,
} from './habitValidation';

export type RecurringMonthlyGoal = {
  startMonth: string;
  goal: number | null;
};

export type Habit = {
  id: string;
  name: string;
  emoji: string;
  completedDays: string[];
  monthlyGoals?: Record<string, number>;
  recurringMonthlyGoals?: RecurringMonthlyGoal[];
};

const STORAGE_KEY = '@dailyz:habits';
const RESTORE_BACKUP_PREFIX = '@dailyz:pre-restore:';
const MAX_RESTORE_BACKUPS = 5;

let pendingWrite: Promise<void> = Promise.resolve();

function enqueueHabitMutation<T>(
  operation: () => Promise<T>
): Promise<T> {
  const result = pendingWrite.then(operation);

  pendingWrite = result.then(
    () => undefined,
    () => undefined
  );

  return result;
}

const initialHabits: Habit[] = [
  {
    id: '1',
    name: 'Academia',
    emoji: '🏋️',
    completedDays: [],
  },
  {
    id: '2',
    name: 'Corrida',
    emoji: '🏃',
    completedDays: [],
  },
  {
    id: '3',
    name: 'Dormir 8 horas',
    emoji: '😴',
    completedDays: [],
  },
];

async function readHabitsFromStorage(): Promise<Habit[]> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);

  if (stored === null) {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(initialHabits)
    );

    return initialHabits;
  }

  const parsed: unknown = JSON.parse(stored);

  if (
    !Array.isArray(parsed) ||
    !parsed.every(isValidHabit)
  ) {
    throw new Error(
      'Os dados armazenados dos hábitos são inválidos.'
    );
  }

  return parsed;
}

export function getHabits(): Promise<Habit[]> {
  return enqueueHabitMutation(
    readHabitsFromStorage
  );
}

async function saveHabits(habits: Habit[]): Promise<void> {
  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(habits)
  );
}

export async function createHabit(
  name: string
): Promise<Habit> {
  return enqueueHabitMutation(async () => {
    const habits = await readHabitsFromStorage();

    const newHabit: Habit = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      name: name.trim(),
      emoji: '🎯',
      completedDays: [],
      monthlyGoals: {},
      recurringMonthlyGoals: [],
    };

    await saveHabits([...habits, newHabit]);

    return newHabit;
  });
}

export async function getHabitById(
  id: string
): Promise<Habit | undefined> {
  const habits = await getHabits();

  return habits.find((habit) => habit.id === id);
}

export async function toggleHabitDay(
  habitId: string,
  date: string
): Promise<Habit | undefined> {
  return enqueueHabitMutation(async () => {
    const habits = await readHabitsFromStorage();

    const habit = habits.find(
      (item) => item.id === habitId
    );

    if (!habit) return undefined;

    const completed = habit.completedDays.includes(date);

    const updatedHabit: Habit = {
      ...habit,
      completedDays: completed
        ? habit.completedDays.filter((day) => day !== date)
        : [...habit.completedDays, date],
    };

    const updatedHabits = habits.map((item) =>
      item.id === habitId ? updatedHabit : item
    );

    await saveHabits(updatedHabits);

    return updatedHabit;
  });
}

export async function updateHabitName(
  habitId: string,
  newName: string
): Promise<Habit | undefined> {
  const name = newName.trim();

  if (!name) {
    throw new Error('O nome do hábito não pode ficar vazio.');
  }

  return enqueueHabitMutation(async () => {
    const habits = await readHabitsFromStorage();

    const habit = habits.find(
      (item) => item.id === habitId
    );

    if (!habit) return undefined;

    const updatedHabit: Habit = {
      ...habit,
      name,
    };

    await saveHabits(
      habits.map((item) =>
        item.id === habitId ? updatedHabit : item
      )
    );

    return updatedHabit;
  });
}

export async function deleteHabit(
  habitId: string
): Promise<void> {
  return enqueueHabitMutation(async () => {
    const habits = await readHabitsFromStorage();

    const updatedHabits = habits.filter(
      (item) => item.id !== habitId
    );

    await saveHabits(updatedHabits);
  });
}

export async function updateHabitMonthlyGoal(
  habitId: string,
  month: string,
  goal: number | null
): Promise<Habit | undefined> {
  if (!isValidMonthKey(month)) {
    throw new Error('Mês inválido.');
  }

  const [year, monthNumber] = month.split('-').map(Number);

  const daysInMonth = new Date(
    year,
    monthNumber,
    0
  ).getDate();

  if (
    goal !== null &&
    (!Number.isInteger(goal) || goal < 1 || goal > daysInMonth)
  ) {
    throw new Error(
      `A meta deve ser entre 1 e ${daysInMonth} dias.`
    );
  }

  return enqueueHabitMutation(async () => {
    const habits = await readHabitsFromStorage();
    const habit = habits.find((item) => item.id === habitId);

    if (!habit) return undefined;

    const monthlyGoals = { ...(habit.monthlyGoals ?? {}) };

    if (goal === null) {
      delete monthlyGoals[month];
    } else {
      monthlyGoals[month] = goal;
    }

    const updatedHabit: Habit = {
      ...habit,
      monthlyGoals,
    };

    await saveHabits(
      habits.map((item) =>
        item.id === habitId ? updatedHabit : item
      )
    );

    return updatedHabit;
  });
}

export function getHabitMonthlyGoal(
  habit: Habit,
  year: number,
  month: number
): number | null {
  const monthKey =
    `${year}-${String(month + 1).padStart(2, '0')}`;

  const daysInMonth =
    new Date(year, month + 1, 0).getDate();

  // Metas individuais têm prioridade.
  const individualGoal = habit.monthlyGoals?.[monthKey];

  if (individualGoal !== undefined) {
    return Math.min(individualGoal, daysInMonth);
  }

  // Procura a regra recorrente mais recente
  // que já estava ativa no mês consultado.
  const applicableRules = (
    habit.recurringMonthlyGoals ?? []
  )
    .filter((rule) => rule.startMonth <= monthKey)
    .sort((a, b) =>
      b.startMonth.localeCompare(a.startMonth)
    );

  const recurringGoal = applicableRules[0]?.goal;

  if (recurringGoal === undefined || recurringGoal === null) {
    return null;
  }

  return Math.min(recurringGoal, daysInMonth);
}

export async function updateRecurringMonthlyGoal(
  habitId: string,
  startMonth: string,
  goal: number | null
): Promise<Habit | undefined> {
  if (!isValidMonthKey(startMonth)) {
    throw new Error('Mês inválido.');
  }

  if (
    goal !== null &&
    (!Number.isInteger(goal) || goal < 1 || goal > 31)
  ) {
    throw new Error('A meta deve ser entre 1 e 31 dias.');
  }

  return enqueueHabitMutation(async () => {
    const habits = await readHabitsFromStorage();
    const habit = habits.find((item) => item.id === habitId);

    if (!habit) return undefined;

    const rules: RecurringMonthlyGoal[] = (
      habit.recurringMonthlyGoals ?? []
    ).filter((rule) => rule.startMonth !== startMonth);

    rules.push({ startMonth, goal });

    rules.sort((a, b) =>
      a.startMonth.localeCompare(b.startMonth)
    );

    const updatedHabit: Habit = {
      ...habit,
      recurringMonthlyGoals: rules,
    };

    await saveHabits(
      habits.map((item) =>
        item.id === habitId ? updatedHabit : item
      )
    );

    return updatedHabit;
  });
}

export async function updateHabitDefaultMonthlyGoal(
  habitId: string,
  goal: number | null
): Promise<Habit | undefined> {
  const today = new Date();

  const currentMonth =
    `${today.getFullYear()}-${String(
      today.getMonth() + 1
    ).padStart(2, '0')}`;

  return updateRecurringMonthlyGoal(
    habitId,
    currentMonth,
    goal
  );
}

export async function restoreHabitsFromBackup(
  input: unknown
): Promise<void> {
  // Confirma que o conteúdo é um backup válido.
  const backup = validateDailyBackup(input);

  return enqueueHabitMutation(async () => {
    // Recupera os registros atuais.
    const currentHabits = await readHabitsFromStorage();

    // Cria um identificador exclusivo para a cópia.
    const backupKey =
      `${RESTORE_BACKUP_PREFIX}${Date.now()}-` +
      Math.random().toString(36).slice(2, 9);

    // Preserva os registros atuais antes da substituição.
    await AsyncStorage.setItem(
      backupKey,
      JSON.stringify(currentHabits)
    );

    // Somente depois grava os hábitos restaurados.
    await saveHabits(backup.habits);

    try {
      await pruneRestoreBackups(backupKey);
    } catch (error) {
      console.warn(
        'Não foi possível limpar as cópias antigas:',
        error
      );
    }
  });
}

export async function getRestoreBackups(): Promise<string[]> {
  return enqueueHabitMutation(async () => {
    const keys = await AsyncStorage.getAllKeys();

    return keys
      .filter((key) =>
        key.startsWith(RESTORE_BACKUP_PREFIX)
      )
      .sort((a, b) => b.localeCompare(a));
  });
}

export async function recoverRestoreBackup(
  backupKey: string
): Promise<void> {
  if (!backupKey.startsWith(RESTORE_BACKUP_PREFIX)) {
    throw new Error('Identificador de backup inválido.');
  }

  return enqueueHabitMutation(async () => {
    const stored = await AsyncStorage.getItem(backupKey);

    if (stored === null) {
      throw new Error('Cópia de segurança não encontrada.');
    }

    const parsed: unknown = JSON.parse(stored);

    const backup = validateDailyBackup({
      app: 'dailyz',
      version: 1,
      exportedAt: new Date().toISOString(),
      habits: parsed,
    });

    const currentHabits = await readHabitsFromStorage();

    const safetyBackupKey =
      `${RESTORE_BACKUP_PREFIX}${Date.now()}-` +
      Math.random().toString(36).slice(2, 9);

    // Preserva os hábitos atuais antes da recuperação.
    await AsyncStorage.setItem(
      safetyBackupKey,
      JSON.stringify(currentHabits)
    );

    // Recupera os hábitos da cópia selecionada.
    await saveHabits(backup.habits);

    try {
      await pruneRestoreBackups(safetyBackupKey);
    } catch (error) {
      console.warn(
        'Não foi possível limpar as cópias antigas:',
        error
      );
    }
  });
}

async function pruneRestoreBackups(
  protectedBackupKey: string
): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();

  const backupKeys = keys
    .filter((key) =>
      key.startsWith(RESTORE_BACKUP_PREFIX) &&
      key !== protectedBackupKey
    )
    .sort((a, b) => b.localeCompare(a));

  const excessBackups = backupKeys.slice(
    MAX_RESTORE_BACKUPS - 1
  );

  if (excessBackups.length > 0) {
    await AsyncStorage.multiRemove(excessBackups);
  }
}