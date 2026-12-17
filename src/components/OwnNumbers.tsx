import { useState } from 'preact/hooks';
import { about, thousands, type T } from '../locales';
import { compareOwn } from '../logic';
import { CityName, type Tone } from './City';

type Key = 'homeSalary' | 'homeRent' | 'citySalary' | 'cityRent';
type Values = Record<Key, string>;

interface OwnNumbersProps {
  /** Подставляем наши цифры, студент меняет только то, что знает лучше. */
  start: Record<Key, number | null>;
  homeName: string;
  cityName: string;
  t: T;
}

/** Только цифры, без пробелов. Пусто или не число: null, вывода не будет. */
function parse(value: string): number | null {
  const n = Number(value.replace(/\s/g, ''));
  return value.trim() === '' || !Number.isFinite(n) || n < 0 || n > 100_000_000 ? null : n;
}

/** 338000 → «338 000»: так сумму легче прочитать на телефоне. */
function spaced(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/**
 * Свои цифры: зарплата, которую предложили, и аренда, которую нашёл.
 * Только числа, без свободного текста. Ничего не сохраняем и не отправляем.
 */
export function OwnNumbers({ start, homeName, cityName, t }: OwnNumbersProps) {
  const [values, setValues] = useState<Values>(() => {
    const text = (n: number | null) => (n === null ? '' : spaced(n));
    return {
      homeSalary: text(start.homeSalary),
      homeRent: text(start.homeRent),
      citySalary: text(start.citySalary),
      cityRent: text(start.cityRent),
    };
  });

  const n = (key: Key) => parse(values[key]);
  const numbers = (['homeSalary', 'homeRent', 'citySalary', 'cityRent'] as Key[]).map(n);
  // «250» вместо «250 000»: вывод по такой сумме был бы ложным. Ноль оставляем: жильё бывает бесплатным.
  const tooSmall = numbers.some((value) => value !== null && value > 0 && value < 1000);
  const ready = !tooSmall && numbers.every((value) => value !== null);
  const result = ready
    ? compareOwn({ salary: n('homeSalary')!, rent: n('homeRent')! }, { salary: n('citySalary')!, rent: n('cityRent')! })
    : null;

  function field(key: Key, label: string) {
    return (
      <label class="mt-2 block">
        <span class="text-[15px]">{label}</span>
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9 ]*"
          autoComplete="off"
          maxLength={11}
          class="mt-1 block min-h-[48px] w-full rounded-lg border border-line px-3 text-[17px] tabular-nums"
          value={values[key]}
          onInput={(e) => {
            // Оставляем только цифры и пробелы: свободного текста в поле не будет.
            const value = (e.target as HTMLInputElement).value.replace(/[^\d ]/g, '');
            setValues((old) => ({ ...old, [key]: value }));
          }}
          onBlur={() => {
            // Пробелы по разрядам ставим, когда поле отпустили: при вводе курсор не прыгает.
            const value = parse(values[key]);
            if (value !== null) setValues((old) => ({ ...old, [key]: spaced(value) }));
          }}
        />
      </label>
    );
  }

  function side(tone: Tone, name: string) {
    return (
      <div>
        <CityName name={name} tone={tone} />
        {field(`${tone}Salary` as Key, t('own.salary'))}
        {field(`${tone}Rent` as Key, t('own.rent'))}
      </div>
    );
  }

  const left = (value: number) => (value < 0 ? t('amount.short', { sum: thousands(value) }) : about(value));

  return (
    <section class="card mt-6 p-4">
      <h2 class="text-[20px] font-bold">{t('own.title')}</h2>
      <p class="mt-2 text-[15px]">{t('own.about')}</p>
      <div class="mt-2 grid grid-cols-2 gap-4">
        {side('home', homeName)}
        {side('city', cityName)}
      </div>
      <div class="mt-4 rounded-lg bg-mist p-3" aria-live="polite">
        {result ? (
          <>
            <p class="text-[15px]">{t('own.left')}</p>
            <p class="font-semibold tabular-nums">
              {homeName}: <span class="whitespace-nowrap">{left(result.home!)}</span>
            </p>
            <p class="font-semibold tabular-nums">
              {cityName}: <span class="whitespace-nowrap">{left(result.city!)}</span>
            </p>
            <p class="mt-1 font-bold">{t(`own.${result.verdict}`)}</p>
          </>
        ) : (
          <p class="text-[15px]">{t(tooSmall ? 'own.tooSmall' : 'own.fill')}</p>
        )}
      </div>
    </section>
  );
}
