import { MainButton, TextButton } from '../components/Buttons';
import { CityName, TONE, type Tone } from '../components/City';
import { OwnNumbers } from '../components/OwnNumbers';
import { SourceNote } from '../components/SourceNote';
import { dataset } from '../data';
import { about, number, thousands, type T } from '../locales';
import { analyze, comparePath, fieldSalary, monthlyRent } from '../logic';
import type { Answers, PathSide, Verdict } from '../types';

const sides = (list: (PathSide | null)[]) => list.filter((side): side is PathSide => side !== null);

/** Вывод окрашен в цвет города, у которого лучше. Если такого нет, цвет тёмный. */
const VERDICT_BG: Record<Verdict, string> = {
  homeStronger: 'bg-home',
  cityStronger: 'bg-city',
  close: 'bg-ink',
  askPerson: 'bg-ink',
  noData: 'bg-ink',
};

interface CheckProps {
  answers: Answers;
  t: T;
  onNext: () => void;
  onBack: () => void;
}

/** Проверка причины цифрами: вывод, сравнение городов и три профессии. */
export function Check({ answers, t, onNext, onBack }: CheckProps) {
  const { main, paths } = analyze(answers, dataset);
  const homeName = t(dataset.home.nameKey);
  const cityName = t(dataset.city.nameKey);
  const sources = [dataset.home.source, dataset.city.source, ...paths.map((p) => p.path.source)];
  const askButton = <MainButton onClick={onNext}>{t('check.ask')}</MainButton>;

  return (
    <>
      <div class={`rounded-xl px-4 pb-6 pt-4 text-white ${VERDICT_BG[main.verdict]}`}>
        <p class="text-[15px]">{t('check.lead', { reason: t(`reason.${main.reason}`) })}</p>
        <h1 tabIndex={-1} class="mt-2 text-[32px] font-bold leading-tight">
          {t(`verdict.${main.verdict}`)}
        </h1>
      </div>

      {/* Рубрики: на первом тесте студенты не находили остаток после аренды. */}
      <nav class="mt-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          class="card press min-h-[48px] px-3 py-2 font-semibold"
          onClick={() => document.getElementById('paths')?.scrollIntoView()}
        >
          {t('check.navPaths')}
        </button>
        <button type="button" class="card press min-h-[48px] px-3 py-2 font-semibold" onClick={onNext}>
          {t('check.navContact')}
        </button>
      </nav>

      {main.verdict === 'askPerson' && (
        <>
          <p class="mt-4">{t('check.askExplain')}</p>
          <div class="mt-6">{askButton}</div>
        </>
      )}

      {main.home !== null && main.city !== null && (
        <section class="card mt-6 p-4">
          <h2 class="text-[15px]">{t(`check.basis.${main.reason}`)}</h2>
          <Bars
            rows={[
              { name: homeName, tone: 'home', value: main.home },
              { name: cityName, tone: 'city', value: main.city },
            ]}
            isMoney={main.reason !== 'jobs'}
            t={t}
          />
          <div class="mt-4">
            <SourceNote sources={sources} t={t} />
          </div>
        </section>
      )}

      <section id="paths" class="mt-6 scroll-mt-2 pt-2">
        <h2 class="text-[20px] font-bold">{t('check.paths')}</h2>
        <p class="mt-2 text-[15px]">{t('check.costsNote')}</p>
        <ul class="mt-4 space-y-4">
          {paths.map(({ path, homeLeft, cityLeft }) => {
            const max = Math.max(path.home?.salary ?? 0, path.city?.salary ?? 0);
            return (
              <li key={path.id} class="card p-4">
                <h3 class="font-semibold">{t(path.titleKey)}</h3>
                <PathVerdict homeLeft={homeLeft} cityLeft={cityLeft} homeName={homeName} cityName={cityName} t={t} />
                <div class="mt-2 grid grid-cols-2 gap-4">
                  <Side name={homeName} tone="home" side={path.home} left={homeLeft} max={max} t={t} />
                  <Side name={cityName} tone="city" side={path.city} left={cityLeft} max={max} t={t} />
                </div>
              </li>
            );
          })}
        </ul>
        {main.home === null && (
          <div class="mt-4">
            <SourceNote sources={sources} t={t} />
          </div>
        )}
      </section>

      {/* Жюри и студенты приходят со своими цифрами: любая профессия, своя аренда. */}
      <OwnNumbers
        start={{
          homeSalary: fieldSalary(sides(paths.map((p) => p.path.home))),
          homeRent: monthlyRent(dataset.home, answers.housing),
          citySalary: fieldSalary(sides(paths.map((p) => p.path.city))),
          cityRent: monthlyRent(dataset.city, answers.housing),
        }}
        homeName={homeName}
        cityName={cityName}
        t={t}
      />

      <div class="mt-8">
        {main.verdict !== 'askPerson' && askButton}
        <div class="mt-2">
          <TextButton onClick={onBack}>{t('common.back')}</TextButton>
        </div>
      </div>
    </>
  );
}

