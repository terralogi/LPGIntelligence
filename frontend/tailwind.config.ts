import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // LPGINTELLIGENCE brand system — deep blue trust + flame orange energy.
        primary: {
          50: '#eef3f9',
          100: '#d9e4f1',
          200: '#b3c9e3',
          300: '#7fa5cf',
          400: '#4a7db4',
          500: '#2a5f99',
          600: '#1B4578',
          700: '#173a64',
          800: '#132f51',
          900: '#0f243f',
          950: '#081726',
        },
        // Backwards-compatible alias used by older components.
        brand: {
          50: '#eef3f9',
          100: '#d9e4f1',
          200: '#b3c9e3',
          300: '#7fa5cf',
          400: '#4a7db4',
          500: '#2a5f99',
          600: '#1B4578',
          700: '#173a64',
          800: '#132f51',
          900: '#0f243f',
          950: '#081726',
        },
        accent: {
          50: '#fff7ed',
          100: '#ffedd0',
          200: '#ffd9a0',
          300: '#ffc06d',
          400: '#fba43a',
          500: '#F7941D',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
        },
        success: '#34A853',
        warning: '#FBBC04',
        error: '#EA4335',
        background: '#F5F7FA',
      },
      fontFamily: {
        sans: [
          'var(--font-inter)',
          'Inter',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
      borderRadius: {
        DEFAULT: '8px',
        lg: '8px',
        xl: '12px',
        '2xl': '16px',
      },
      boxShadow: {
        card: '0 1px 2px rgb(16 24 40 / 0.06), 0 1px 3px rgb(16 24 40 / 0.1)',
        float: '0 12px 32px -12px rgb(16 24 40 / 0.28)',
      },
      spacing: {
        '18': '4.5rem',
      },
    },
  },
  plugins: [],
};

export default config;
