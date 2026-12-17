import { useState } from 'preact/hooks';
import type { T } from '../locales';

/** Событие Chrome на Android и компьютере: сайт можно установить. В типах TypeScript его нет. */
type InstallEvent = Event & { prompt: () => Promise<unknown> };

let installEvent: InstallEvent | null = null;

// Браузер присылает событие один раз при загрузке, поэтому слушаем сразу, а не после нажатия.
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installEvent = event as InstallEvent;
});

/** Кнопка установки. Если браузер не умеет ставить сам (например, Safari на iPhone), показываем, что нажать. */
export function Install({ t }: { t: T }) {
  const [hint, setHint] = useState(false);

  // Сайт уже открыт как приложение: предлагать установку незачем.
  if (window.matchMedia('(display-mode: standalone)').matches) return null;

  function install() {
    if (!installEvent) {
      setHint(true);
      return;
    }
    // Одно событие можно использовать один раз. Если окно не открылось, показываем подсказку.
    installEvent.prompt().catch(() => setHint(true));
    installEvent = null;
  }

  return (
    <div class="mt-4">
      <button
        type="button"
        class="press min-h-[48px] w-full rounded-xl border border-white px-4 text-[17px] font-semibold"
        onClick={install}
      >
        {t('install.button')}
      </button>
      <div role="status">
        {hint && (
          <>
            <p class="mt-3">{t('install.iphone')}</p>
            <p class="mt-2">{t('install.android')}</p>
          </>
        )}
      </div>
    </div>
  );
}
