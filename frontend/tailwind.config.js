/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#EEE3D1',
        cream: '#F7F0E3',
        ink: '#020202',
        charcoal: '#1E1E1E',
        flame: '#F85E34',
        oxblood: '#760000',
        clay: '#F8A351',
        sky: '#3B758B',
        moss: '#48B469',
      },
      fontFamily: {
        display: ['Anton', 'Impact', 'ui-sans-serif'],
        serif: ['Newsreader', 'Georgia', 'serif'],
        sans: ['Archivo', 'ui-sans-serif', 'system-ui'],
      },
      borderRadius: {
        none: '0',
        DEFAULT: '0',
      },
      letterSpacing: {
        micro: '0.12em',
        tightest: '-0.03em',
      },
      transitionTimingFunction: {
        editorial: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
