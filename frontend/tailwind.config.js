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
        canvas: '#F8F9FB',
        surface: '#FFFFFF',
        ink: {
          DEFAULT: '#0F1420',
          soft: '#1C2333',
          muted: '#525B6E',
          subtle: '#6B7280',
        },
        marquee: {
          DEFAULT: '#E53E4A',
          hover: '#CC2E3A',
          soft: '#FDECEF',
        },
        hairline: '#E4E7EE',
        status: {
          open: '#0F766E',
          'open-soft': '#ECFDF8',
          low: '#B45309',
          'low-soft': '#FFFBEB',
          closed: '#475569',
          'closed-soft': '#F1F5F9',
        },
      },
      borderRadius: {
        card: '16px',
        hero: '20px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 20, 32, 0.04), 0 4px 14px rgba(15, 20, 32, 0.06)',
        'card-hover':
          '0 6px 18px rgba(15, 20, 32, 0.08), 0 16px 36px rgba(15, 20, 32, 0.10)',
        glow: '0 6px 20px rgba(229, 62, 74, 0.28)',
        glass: '0 8px 30px rgba(15, 20, 32, 0.12)',
      },
    },
  },
  plugins: [],
};
