import { render } from 'preact';
import { App } from './App';
import './index.css';

render(<App />, document.getElementById('app')!);

// Сохраняем сайт в телефоне, чтобы дальше он открывался без интернета (dist/sw.js собирает vite.config.ts).
// Только в сборке: при разработке сохранённая копия мешала бы видеть правки.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Не сохранилось: сайт всё равно работает, просто с интернетом.
    });
  });
}
