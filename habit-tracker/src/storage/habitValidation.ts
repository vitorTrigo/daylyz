import type { Habit } from './habits';

export function isValidMonthKey(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function isValidGoal(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 31
  );
}

export function isValidDateKey(
  value: unknown
): value is string {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);

  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

export function isValidHabit(value: unknown): value is Habit {
  if (!isRecord(value)) return false;

  if (
    typeof value.id !== 'string' ||
    value.id.trim().length === 0 ||
    typeof value.name !== 'string' ||
    value.name.trim().length === 0 ||
    typeof value.emoji !== 'string' ||
    value.emoji.trim().length === 0 ||
    !Array.isArray(value.completedDays) ||
    !value.completedDays.every(isValidDateKey)
  ) {
    return false;
  }

  if (
    new Set(value.completedDays).size !==
    value.completedDays.length
  ) {
    return false;
  }

  if (value.monthlyGoals !== undefined) {
    if (!isRecord(value.monthlyGoals)) return false;

    if (
      !Object.entries(value.monthlyGoals).every(
        ([month, goal]) =>
          isValidMonthKey(month) && isValidGoal(goal)
      )
    ) {
      return false;
    }
  }

  if (value.recurringMonthlyGoals !== undefined) {
    if (
      !Array.isArray(value.recurringMonthlyGoals) ||
      !value.recurringMonthlyGoals.every(
        (rule: unknown) =>
          isRecord(rule) &&
          typeof rule.startMonth === 'string' &&
          isValidMonthKey(rule.startMonth) &&
          (rule.goal === null || isValidGoal(rule.goal))
      )
    ) {
      return false;
    }
  }

  return true;
}
