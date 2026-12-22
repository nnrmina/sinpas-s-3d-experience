/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        display: ['"Cormorant Garamond"', '"Montserrat"', 'Georgia', 'serif'],
        brand: ['"Montserrat"', '"Inter"', 'system-ui', 'sans-serif'],
      },
      colors: {
        graphite: {
          950: '#161618',
          900: '#1F1F22',
          800: '#2A2A2D',
          600: '#4A4A4F',
          400: '#7C7B80',
        },
        ivory: {
          50: '#F7F4EF',
          100: '#EFEAE2',
          200: '#E8E6E1',
        },
        brass: {
          700: '#845A28',
          500: '#A77C40',
          400: '#BD8E45',
          300: '#D4A95E',
          100: '#F0E1C7',
        },
      },
    },
  },
  plugins: [],
};
