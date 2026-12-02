/// <reference types="jest" />

import { validateDailyBackup } from './backupValidation';

describe('Validação dos backups do Daily', () => {
  const validBackup = {
    app: 'dailyz',
    version: 1,
    exportedAt: '2026-11-17T21:00:00.000Z',
    habits: [
      {
        id: '1',
        name: 'Academia',
        emoji: '🏋️',
        completedDays: ['2026-11-15'],
        monthlyGoals: {
          '2026-11': 12,
        },
        recurringMonthlyGoals: [
          {
            startMonth: '2026-10',
            goal: 20,
          },
        ],
      },
    ],
  };

  test('aceita um backup válido', () => {
    const result = validateDailyBackup(validBackup);

    expect(result.habits).toHaveLength(1);
    expect(result.habits[0].name).toBe('Academia');
  });

  test('rejeita um backup de outro aplicativo', () => {
    expect(() =>
      validateDailyBackup({
        ...validBackup,
        app: 'outro-app',
      })
    ).toThrow();
  });

  test('rejeita uma versão incompatível', () => {
    expect(() =>
      validateDailyBackup({
        ...validBackup,
        version: 2,
      })
    ).toThrow();
  });

  test('rejeita uma data de exportação inválida', () => {
    expect(() =>
      validateDailyBackup({
        ...validBackup,
        exportedAt: 'data-invalida',
      })
    ).toThrow();
  });

  test('rejeita uma meta mensal inválida', () => {
    const invalidBackup = {
      ...validBackup,
      habits: [
        {
          ...validBackup.habits[0],
          monthlyGoals: {
            '2026-11': 'vinte',
          },
        },
      ],
    };

    expect(() =>
      validateDailyBackup(invalidBackup)
    ).toThrow();
  });

  test('rejeita hábitos com IDs duplicados', () => {
    const invalidBackup = {
      ...validBackup,
      habits: [
        validBackup.habits[0],
        { ...validBackup.habits[0] },
      ],
    };

    expect(() =>
      validateDailyBackup(invalidBackup)
    ).toThrow();
  });

  test('aceita hábitos antigos sem metas', () => {
    const oldBackup = {
      ...validBackup,
      habits: [
        {
          id: '2',
          name: 'Corrida',
          emoji: '🏃',
          completedDays: [],
        },
      ],
    };

    const result = validateDailyBackup(oldBackup);

    expect(result.habits).toHaveLength(1);
  });

  test('rejeita uma data de conclusão impossível', () => {
    const invalidBackup = {
        ...validBackup,
        habits: [
        {
            ...validBackup.habits[0],
            completedDays: ['2026-02-30'],
        },
        ],
    };

    expect(() =>
        validateDailyBackup(invalidBackup)
    ).toThrow();
  });

  test('aceita o dia 29 de fevereiro em ano bissexto', () => {
    const leapYearBackup = {
        ...validBackup,
        habits: [
        {
            ...validBackup.habits[0],
            completedDays: ['2028-02-29'],
        },
        ],
    };

    expect(() =>
        validateDailyBackup(leapYearBackup)
    ).not.toThrow();
  });

  test('rejeita hábitos com nome vazio', () => {
    const invalidBackup = {
        ...validBackup,
        habits: [
        {
            ...validBackup.habits[0],
            name: '   ',
        },
        ],
    };

    expect(() =>
        validateDailyBackup(invalidBackup)
    ).toThrow();
  });

  test('rejeita hábitos com identificador vazio', () => {
    const invalidBackup = {
        ...validBackup,
        habits: [
        {
            ...validBackup.habits[0],
            id: '',
        },
        ],
    };

    expect(() =>
        validateDailyBackup(invalidBackup)
    ).toThrow();
  });

  test('rejeita datas de conclusão duplicadas', () => {
    const invalidBackup = {
        ...validBackup,
        habits: [
        {
            ...validBackup.habits[0],
            completedDays: [
            '2026-11-15',
            '2026-11-15',
            ],
        },
        ],
    };

    expect(() =>
        validateDailyBackup(invalidBackup)
    ).toThrow();
  });

  test('aceita diferentes datas de conclusão', () => {
    const validDatesBackup = {
        ...validBackup,
        habits: [
        {
            ...validBackup.habits[0],
            completedDays: [
            '2026-11-15',
            '2026-11-16',
            ],
        },
        ],
    };

    expect(() =>
        validateDailyBackup(validDatesBackup)
    ).not.toThrow();
  });

});