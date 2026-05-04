/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#7B2FBE',
          foreground: '#FFFFFF',
        },
        violet: '#C026D3',
        magenta: '#E040FB',
        background: {
          DEFAULT: '#0A0A0F',
          card: '#12121A',
          surface: '#1A1A2E',
        },
        foreground: {
          DEFAULT: '#FFFFFF',
          secondary: '#A0A0B8',
        },
        border: '#2A2A3E',
        input: '#1A1A2E',
        ring: '#7B2FBE',
        destructive: {
          DEFAULT: '#EF4444',
          foreground: '#FFFFFF',
        },
        muted: {
          DEFAULT: '#1A1A2E',
          foreground: '#A0A0B8',
        },
        accent: {
          DEFAULT: '#C026D3',
          foreground: '#FFFFFF',
        },
      },
      borderRadius: {
        lg: '0.5rem',
        md: 'calc(0.5rem - 2px)',
        sm: 'calc(0.5rem - 4px)',
      },
    },
  },
  plugins: [],
};
