import type { Answers, CareerPath, Dataset, PathSide } from '../src/types';

const source = { isTest: true, label: 'тест', date: '2026-12-12' };

export const path = (id: string, home: PathSide | null, city: PathSide | null): CareerPath => ({
  id, titleKey: `path.${id}`, field: 'it', home, city, source,
});

export const side = (salaryStart: number, salaryExperienced: number, vacancies: number): PathSide => ({
  salaryStart, salaryExperienced, vacancies,
});

export const answers: Answers = { reason: 'salary', field: 'it', homeHousing: 'family' };

/** Круглые числа, чтобы ожидания в тестах считались в уме. */
export const data: Dataset = {
  home: { nameKey: 'h', population: 10_000, costs: { rent: 50, food: 40, transport: 5, other: 5 }, source },
  city: { nameKey: 'c', population: 100_000, costs: { rent: 100, food: 60, transport: 20, other: 20 }, source },
  paths: [path('a', side(200, 300, 2), side(300, 700, 10))],
  mentors: [
    { id: 'both', titleKey: 'm', field: 'it', reasons: ['salary'], verified: true, isTest: true },
    { id: 'reason', titleKey: 'm', field: 'health', reasons: ['salary'], verified: true, isTest: true },
    { id: 'field', titleKey: 'm', field: 'it', reasons: ['jobs'], verified: true, isTest: true },
    { id: 'none', titleKey: 'm', field: 'health', reasons: ['jobs'], verified: true, isTest: true },
    { id: 'unverified', titleKey: 'm', field: 'it', reasons: ['salary'], verified: false, isTest: true },
  ],
  slots: ['both', 'reason', 'field', 'none', 'unverified'].map((mentorId) => ({
    id: `slot-${mentorId}`, mentorId, startsAt: '2026-12-20T12:00:00+05:00', minutes: 20,
  })),
};
