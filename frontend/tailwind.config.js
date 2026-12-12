/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Bricolage Grotesque"', '"DM Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        canvas: '#FAFAFA',
        surface: '#FFFFFF',
        ink: {
          DEFAULT: '#141824',
          muted: '#525B6E',
          subtle: '#6B7280',
        },
        marquee: {
          DEFAULT: '#E63946',
          hover: '#C92A37',
          soft: '#FDECEE',
        },
        hairline: '#E5E7EB',
        status: {
          open: '#0F766E',
          low: '#B45309',
          closed: '#475569',
        },
      },
    },
  },
  plugins: [],
};
