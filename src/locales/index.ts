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

/** 180000 → «180 000 ₸». Intl для ru пишет «KZT», поэтому знак ставим сами. */
export function money(value: number, lang: Lang): string {
  return `${new Intl.NumberFormat(lang, { maximumFractionDigits: 0 }).format(value)} ₸`;
}

/** Время встречи по Казахстану: UTC+5. Знак в названии зоны Etc/GMT обратный. */
export function meetingTime(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Etc/GMT-5',
  }).format(new Date(iso));
}
