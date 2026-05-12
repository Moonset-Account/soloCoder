/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{html,js,svelte,ts}'],
  theme: {
    extend: {
      colors: {
        cafe: {
          primary: '#8B4513',
          secondary: '#D2691E',
          accent: '#F4A460',
          light: '#FFF8DC',
          dark: '#5D4037'
        }
      }
    }
  },
  plugins: []
};
