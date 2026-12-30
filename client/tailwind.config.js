/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#FF9900',
          50: '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          300: '#FCD34D',
          400: '#FBBF24',
          500: '#FF9900',
          600: '#E67A00',
          700: '#C45500',
          800: '#9A3F00',
          900: '#783000',
        },
        navy: {
          DEFAULT: '#131921',
          700: '#37475A',
          800: '#232F3E',
          900: '#131921',
          950: '#0B1016',
        },
        deal: {
          yellow: '#FFD814',
          yellowHover: '#F7CA00',
          red: '#CC0C39',
          green: '#007600',
        },
        canvas: '#EAEDED',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(15, 17, 17, 0.08)',
        'card-hover': '0 6px 18px -2px rgba(15, 17, 17, 0.14)',
      },
    },
  },
  plugins: [],
};
