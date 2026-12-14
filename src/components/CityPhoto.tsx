import type { T } from '../locales';

const PAGE =
  'https://commons.wikimedia.org/wiki/File:%D0%9C%D0%BE%D1%81%D1%82_%D1%87%D0%B5%D1%80%D0%B5%D0%B7_%D1%80%D0%B5%D0%BA%D1%83_%D0%98%D1%80%D1%82%D1%8B%D1%88_-_panoramio.jpg';

/** Настоящее фото Семея. Телефон загружает маленький файл (17 КБ), широкий экран большой. */
export function CityPhoto({ t }: { t: T }) {
  return (
    <img
      class="h-[120px] w-full object-cover sm:h-[260px]"
      src="/semey-bridge-720.webp"
      srcset="/semey-bridge-720.webp 720w, /semey-bridge-1600.webp 1600w"
      sizes="(max-width: 639px) 360px, 100vw"
      alt={t('photo.bridge')}
    />
  );
}

/** Лицензия CC BY требует назвать автора и сказать, что кадр обрезан. */
export function PhotoCredit({ t }: { t: T }) {
  return (
    <a class="mt-6 block text-[15px] underline underline-offset-4" href={PAGE} target="_blank" rel="noopener noreferrer">
      {t('photo.bridge')}. {t('photo.credit')}
    </a>
  );
}
