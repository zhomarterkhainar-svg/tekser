import { useEffect, useState } from 'preact/hooks';
import kk from './locales/kk.json';
import ru from './locales/ru.json';
import type { Lang } from './types';

const dictionaries = { kk, ru };

// Заглушка каркаса. Экраны сценария собирает фронтенд в src/pages.
export function App() {
  const [lang, setLang] = useState<Lang>('ru');
  const t = dictionaries[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <main class="mx-auto max-w-md p-4">
      <button
        type="button"
        class="min-h-[44px] rounded border px-4"
        onClick={() => setLang(lang === 'ru' ? 'kk' : 'ru')}
      >
        {t['app.switchLang']}
      </button>
      <h1 class="mt-6 text-2xl font-bold">{t['app.title']}</h1>
      <p class="mt-2">{t['app.tagline']}</p>
      <p class="mt-4 text-sm">{t['app.testData']}</p>
    </main>
  );
}
