import { useState } from 'preact/hooks';
import { MainButton, TextButton } from '../components/Buttons';
import { shortDate, type T } from '../locales';

export type InfoId = 'privacy' | 'terms' | 'about';

/** Страницы внизу сайта и сколько в каждой разделов. Тексты лежат в переводах: privacy.1.title, privacy.1.text. */
export const INFO_PAGES: Record<InfoId, number> = { privacy: 7, terms: 5, about: 4 };

/** Меняем вместе с текстом политики или условий. */
const UPDATED = '2026-12-17';

const REPO = 'https://github.com/zhomarterkhainar-svg/tekser';

/** Общая почта команды. */
const EMAIL = 'tekserteam@gmail.com';

/** Конфиденциальность, условия и сведения о проекте. Пишем только то, что код делает на самом деле. */
export function Info({ id, t, onClose }: { id: InfoId; t: T; onClose: () => void }) {
  const sections = Array.from({ length: INFO_PAGES[id] }, (_, i) => i + 1);

  return (
    <>
      <h1 tabIndex={-1} class="text-[28px] font-bold leading-tight">
        {t(`${id}.title`)}
      </h1>
      {id !== 'about' && <p class="mt-2 text-[15px]">{t('info.updated', { date: shortDate(UPDATED) })}</p>}

      {sections.map((n) => (
        <section key={n} class="mt-6">
          <h2 class="text-[20px] font-bold leading-tight">{t(`${id}.${n}.title`)}</h2>
          <p class="mt-2">{t(`${id}.${n}.text`)}</p>
        </section>
      ))}

      {id === 'about' && (
        <a class="block py-3 underline underline-offset-4" href={REPO} target="_blank" rel="noopener noreferrer">
          {t('info.repo')}
        </a>
      )}
      <a class="mt-4 block py-3 underline underline-offset-4" href={`mailto:${EMAIL}`}>
        {t('info.ask', { email: EMAIL })}
      </a>
      <CopyEmail t={t} />
      <div class="mt-4">
        <MainButton onClick={onClose}>{t('info.close')}</MainButton>
      </div>
    </>
  );
}

/** На компьютере без почтовой программы ссылка на письмо не открывается, поэтому адрес можно скопировать. */
function CopyEmail({ t }: { t: T }) {
  const [status, setStatus] = useState<'copied' | 'copyFailed' | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setStatus('copied');
    } catch {
      setStatus('copyFailed');
    }
  }

  return (
    <>
      <TextButton onClick={copy}>{t('info.copy')}</TextButton>
      <p role="status" class="text-[15px] font-semibold">
        {status && t(`info.${status}`)}
      </p>
    </>
  );
}
