/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F6F3EC',
        ink: '#161A18',
        brand: {
          50: '#EAF1EE',
          100: '#CFE0D8',
          300: '#87AC9B',
          500: '#2F5D50',
          600: '#254A40',
          700: '#1B372F',
          900: '#0F211C',
        },
        brass: {
          400: '#D8B463',
          500: '#C89B3C',
          600: '#A87F2C',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'ui-serif', 'Georgia', 'serif'],
        body: ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
