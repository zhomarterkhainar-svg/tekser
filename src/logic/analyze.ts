import type {
  Analysis,
  Answers,
  CareerPath,
  Dataset,
  Housing,
  PathSide,
  Place,
  ReasonCheck,
  ReasonId,
  Verdict,
} from '../types';

/** Разницу меньше 15% считаем несущественной: данные не настолько точные. */
export const CLOSE_GAP = 0.15;

/**
 * Причины, которые можно проверить цифрами. Остальные проверяет разговор.
 * Роста здесь нет: открытых данных о зарплате через несколько лет в Семее мы не нашли.
 */
const MEASURABLE: ReasonId[] = ['jobs', 'salary'];

export function monthlyRent(place: Place, housing: Housing): number {
  return housing === 'shared' ? place.rent / 2 : place.rent;
}

/** null, если зарплата неизвестна: придумывать остаток нельзя. */
function leftAfterRent(side: PathSide | null, rent: number): number | null {
  return side === null || side.salary === null ? null : side.salary - rent;
}

/** Разница относительно большего из значений. Работает и для отрицательных остатков. */
export function relativeGap(home: number, city: number): number {
  const scale = Math.max(Math.abs(home), Math.abs(city));
  return scale === 0 ? 0 : (city - home) / scale;
}

function verdictFor(gap: number): Verdict {
  if (gap > CLOSE_GAP) return 'cityStronger';
  if (gap < -CLOSE_GAP) return 'homeStronger';
  return 'close';
}

const average = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

type FullPath = CareerPath & { home: PathSide; city: PathSide };
type PaidPath = FullPath & { home: { salary: number }; city: { salary: number } };

export function checkReason(reason: ReasonId, answers: Answers, data: Dataset): ReasonCheck {
  if (!MEASURABLE.includes(reason)) {
    return { reason, verdict: 'askPerson', home: null, city: null, gap: null };
  }

  // Сравниваем только пути, по которым есть данные с обеих сторон.
  const paths = data.paths.filter(
    (p): p is FullPath => p.field === answers.field && p.home !== null && p.city !== null,
  );
  const paid = paths.filter((p): p is PaidPath => p.home.salary !== null && p.city.salary !== null);
  if ((reason === 'jobs' ? paths : paid).length === 0) {
    return { reason, verdict: 'noData', home: null, city: null, gap: null };
  }

  let home: number;
  let city: number;
  if (reason === 'jobs') {
    // На 10 000 жителей: иначе большой город выигрывает просто размером.
    const per10k = (total: number, population: number) => (total / population) * 10_000;
    home = per10k(paths.reduce((s, p) => s + p.home.vacancies, 0), data.home.population);
    city = per10k(paths.reduce((s, p) => s + p.city.vacancies, 0), data.city.population);
  } else {
    home = average(paid.map((p) => p.home.salary)) - monthlyRent(data.home, answers.housing);
    city = average(paid.map((p) => p.city.salary)) - monthlyRent(data.city, answers.housing);
  }

  const gap = relativeGap(home, city);
  return { reason, verdict: verdictFor(gap), home, city, gap };
}

/** Цифры, которые студент вписал сам: зарплата и аренда в одном городе. */
export interface OwnSide {
  salary: number;
  rent: number;
}

/**
 * Сравнение по своим цифрам студента, тем же правилом 15%, что и по нашим данным.
 * Считаем только в браузере: суммы никуда не уходят.
 */
export function compareOwn(home: OwnSide, city: OwnSide): ReasonCheck {
  const homeLeft = home.salary - home.rent;
  const cityLeft = city.salary - city.rent;
  const gap = relativeGap(homeLeft, cityLeft);
  return { reason: 'salary', verdict: verdictFor(gap), home: homeLeft, city: cityLeft, gap };
}

/** Вывод для одной профессии: где после аренды остаётся больше. Нет зарплаты в одном из городов: noData. */
export function comparePath(homeLeft: number | null, cityLeft: number | null): Verdict {
  return homeLeft === null || cityLeft === null ? 'noData' : verdictFor(relativeGap(homeLeft, cityLeft));
}

/**
 * Средняя зарплата по профессиям, где она известна в обоих городах, как в checkReason:
 * иначе на одном экране были бы две разные суммы. null, если таких профессий нет.
 */
export function fieldSalary(paths: CareerPath[], place: 'home' | 'city'): number | null {
  const paid = paths.filter((p): p is PaidPath => p.home?.salary != null && p.city?.salary != null);
  const known = paid.map((p) => p[place].salary);
  return known.length === 0 ? null : Math.round(average(known) / 1000) * 1000;
}

export function analyze(answers: Answers, data: Dataset): Analysis {
  const homeRent = monthlyRent(data.home, answers.housing);
  const cityRent = monthlyRent(data.city, answers.housing);

  const measured = MEASURABLE.map((reason) => checkReason(reason, answers, data))
    .filter((check) => check.gap !== null)
    .sort((a, b) => a.gap! - b.gap!);

  return {
    paths: data.paths
      .filter((path) => path.field === answers.field)
      .map((path) => ({
        path,
        homeLeft: leftAfterRent(path.home, homeRent),
        cityLeft: leftAfterRent(path.city, cityRent),
      })),
    main: checkReason(answers.reason, answers, data),
    weakest: measured[0] ?? null,
  };
}
