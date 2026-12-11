import preact from '@preact/preset-vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [preact()],
  // По умолчанию Vite собирает под Chrome 111+, а нам нужны старые Android.
  build: { target: 'chrome80' },
  test: { include: ['tests/**/*.test.ts'] },
});
