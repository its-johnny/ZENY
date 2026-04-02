/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#7B2FBE',
          foreground: '#FFFFFF',
        },
        violet: '#C026D3',
        magenta: '#E040FB',
      },
    },
  },
  plugins: [],
};
