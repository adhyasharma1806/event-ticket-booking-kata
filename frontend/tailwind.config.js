/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#08070d', 900: '#0d0b14', 800: '#141120', 700: '#1d1930', 600: '#2a2440' },
        accent: { 400: '#8b7bff', 500: '#6d5bff', 600: '#5843f0' },
        mint: '#3ddc97',
        amber: '#ffc46b',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui'],
      },
      boxShadow: {
        card: '0 24px 60px -30px rgba(0, 0, 0, 0.9)',
        glow: '0 0 0 1px rgba(139, 123, 255, 0.35), 0 20px 45px -25px rgba(109, 91, 255, 0.55)',
      },
    },
  },
  plugins: [],
};
