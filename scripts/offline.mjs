// Падает, если сайт не сохранится целиком: без интернета он тогда не откроется.
import { readdirSync, readFileSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const sw = readFileSync(new URL('sw.js', dist), 'utf8');
const list = JSON.parse(sw.match(/const FILES = (\[.*\]);/)[1]);
const assets = readdirSync(new URL('assets/', dist)).map((name) => `/assets/${name}`);
const needed = ['/', '/manifest.webmanifest', '/icon-192.png', '/semey-bridge-720.webp', ...assets];
const missing = needed.filter((url) => !list.includes(url));

console.log(`Без интернета: ${list.length} файлов сохраняются в телефоне`);
if (missing.length > 0 || sw.includes('__VERSION__')) {
  console.error('Не сохраняются:', missing.join(', ') || 'версия не подставлена');
  process.exit(1);
}
