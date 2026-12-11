import { describe, expect, it } from 'vitest';
import { checkReason, monthlyCosts, relativeGap } from '../src/logic/analyze';
import { analyze } from '../src/logic';
import { answers, data, path, side } from './fixture';

describe('расходы', () => {
  it('вдвоём аренда делится пополам', () => {
    expect(monthlyCosts(data.home.costs, 'rent')).toBe(100);
    expect(monthlyCosts(data.home.costs, 'shared')).toBe(75);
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
  it('зарплата: сравнивает остаток после расходов, а не саму зарплату', () => {
    // В Семее 200 - 100, в Астане 300 - 200: зарплаты разные, остаток одинаковый.
    expect(checkReason('salary', answers, data)).toMatchObject({ home: 100, city: 100, verdict: 'close' });
  });

  it('ответ о жилье меняет вывод', () => {
    // Вдвоём: в Семее 200 - 75, в Астане 300 - 150.
    const check = checkReason('salary', { ...answers, housing: 'shared' }, data);
    expect(check).toMatchObject({ home: 125, city: 150, verdict: 'cityStronger' });
  });

  it('рост: берёт зарплату опытного специалиста', () => {
    expect(checkReason('growth', answers, data)).toMatchObject({ home: 200, city: 500, verdict: 'cityStronger' });
  });

  it('работа: считает вакансии на 10 000 жителей', () => {
    expect(checkReason('jobs', answers, data)).toMatchObject({ home: 2, city: 1, verdict: 'homeStronger' });
  });

  it('честно отправляет к человеку, если цифрами не проверить', () => {
    expect(checkReason('bigCity', answers, data).verdict).toBe('askPerson');
    expect(checkReason('infrastructure', answers, data).verdict).toBe('askPerson');
  });

  it('не делает вывод по односторонним данным', () => {
    const oneSided = { ...data, paths: [path('a', null, side(300, 700, 10))] };
    expect(checkReason('salary', answers, oneSided)).toMatchObject({ verdict: 'noData', gap: null });
  });
});

describe('analyze', () => {
  it('находит самый слабый довод за переезд', () => {
    // jobs: -0,5; salary: 0; growth: +0,6.
    const result = analyze({ ...answers, reason: 'growth' }, data);
    expect(result.main.reason).toBe('growth');
    expect(result.weakest?.reason).toBe('jobs');
  });

  it('показывает путь с неполными данными без выдуманных чисел', () => {
    const partial = { ...data, paths: [path('a', null, side(300, 700, 10))] };
    const result = analyze(answers, partial);
    expect(result.paths[0]).toMatchObject({ homeLeft: null, cityLeft: 100 });
    expect(result.weakest).toBeNull();
  });
});