interface BarsProps {
  rows: { name: string; tone: Tone; value: number }[];
  isMoney: boolean;
  t: T;
}

/** Две полосы в одном масштабе: самая длинная во всю ширину. Минус полосы не получает, а если сравнивать нечего, полос нет совсем. */
function Bars({ rows, isMoney, t }: BarsProps) {
  const max = Math.max(0, ...rows.map((row) => row.value));

  return (
    <ul class="mt-4 space-y-4">
      {rows.map(({ name, tone, value }) => (
        <li key={tone}>
          <CityName name={name} tone={tone} />
          <p class="text-[32px] font-bold leading-tight tabular-nums">
            {!isMoney ? (
              number(value)
            ) : value < 0 ? (
              <Shortage sum={thousands(value)} t={t} />
            ) : (
              about(value)
            )}
          </p>
          {max > 0 && (
            <div class="mt-2 h-3 rounded-full bg-track" aria-hidden="true">
              {value > 0 && (
                <div class={`bar h-3 rounded-full ${TONE[tone].bg}`} style={{ width: `${(value / max) * 100}%` }} />
              )}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** «не хватает 67 000 ₸» по-русски и «67 000 ₸ жетпейді» по-казахски: слова мелко, сумма крупно. */
function Shortage({ sum, t }: { sum: string; t: T }) {
  // Вместо суммы ставим метку и режем по ней: так порядок слов задаёт перевод.
  const [before, after] = t('amount.short', { sum: '|' }).split('|').map((part) => part.trim());
  return (
    <>
      {before && <span class="text-[17px] font-semibold">{before} </span>}
      {sum}
      {after && <span class="text-[17px] font-semibold"> {after}</span>}
    </>
  );
}

interface PathVerdictProps {
  homeLeft: number | null;
  cityLeft: number | null;
  homeName: string;
  cityName: string;
  t: T;
}

/** Вывод словами над цифрами: на пилоте один студент прочитал их наоборот, другой принял зарплату Астаны за семейскую. */
function PathVerdict({ homeLeft, cityLeft, homeName, cityName, t }: PathVerdictProps) {
  if (homeLeft === null || cityLeft === null) {
    const missing = [homeLeft === null && homeName, cityLeft === null && cityName].filter(Boolean).join(', ');
    return <p class="mt-1 font-bold">{t('path.noCompare', { city: missing })}</p>;
  }
  if (homeLeft === cityLeft) return <p class="mt-1 font-bold">{t('path.same')}</p>;

  const verdict = comparePath(homeLeft, cityLeft);
  const color = verdict === 'homeStronger' ? TONE.home.text : verdict === 'cityStronger' ? TONE.city.text : '';
  const more = t(homeLeft > cityLeft ? 'path.homeMore' : 'path.cityMore', { sum: thousands(homeLeft - cityLeft) });
  return (
    <p class={`mt-1 font-bold ${color}`}>
      {verdict === 'close' && `${t('path.close')} `}
      {more}
    </p>
  );
}

interface SideProps {
  name: string;
  tone: Tone;
  side: PathSide | null;
  left: number | null;
  /** Большая из двух зарплат: полоса этого города во всю ширину. */
  max: number;
  t: T;
}

/** Один город в карточке профессии: зарплата и остаток после аренды, у каждой суммы своя подпись. */
function Side({ name, tone, side, left, max, t }: SideProps) {
  return (
    <div>
      <CityName name={name} tone={tone} />
      {side && side.salary !== null && left !== null ? (
        <>
          <p class="mt-1 text-[15px]">{t('check.salaryLabel')}</p>
          <p class="text-[22px] font-bold leading-tight tabular-nums">
            {about(side.salary)}
          </p>
          <div class="my-2 h-2 rounded-full bg-track" aria-hidden="true">
            <div class={`bar h-2 rounded-full ${TONE[tone].bg}`} style={{ width: `${(side.salary / max) * 100}%` }} />
          </div>
          <p class="text-[15px]">{t('check.leftLabel')}</p>
          <p class="mb-2 text-[20px] font-bold leading-tight tabular-nums">
            {left < 0 ? <Shortage sum={thousands(left)} t={t} /> : about(left)}
          </p>
        </>
      ) : (
        <p class="text-[15px]">{t('check.noPath')}</p>
      )}
      {side && <p class="text-[15px] tabular-nums">{t('check.vacancies', { n: side.vacancies })}</p>}
    </div>
  );
}
