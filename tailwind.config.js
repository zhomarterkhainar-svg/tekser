/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#12323B',
        // У каждого города свой цвет на всех экранах. Рядом всегда его название.
        home: '#0B6B6F',
        city: '#B4541A',
        mist: '#F3F6F6',
        line: '#D3DDDF',
        track: '#E3EAEB',
        error: '#B3402A',
        // Старые цвета: уйдут вместе с прежними экранами.
        river: '#1B6B7F',
        ice: '#DCE9EC',
        sun: '#F2B61D',
      },
    },
  },
};
