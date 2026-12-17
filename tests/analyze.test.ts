import { describe, expect, it } from 'vitest';
import { checkReason, compareOwn, comparePath, fieldSalary, monthlyRent, relativeGap } from '../src/logic/analyze';
import { dataset } from '../src/data';
import { analyze } from '../src/logic';
import { answers, data, path, side } from './fixture';

describe('аренда', () => {
  it('вдвоём аренда делится пополам', () => {
    expect(monthlyRent(data.home, 'rent')).toBe(100);
    expect(monthlyRent(data.home, 'shared')).toBe(50);
  });
});

describe('relativeGap', () => {
  it('не делит на ноль', () => expect(relativeGap(0, 0)).toBe(0));
  it('сохраняет направление при отрицательных остатках', () => {
    expect(relativeGap(-100, -50)).toBe(0.5);
    expect(relativeGap(50, -50)).toBe(-2);
  });
});

describe('checkReason', () => {
  it('зарплата: сравнивает остаток после аренды, а не саму зарплату', () => {
    // В Семее 200 - 100, в Астане 300 - 200: зарплаты разные, остаток одинаковый.
    expect(checkReason('salary', answers, data)).toMatchObject({ home: 100, city: 100, verdict: 'close' });
  });

  it('ответ о жилье меняет вывод', () => {
    // Вдвоём: в Семее 200 - 50, в Астане 300 - 100.
    const check = checkReason('salary', { ...answers, housing: 'shared' }, data);
    expect(check).toMatchObject({ home: 150, city: 200, verdict: 'cityStronger' });
  });

  it('работа: считает вакансии на 10 000 жителей', () => {
    expect(checkReason('jobs', answers, data)).toMatchObject({ home: 2, city: 1, verdict: 'homeStronger' });
  });

  it('честно отправляет к человеку, если цифрами не проверить', () => {
    expect(checkReason('growth', answers, data).verdict).toBe('askPerson');
    expect(checkReason('bigCity', answers, data).verdict).toBe('askPerson');
    expect(checkReason('infrastructure', answers, data).verdict).toBe('askPerson');
  });

  it('не делает вывод по односторонним данным', () => {
    const oneSided = { ...data, paths: [path('a', null, side(300, 10))] };
    expect(checkReason('salary', answers, oneSided)).toMatchObject({ verdict: 'noData', gap: null });
  });

  it('без зарплаты сравнивает вакансии, но не деньги', () => {
    const noSalary = { ...data, paths: [path('a', side(null, 2), side(300, 10))] };
    expect(checkReason('salary', answers, noSalary)).toMatchObject({ verdict: 'noData', home: null });
    expect(checkReason('jobs', answers, noSalary)).toMatchObject({ home: 2, city: 1 });
    expect(analyze(answers, noSalary).paths[0]).toMatchObject({ homeLeft: null, cityLeft: 100 });
  });
});

describe('comparePath', () => {
  it('называет город, где после аренды остаётся больше', () => {
    // Программист, один: 60 000 и 408 000. На пилоте студент прочитал это наоборот.
    expect(comparePath(60_000, 408_000)).toBe('cityStronger');
    expect(comparePath(150_000, 70_000)).toBe('homeStronger');
    expect(comparePath(250_000, 270_000)).toBe('close');
    expect(comparePath(20_000, -12_000)).toBe('homeStronger');
  });

  it('без зарплаты в одном из городов вывода нет', () => {
    expect(comparePath(null, 135_000)).toBe('noData');
    expect(comparePath(135_000, null)).toBe('noData');
  });
});

describe('analyze', () => {
  it('находит самый слабый довод за переезд', () => {
    // jobs: -0,5; salary: 0.
    const result = analyze(answers, data);
    expect(result.main.reason).toBe('salary');
    expect(result.weakest?.reason).toBe('jobs');
  });

  it('показывает путь с неполными данными без выдуманных чисел', () => {
    const partial = { ...data, paths: [path('a', null, side(300, 10))] };
    const result = analyze(answers, partial);
    expect(result.paths[0]).toMatchObject({ homeLeft: null, cityLeft: 100 });
    expect(result.weakest).toBeNull();
  });
});

describe('свои цифры студента', () => {
  it('считает остаток после аренды и вывод по правилу 15%', () => {
    expect(compareOwn({ salary: 300, rent: 100 }, { salary: 500, rent: 200 })).toMatchObject({
      home: 200, city: 300, verdict: 'cityStronger',
    });
    expect(compareOwn({ salary: 300, rent: 100 }, { salary: 400, rent: 210 })).toMatchObject({
      home: 200, city: 190, verdict: 'close',
    });
  });

  it('аренда больше зарплаты: честный минус, без деления на ноль', () => {
    expect(compareOwn({ salary: 100, rent: 150 }, { salary: 0, rent: 0 })).toMatchObject({
      home: -50, city: 0, verdict: 'cityStronger',
    });
    expect(compareOwn({ salary: 0, rent: 0 }, { salary: 0, rent: 0 }).verdict).toBe('close');
  });

  it('средняя зарплата сферы только по профессиям с зарплатой в обоих городах', () => {
    const onlyCity = path('b', side(null, 1), side(900_000, 5));
    const paths = [path('a', side(200_000, 2), side(400_000, 4)), onlyCity, path('c', side(301_000, 3), side(500_000, 4))];
    expect(fieldSalary(paths, 'home')).toBe(251_000);
    expect(fieldSalary(paths, 'city')).toBe(450_000);
    expect(fieldSalary([onlyCity], 'city')).toBeNull();
  });

  it('на настоящих данных остаток внизу экрана тот же, что вверху', () => {
    for (const field of ['it', 'health', 'education', 'engineering'] as const) {
      const { main, paths } = analyze({ reason: 'salary', field, housing: 'rent' }, dataset);
      const list = paths.map((p) => p.path);
      // Внизу зарплата округлена до тысяч, поэтому разница до 500 ₸.
      expect(Math.abs(fieldSalary(list, 'home')! - dataset.home.rent - main.home!), field).toBeLessThanOrEqual(500);
      expect(Math.abs(fieldSalary(list, 'city')! - dataset.city.rent - main.city!), field).toBeLessThanOrEqual(500);
    }
  });
});
