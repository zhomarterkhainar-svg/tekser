import { shortDate, type T } from '../locales';
import type { Source } from '../types';

interface SourceNoteProps {
  sources: Source[];
  t: T;
}

/** Откуда цифры. Если среди них есть тестовые, честно пишем только это. */
export function SourceNote({ sources, t }: SourceNoteProps) {
  if (sources.some((source) => source.isTest)) {
    return <p class="text-[15px] font-semibold">{t('app.testData')}</p>;
  }
  // Один источник может стоять у нескольких профессий: показываем его один раз.
  const unique = sources.filter((source, i) => sources.findIndex((s) => s.label === source.label) === i);
  return (
    <ul class="text-[15px]">
      {unique.map((source) => {
        const text = t('source.real', { label: source.label, date: shortDate(source.date) });
        return (
          <li key={source.label}>
            {source.url ? (
              <a class="block py-3 underline underline-offset-4" href={source.url} target="_blank" rel="noopener noreferrer">
                {text}
              </a>
            ) : (
              text
            )}
          </li>
        );
      })}
    </ul>
  );
}
