// Падает, если JS + CSS в gzip больше бюджета: продукт должен открываться на 3G.
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const LIMIT_KB = 40;
const dir = new URL('../dist/assets/', import.meta.url);
const bytes = readdirSync(dir)
  .filter((name) => /\.(js|css)$/.test(name))
  .reduce((sum, name) => sum + gzipSync(readFileSync(new URL(name, dir))).length, 0);
const kb = bytes / 1024;

console.log(`JS + CSS: ${kb.toFixed(1)} КБ gzip из ${LIMIT_KB}`);
if (kb > LIMIT_KB) process.exit(1);
