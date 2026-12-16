import { render } from 'preact';
import { App } from './App';
import { startReportSync } from './logic';
import './index.css';

render(<App />, document.getElementById('app')!);

// Жалобы, сохранённые без интернета, уходят при запуске и когда сеть появилась.
startReportSync();

// Сохраняем сайт в телефоне, чтобы дальше он открывался без интернета (dist/sw.js собирает vite.config.ts).
// Только в сборке: при разработке сохранённая копия мешала бы видеть правки.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Не сохранилось: сайт всё равно работает, просто с интернетом.
    });
  });
}
