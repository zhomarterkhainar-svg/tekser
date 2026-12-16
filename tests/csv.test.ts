import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dataset } from '../src/data';

// Каждая зарплата и каждое число вакансий на сайте пересчитываются из списка объявлений со ссылками.
// Так любую цифру можно проверить руками: открыть строку в CSV и ссылку на объявление.

type Row = { city: string; path: string; salary: string; counted: boolean; site: string };

const rows: Row[] = readFileSync(new URL('../docs/vacancies-2026-12-13.csv', import.meta.url), 'utf8')
  .replace(/^﻿/, '')
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => {
    const [city, path, , salary, counted, site] = line.split(';');
    return { city: city!, path: path!, salary: salary!, counted: counted === 'да', site: site! };
  });

const digits = (text: string) => Number(text.replace(/\D/g, ''));

/** «170 000 – 250 000 ₸» → середина вилки, «от 200 000 ₸» и «до 200 000 ₸» → сама цифра. */
function amount(text: string): number {
  const [from, to] = text.split(/[–-]/);
  return to !== undefined && /\d/.test(from!) && /\d/.test(to) ? (digits(from!) + digits(to)) / 2 : digits(text);
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

const CITY = { home: 'Семей', city: 'Астана' } as const;

describe('данные сайта совпадают со списком объявлений', () => {
  for (const path of dataset.paths) {
    for (const side of ['home', 'city'] as const) {
      it(`${path.id}, ${CITY[side]}`, () => {
        const mine = rows.filter((r) => r.city === CITY[side] && r.path === path.id);
        const salaries = mine.filter((r) => r.counted).map((r) => amount(r.salary));
        // Меньше трёх зарплат не показываем. Остальное округляем до тысячи, как на сайте.
        const expected = salaries.length < 3 ? null : Math.round(median(salaries) / 1000) * 1000;

        expect(path[side]?.salary).toBe(expected);
        // Число вакансий только с poiskraboty.kz: по Kaspi список для Астаны неполный.
        expect(path[side]?.vacancies).toBe(mine.filter((r) => r.site === 'poiskraboty.kz').length);
      });
    }
  }
});
