import type { Habit } from './habits';
import { isValidHabit } from './habitValidation';

export type DailyBackup = {
  app: 'dailyz';
  version: 1;
  exportedAt: string;
  habits: Habit[];
};


function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

export function validateDailyBackup(
  input: unknown
): DailyBackup {
  if (!isRecord(input)) {
    throw new Error('O backup não é um objeto válido.');
  }

  if (input.app !== 'dailyz' || input.version !== 1) {
    throw new Error(
      'O arquivo não é um backup compatível com o Daily.'
    );
  }

  if (
    typeof input.exportedAt !== 'string' ||
    !Number.isFinite(Date.parse(input.exportedAt))
  ) {
    throw new Error('A data do backup é inválida.');
  }

  if (
    !Array.isArray(input.habits) ||
    !input.habits.every(isValidHabit)
  ) {
    throw new Error(
      'O backup contém dados de hábitos inválidos.'
    );
  }

  const ids = input.habits.map((habit: Habit) => habit.id);

  if (new Set(ids).size !== ids.length) {
    throw new Error(
      'O backup contém hábitos com identificadores duplicados.'
    );
  }

  return input as DailyBackup;
}