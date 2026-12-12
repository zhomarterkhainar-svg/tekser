import type { Lang } from '../types';
import kk from './kk.json';
import ru from './ru.json';

const dictionaries: Record<Lang, Record<string, string>> = { kk, ru };

/** Возвращает текст по ключу. {name} в тексте заменяется значением из vars. */
export type T = (key: string, vars?: Record<string, string | number>) => string;

export function translator(lang: Lang): T {
  const dictionary = dictionaries[lang];
  return (key, vars = {}) =>
    (dictionary[key] ?? key).replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''));
}

// В части браузеров нет казахского формата: вместо месяца выходит «M12».
// Поэтому числа пишем по русским правилам (в казахском они такие же), а даты по-казахски собираем сами.
const KK_MONTHS = [
  'қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым',
  'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан',
];
const KK_DAYS = ['жексенбі', 'дүйсенбі', 'сейсенбі', 'сәрсенбі', 'бейсенбі', 'жұма', 'сенбі'];

export function number(value: number): string {
  return new Intl.NumberFormat('ru', { maximumFractionDigits: 1 }).format(value);
}

/** 180000 → «180 000 ₸». Intl для ru пишет «KZT», поэтому знак ставим сами. */
export function money(value: number): string {
  // Неразрывный пробел: знак тенге не уезжает на новую строку.
  return `${number(Math.round(value))} ₸`;
}

/** До тысяч и без знака: −67 400 → «67 000 ₸». Слова «не хватает» добавляет экран. */
export function thousands(value: number): string {
  return money(Math.round(Math.abs(value) / 1000) * 1000);
}

/** 47 380 → «≈ 47 000 ₸». Знак ≈ одинаков в обоих языках, поэтому не в переводе. */
export function about(value: number): string {
  return `≈ ${thousands(value)}`;
}

/** «2026-12-12» → «12.12.2026». */
export function shortDate(iso: string): string {
  return iso.split('-').reverse().join('.');
}

/** Время встречи по Казахстану: UTC+5. Знак в названии зоны Etc/GMT обратный. */
export function meetingTime(iso: string, lang: Lang): string {
  if (lang === 'kk') {
    // Сдвигаем на 5 часов и читаем как UTC: получается время Казахстана.
    const local = new Date(Date.parse(iso) + 5 * 60 * 60 * 1000);
    const clock = local.toISOString().slice(11, 16);
    return `${local.getUTCDate()} ${KK_MONTHS[local.getUTCMonth()]}, ${KK_DAYS[local.getUTCDay()]}, ${clock}`;
  }
  return new Intl.DateTimeFormat('ru', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Etc/GMT-5',
  }).format(new Date(iso));
}
