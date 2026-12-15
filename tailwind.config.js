const defaultTheme = require('tailwindcss/defaultTheme')

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        kien: {
          black: '#101615', graphite: '#202927', charcoal: '#e8efed', dark: '#52615e',
          grey: '#6d7b78', 'light-grey': '#e4ebe9', stone: '#f4f8f7',
          'off-white': '#fbfdfc', white: '#ffffff', accent: '#a9e8e2',
          night: '#f7faf9', panel: '#ffffff', mist: '#74827f',
          royal: '#168f87', 'royal-dark': '#11766f',
          aqua: '#b9eee9', 'aqua-dark': '#168f87', 'aqua-deep': '#116f69',
          'aqua-soft': '#e6f7f4',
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
