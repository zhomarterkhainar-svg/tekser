import { describe, expect, it } from 'vitest';
import { dataset } from '../src/data';
import kk from '../src/locales/kk.json';
import ru from '../src/locales/ru.json';
import { analyze, matchMentors, questionKeys } from '../src/logic';
import type { FieldId, MatchReason, ReasonId, Verdict } from '../src/types';

// Record заставляет TypeScript проверить, что ни одно значение не забыто.
const reasons = Object.keys({
  growth: 1, jobs: 1, salary: 1, bigCity: 1, infrastructure: 1,
} satisfies Record<ReasonId, 1>) as ReasonId[];
const fields = Object.keys({ it: 1, health: 1, education: 1, engineering: 1 } satisfies Record<FieldId, 1>) as FieldId[];
const verdicts = Object.keys({
  homeStronger: 1, close: 1, cityStronger: 1, askPerson: 1, noData: 1,
} satisfies Record<Verdict, 1>);
const matchReasons = Object.keys({ sameReason: 1, sameField: 1 } satisfies Record<MatchReason, 1>);

describe('словари', () => {
  it('одинаковые ключи в kk и ru, без пустых строк', () => {
    expect(Object.keys(kk)).toEqual(Object.keys(ru));
    expect([...Object.values(kk), ...Object.values(ru)].filter((text) => !text.trim())).toEqual([]);
  });

  it('есть перевод для каждого ключа из данных и логики', () => {
    const needed = [
      dataset.home.nameKey,
      dataset.city.nameKey,
      ...dataset.paths.map((p) => p.titleKey),
      ...dataset.mentors.map((m) => m.titleKey),
      ...reasons.flatMap((r) => [`reason.${r}`, ...questionKeys(r)]),
      ...fields.map((f) => `field.${f}`),
      ...verdicts.map((v) => `verdict.${v}`),
      ...matchReasons.map((m) => `match.${m}`),
    ];
    expect(needed.filter((key) => !(key in ru))).toEqual([]);
  });
});

describe('данные', () => {
  it('значения и ссылки корректны', () => {
    const mentorIds = dataset.mentors.map((m) => m.id);
    expect(dataset.paths.filter((p) => !fields.includes(p.field))).toEqual([]);
    expect(dataset.mentors.filter((m) => !fields.includes(m.field))).toEqual([]);
    expect(dataset.mentors.flatMap((m) => m.reasons).filter((r) => !reasons.includes(r))).toEqual([]);
    expect(dataset.slots.filter((s) => !mentorIds.includes(s.mentorId))).toEqual([]);
    expect(dataset.slots.filter((s) => Number.isNaN(Date.parse(s.startsAt)))).toEqual([]);
  });

  it('реальные данные всегда со ссылкой на источник', () => {
    const sources = [dataset.home.source, dataset.city.source, ...dataset.paths.map((p) => p.source)];
    expect(sources.filter((s) => !s.isTest && !s.url)).toEqual([]);
  });

  // Жюри открывает сайт до 15 декабря, 17:00, финал 19 декабря в 10:00.
  it.each(['2026-12-15T17:00:00+05:00', '2026-12-19T10:00:00+05:00'])(
    'на %s любой ответ доводит до записи',
    (now) => {
      for (const reason of reasons) {
        for (const field of fields) {
          const answers = { reason, field, homeHousing: 'family' } as const;
          expect(analyze(answers, dataset).paths).toHaveLength(3);
          expect(matchMentors(answers, dataset, new Date(now)).length, `${reason}/${field}`).toBeGreaterThan(0);
        }
      }
    },
  );
});
