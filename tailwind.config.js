/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#12323B',
        river: '#1B6B7F',
        ice: '#DCE9EC',
        sun: '#F2B61D',
        error: '#B3402A',
      },
    },
  },
};
