const path = require('node:path');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    path.join(__dirname, 'index.html'),
    path.join(__dirname, 'src/**/*.{js,ts,jsx,tsx}'),
  ],
  safelist: [],
  blocklist: [],
  theme: {
    extend: {
      colors: {
        imgam: {
          blue: '#315a9b', navy: '#1e3d6b', deep: '#18345c',
          pale: '#eaf0f8', mist: '#f4f7fb', gold: '#d5b96d',
        },
      },
      fontFamily: { sans: ['DM Sans', 'sans-serif'], serif: ['Playfair Display', 'Georgia', 'serif'] },
      boxShadow: { soft: '0 16px 45px rgba(25,52,92,.08)' },
    },
  },
  plugins: [],
};
