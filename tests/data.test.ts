import { describe, expect, it } from 'vitest';
import { dataset } from '../src/data';
import kk from '../src/locales/kk.json';
import ru from '../src/locales/ru.json';
import { analyze, askKeys } from '../src/logic';
import { INFO_PAGES } from '../src/pages/Info';
import type { FieldId, ReasonId, Verdict } from '../src/types';

// Record заставляет TypeScript проверить, что ни одно значение не забыто.
const reasons = Object.keys({
  growth: 1, jobs: 1, salary: 1, bigCity: 1, infrastructure: 1,
} satisfies Record<ReasonId, 1>) as ReasonId[];
const fields = Object.keys({ it: 1, health: 1, education: 1, engineering: 1 } satisfies Record<FieldId, 1>) as FieldId[];
const verdicts = Object.keys({
  homeStronger: 1, close: 1, cityStronger: 1, askPerson: 1, noData: 1,
} satisfies Record<Verdict, 1>);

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
      dataset.contact.nameKey,
      dataset.contact.addressKey,
      ...reasons.flatMap((r) => [`reason.${r}`, ...askKeys(r)]),
      ...fields.map((f) => `field.${f}`),
      ...verdicts.map((v) => `verdict.${v}`),
      ...Object.entries(INFO_PAGES).flatMap(([id, count]) => [
        `footer.${id}`,
        `${id}.title`,
        ...Array.from({ length: count }, (_, i) => [`${id}.${i + 1}.title`, `${id}.${i + 1}.text`]).flat(),
      ]),
    ];
    expect(needed.filter((key) => !(key in ru))).toEqual([]);
  });
});

describe('данные', () => {
  it('значения и ссылки корректны', () => {
    expect(dataset.paths.filter((p) => !fields.includes(p.field))).toEqual([]);
    expect(dataset.contact.phone.replace(/[^+\d]/g, '')).toMatch(/^\+7\d{10}$/);
  });

  it('реальные данные всегда со ссылкой на источник', () => {
    const sources = [dataset.home.source, dataset.city.source, dataset.contact.source, ...dataset.paths.map((p) => p.source)];
    expect(sources.filter((s) => !s.isTest && !s.url)).toEqual([]);
  });

  it('любой ответ доводит до трёх профессий и трёх разных вопросов', () => {
    for (const reason of reasons) {
      expect(new Set(askKeys(reason)).size).toBe(3);
      for (const field of fields) {
        expect(analyze({ reason, field, housing: 'rent' }, dataset).paths, `${reason}/${field}`).toHaveLength(3);
      }
    }
  });
});
