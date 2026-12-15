/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'sans-serif'],
        body: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'sans-serif'],
        mono: ['JetBrains Mono', 'SF Mono', 'Menlo', 'monospace'],
      },
      colors: {
        surface: {
          DEFAULT: '#09090B',
          50: '#0E0F12',
          100: '#131419',
          200: '#191B22',
          300: '#22242D',
          400: '#2C2F3A',
        },
        prophet: {
          DEFAULT: '#E5A93C',
          light: '#F3C978',
          dark: '#B67F21',
          muted: 'rgba(229, 169, 60, 0.12)',
        },
        soul: {
          DEFAULT: '#34D399',
          light: '#6EE7B7',
          dark: '#10B981',
          muted: 'rgba(52, 211, 153, 0.12)',
        },
        arbiter: {
          DEFAULT: '#F43F5E',
          light: '#FB7185',
          dark: '#BE123C',
          muted: 'rgba(244, 63, 94, 0.12)',
        },
        muted: {
          DEFAULT: 'rgba(244, 244, 245, 0.56)',
          strong: 'rgba(244, 244, 245, 0.78)',
          weak: 'rgba(244, 244, 245, 0.34)',
        },
      },
      animation: {
        'pulse-soft': 'pulseSoft 3s ease-in-out infinite',
        'fade-up': 'fadeUp 0.45s cubic-bezier(0.16,1,0.3,1) forwards',
        'scale-in': 'scaleIn 0.35s cubic-bezier(0.16,1,0.3,1) forwards',
        'slide-right': 'slideRight 0.4s cubic-bezier(0.16,1,0.3,1) forwards',
        'typing-dot': 'typingDot 1.4s infinite',
      },
      keyframes: {
        pulseSoft: {
          '0%, 100%': { opacity: '0.45' },
          '50%': { opacity: '0.85' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.97)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        slideRight: {
          '0%': { opacity: '0', transform: 'translateX(-12px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        typingDot: {
          '0%, 60%, 100%': { opacity: '0.25', transform: 'scale(0.8)' },
          '30%': { opacity: '1', transform: 'scale(1)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%': { transform: 'translateX(-6px)' },
          '40%': { transform: 'translateX(6px)' },
          '60%': { transform: 'translateX(-4px)' },
          '80%': { transform: 'translateX(4px)' },
        },
      },
    },
  },
  plugins: [],
}
