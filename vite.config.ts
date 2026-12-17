import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import preact from '@preact/preset-vite';
import { defineConfig, type Plugin } from 'vitest/config';

/** Все файлы сборки. Телефон сохранит их при первом заходе, кроме sw.js и картинки для превью ссылки. */
function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}

/**
 * Пишет dist/sw.js по шаблону scripts/sw-template.js.
 * Версия зависит от содержимого файлов: новая сборка заменит старую копию в телефоне.
 */
function offline(): Plugin {
  let root = '.';
  let outDir = 'dist';
  return {
    name: 'tekser-offline',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      outDir = resolve(root, config.build.outDir);
    },
    closeBundle() {
      const files = listFiles(outDir)
        .map((path) => '/' + relative(outDir, path).replace(/\\/g, '/'))
        .filter((url) => url !== '/sw.js' && url !== '/preview.jpg' && !url.endsWith('.map'))
        .sort();
      const template = readFileSync(resolve(root, 'scripts/sw-template.js'), 'utf8');
      const hash = createHash('sha256').update(template);
      for (const url of files) hash.update(url).update(readFileSync(join(outDir, url)));
      // index.html сохраняем под адресом «/»: так его ищет sw.js при открытии сайта.
      const urls = files.map((url) => (url === '/index.html' ? '/' : url));
      const code = template
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__FILES__', JSON.stringify(urls));
      writeFileSync(join(outDir, 'sw.js'), code);
    },
  };
}

export default defineConfig({
  plugins: [preact(), offline()],
  // По умолчанию Vite собирает под Chrome 111+, а нам нужны старые Android.
  build: { target: 'chrome80' },
  test: { include: ['tests/**/*.test.ts'] },
});
