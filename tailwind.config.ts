import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f3f9',
          100: '#d9e0ef',
          200: '#b3c1df',
          300: '#8da2cf',
          400: '#6783bf',
          500: '#1a3a5c',
          600: '#152e4a',
          700: '#102338',
          800: '#0b1726',
          900: '#060c14',
        },
        burgundy: {
          50: '#fdf2f4',
          100: '#fbe5e9',
          200: '#f7ccd3',
          300: '#f0a3b0',
          400: '#e67388',
          500: '#8b1a2b',
          600: '#6f1522',
          700: '#53101a',
          800: '#380b11',
          900: '#1c0509',
        },
        charcoal: {
          50: '#f5f5f5',
          100: '#e6e6e6',
          200: '#cccccc',
          300: '#b3b3b3',
          400: '#999999',
          500: '#2d2d2d',
          600: '#242424',
          700: '#1b1b1b',
          800: '#121212',
          900: '#090909',
        },
        cream: {
          50: '#fefdfb',
          100: '#fdf9f3',
          200: '#faf3e7',
        },
      },
      fontFamily: {
        serif: ['var(--font-serif)', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', '"Inter"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
        mono: ['var(--font-mono)', '"JetBrains Mono"', 'monospace'],
      },
      fontSize: {
        'display-xl': ['3.5rem', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
        display: ['2.75rem', { lineHeight: '1.15', letterSpacing: '-0.02em' }],
        headline: ['2rem', { lineHeight: '1.2', letterSpacing: '-0.01em' }],
        subheadline: ['1.5rem', { lineHeight: '1.3' }],
      },
      maxWidth: {
        article: '72ch',
        wide: '1400px',
      },
    },
  },
  plugins: [],
};

export default config;
