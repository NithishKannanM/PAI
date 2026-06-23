/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Dark shell (sidebar / header)
        void:    '#08080F',
        abyss:   '#0D0D1A',
        surface: '#141428',
        border:  '#1E1E38',
        muted:   '#8888AA',
        ink:     '#E8E8F4',
        // Main canvas — dark to let aurora show through
        canvas:  '#07070E',
        card:    '#141428',
        // Aurora rose brand palette (matches AuroraBars gradient)
        aurora: {
          50:  '#fff0f5',
          100: '#ffd6eb',
          200: '#ffbbd9',
          300: '#ff9acb',
          400: '#ff7ab8',
          500: '#ff5aa6',
          600: '#ff2d78',  // primary
          700: '#e0165e',
          800: '#b80048',
          900: '#8f0038',
        },
        // Keep violet as accent for AI/brain elements
        violet: {
          100: '#EDE9FE',
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED',
          700: '#6D28D9',
        },
        emerald: {
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
        },
        amber: {
          400: '#FBBF24',
          500: '#F59E0B',
        },
      },
      fontFamily: {
        // Poppins for headings (skill: geometric, SaaS-friendly)
        heading: ['Poppins', 'system-ui', 'sans-serif'],
        // Plus Jakarta Sans for body (skill: friendly, modern, readable)
        sans:    ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        mono:    ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      fontSize: {
        // Minimum 16px body (skill: readable-font-size rule)
        base: ['16px', { lineHeight: '1.6' }],
      },
      animation: {
        'pulse-slow':   'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in':      'fadeIn 0.2s ease-out',
        'slide-up':     'slideUp 0.25s ease-out',
        'slide-in-r':   'slideInRight 0.2s ease-out',
        'skeleton':     'skeleton 1.5s ease-in-out infinite',
      },
      keyframes: {
        fadeIn:      { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        slideUp:     { '0%': { opacity: 0, transform: 'translateY(8px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        slideInRight:{ '0%': { opacity: 0, transform: 'translateX(12px)' }, '100%': { opacity: 1, transform: 'translateX(0)' } },
        skeleton:    { '0%, 100%': { opacity: 0.5 }, '50%': { opacity: 1 } },
      },
      transitionDuration: {
        // Skill: 150-300ms for micro-interactions
        '150': '150ms',
        '200': '200ms',
        '300': '300ms',
      },
      boxShadow: {
        'aurora-glow': '0 4px 20px rgba(255, 45, 120, 0.28)',
        'card':        '0 1px 4px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.3)',
        'card-hover':  '0 4px 16px rgba(0,0,0,0.5), 0 2px 4px rgba(0,0,0,0.3)',
      },
    },
  },
  plugins: [],
}
