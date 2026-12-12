import { Bridge } from '../components/Bridge';
import { MainButton, TextButton } from '../components/Buttons';
import { dataset } from '../data';
import { money, type T } from '../locales';
import { analyze } from '../logic';
import type { Answers, Lang, PathSide } from '../types';

interface CheckProps {
  answers: Answers;
  lang: Lang;
  t: T;
  onNext: () => void;
  onBack: () => void;
}

/** Проверка причины цифрами: мост, вердикт и три профессии. */
export function Check({ answers, lang, t, onNext, onBack }: CheckProps) {
  const { main, weakest, paths } = analyze(answers, dataset);
  // Вакансии считаются на 10 000 жителей, остальное в тенге.
  const format = (value: number) =>
    main.reason === 'jobs'
      ? new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(value)
      : money(value, lang);

  return (
    <>
      <p class="text-[15px]">{t('check.lead')}</p>
      <h1 tabIndex={-1} class="mt-2 text-[30px] font-bold leading-tight">
        {t(`reason.${main.reason}`)}
      </h1>

      <div class="mt-10">
        <Bridge
          gap={main.gap}
          homeLabel={t(dataset.home.nameKey)}
          cityLabel={t(dataset.city.nameKey)}
          description={t('check.bridge')}
        />
        <p class={`mt-4 font-semibold ${main.gap === null ? 'text-[24px] leading-snug' : 'text-[20px]'}`}>
          {t(`verdict.${main.verdict}`)}
        </p>
        {main.home !== null && main.city !== null && (
          <>
            <p class="mt-2 text-[15px]">{t(`check.basis.${main.reason}`)}</p>
            <p class="flex justify-between tabular-nums">
              <span>{format(main.home)}</span>
              <span>{format(main.city)}</span>
            </p>
          </>
        )}
      </div>

      <section class="mt-10">
        <h2 class="text-[20px] font-bold">{t('check.paths')}</h2>
        <p class="mt-2 text-[15px]">{t('check.costsNote')}</p>
        {dataset.home.source.isTest && <p class="mt-2 text-[15px] font-semibold">{t('app.testData')}</p>}

        <ul class="mt-4 border-t border-ice">
          {paths.map(({ path, homeLeft, cityLeft }) => (
            <li key={path.id} class="border-b border-ice py-3">
              <table class="w-full text-[15px] tabular-nums">
                <caption class="mb-2 text-left text-[17px] font-semibold">{t(path.titleKey)}</caption>
                <thead>
                  <tr>
                    <td />
                    <th scope="col" class="text-right font-normal">{t('check.salary')}</th>
                    <th scope="col" class="text-right font-normal">{t('check.left')}</th>
                  </tr>
                </thead>
                <tbody>
                  <Side name={t(dataset.home.nameKey)} side={path.home} left={homeLeft} lang={lang} t={t} />
                  <Side name={t(dataset.city.nameKey)} side={path.city} left={cityLeft} lang={lang} t={t} />
                </tbody>
              </table>
            </li>
          ))}
        </ul>
      </section>

      {weakest && weakest.reason !== answers.reason && (
        <p class="mt-10">{t('check.weakest', { reason: t(`reason.${weakest.reason}`) })}</p>
      )}

      <div class="mt-10">
        <MainButton onClick={onNext}>{t('check.ask')}</MainButton>
        <div class="mt-2">
          <TextButton onClick={onBack}>{t('common.back')}</TextButton>
        </div>
      </div>
    </>
  );
}

interface SideProps {
  name: string;
  side: PathSide | null;
  left: number | null;
  lang: Lang;
  t: T;
}

/** Строка одного города. Если данных нет, так и пишем. */
function Side({ name, side, left, lang, t }: SideProps) {
  return (
    <tr>
      <th scope="row" class="text-left font-normal">{name}</th>
      {side && left !== null ? (
        <>
          <td class="whitespace-nowrap text-right">{money(side.salaryStart, lang)}</td>
          <td class="whitespace-nowrap text-right font-semibold">{money(left, lang)}</td>
        </>
      ) : (
        <td colSpan={2} class="text-right">{t('check.noPath')}</td>
      )}
    </tr>
  );
}
