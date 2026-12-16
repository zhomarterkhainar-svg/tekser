// Сохраняет сайт в телефоне при первом заходе. Дальше он открывается без интернета.
// Список файлов и версию подставляет сборка (offline в vite.config.ts), руками не правим.
const CACHE = 'tekser-__VERSION__';
const FILES = __FILES__;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
});

// Новая версия сайта: удаляем старые копии, чтобы не занимать память телефона.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  // Жалоба идёт только через сеть: её нельзя отправить из памяти.
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  // Сначала из памяти: на медленном интернете страница открывается сразу.
  const key = request.mode === 'navigate' ? '/' : request;
  // ignoreVary: сервер может ответить «Vary: Origin», а скрипты страницы просят с Origin.
  event.respondWith(caches.match(key, { ignoreVary: true }).then((saved) => saved || fetch(request)));
});
