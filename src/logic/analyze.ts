import type {
  Analysis,
  Answers,
  CareerPath,
  Dataset,
  Housing,
  LivingCosts,
  PathSide,
  ReasonCheck,
  ReasonId,
  Verdict,
} from '../types';

/** Разницу меньше 15% считаем несущественной: данные не настолько точные. */
export const CLOSE_GAP = 0.15;

/** Причины, которые можно проверить цифрами. Остальные проверяет разговор. */
const MEASURABLE: ReasonId[] = ['growth', 'jobs', 'salary'];

export function monthlyCosts(costs: LivingCosts, housing: Housing): number {
  const rent = housing === 'shared' ? costs.rent / 2 : costs.rent;
  return rent + costs.food + costs.transport + costs.other;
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

export function checkReason(reason: ReasonId, answers: Answers, data: Dataset): ReasonCheck {
  if (!MEASURABLE.includes(reason)) {
    return { reason, verdict: 'askPerson', home: null, city: null, gap: null };
  }

  // Сравниваем только пути, по которым есть данные с обеих сторон.
  const paths = data.paths.filter(
    (p): p is FullPath => p.field === answers.field && p.home !== null && p.city !== null,
  );
  if (paths.length === 0) {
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
    // salary: что остаётся в начале карьеры, growth: что остаётся через 5 лет.
    const key = reason === 'salary' ? 'salaryStart' : 'salaryExperienced';
    home = average(paths.map((p) => p.home[key])) - monthlyCosts(data.home.costs, answers.housing);
    city = average(paths.map((p) => p.city[key])) - monthlyCosts(data.city.costs, answers.housing);
  }

  const gap = relativeGap(home, city);
  return { reason, verdict: verdictFor(gap), home, city, gap };
}

export function analyze(answers: Answers, data: Dataset): Analysis {
  const homeCosts = monthlyCosts(data.home.costs, answers.housing);
  const cityCosts = monthlyCosts(data.city.costs, answers.housing);

  const measured = MEASURABLE.map((reason) => checkReason(reason, answers, data))
    .filter((check) => check.gap !== null)
    .sort((a, b) => a.gap! - b.gap!);

  return {
    paths: data.paths
      .filter((path) => path.field === answers.field)
      .map((path) => ({
        path,
        homeLeft: path.home && path.home.salaryStart - homeCosts,
        cityLeft: path.city && path.city.salaryStart - cityCosts,
      })),
    main: checkReason(answers.reason, answers, data),
    weakest: measured[0] ?? null,
  };
}
