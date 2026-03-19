/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        lol: {
          bg: '#0a0e1a',
          card: '#111827',
          border: '#1e2d47',
          gold: '#c89b3c',
          'gold-light': '#f0e6d3',
          win: '#3fc380',
          loss: '#e74c3c',
          muted: '#6b7fa3',
          accent: '#0bc4e3',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
      },
    },
  },
  plugins: [],
};
