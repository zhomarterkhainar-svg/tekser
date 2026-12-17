import type { T } from '../locales';
import { INFO_PAGES, type InfoId } from '../pages/Info';
import { TextButton } from './Buttons';
import { Install } from './Install';

/** Низ сайта на каждом экране: кто сделал и ссылки на документы. */
export function Footer({ t, onOpen }: { t: T; onOpen: (id: InfoId) => void }) {
  return (
    <footer class="on-home bg-ink text-[15px] text-white">
      <div class="mx-auto max-w-[480px] px-4 py-6">
        <p>{t('footer.note')}</p>
        <nav class="mt-2 flex flex-wrap gap-x-6">
          {(Object.keys(INFO_PAGES) as InfoId[]).map((id) => (
            <TextButton key={id} onClick={() => onOpen(id)}>
              {t(`footer.${id}`)}
            </TextButton>
          ))}
        </nav>
        <Install t={t} />
      </div>
    </footer>
  );
}
