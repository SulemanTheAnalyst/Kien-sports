const defaultTheme = require('tailwindcss/defaultTheme')

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        kien: {
          black: '#080808', graphite: '#171717', charcoal: '#242424', dark: '#d4d4d4',
          grey: '#a3a3a3', 'light-grey': '#333333', stone: '#151515',
          'off-white': '#101010', white: '#080808', accent: '#ffffff',
          night: '#080808', panel: '#111111', mist: '#a3a3a3',
          royal: '#ffffff', 'royal-dark': '#d4d4d4',
          aqua: '#333333', 'aqua-dark': '#ffffff', 'aqua-deep': '#d4d4d4',
          'aqua-soft': '#151515',
        }
      },
      fontFamily: {
        sans: ['Inter', ...defaultTheme.fontFamily.sans],
        display: ['"Barlow Condensed"', 'Inter', ...defaultTheme.fontFamily.sans],
      },
      fontSize: {
        display: ['clamp(3rem, 8vw, 7rem)', { lineHeight: '0.9', letterSpacing: '-0.02em' }],
        heading: ['clamp(2rem, 5vw, 4rem)', { lineHeight: '1', letterSpacing: '-0.02em' }],
        subheading: ['clamp(1.25rem, 3vw, 2rem)', { lineHeight: '1.2', letterSpacing: '-0.01em' }],
      },
      spacing: { '18': '4.5rem', '22': '5.5rem', '30': '7.5rem' },
      transitionDuration: { '400': '400ms', '600': '600ms' },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out forwards',
        'slide-up': 'slideUp 0.6s ease-out forwards',
        'slide-down': 'slideDown 0.3s ease-out forwards',
        'float-slow': 'float 7s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(20px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        slideDown: { '0%': { opacity: '0', transform: 'translateY(-10px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        float: { '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-12px)' } },
      },
    },
  },
  plugins: [],
};
