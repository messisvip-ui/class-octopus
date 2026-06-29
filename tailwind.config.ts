/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // 课堂大屏友好色彩系统：温暖、清晰、不过度幼态
        pet: {
          peach:     '#F7A072',
          pink:      '#FFE1D8',
          mint:      '#74D6BE',
          lavender:  '#A89AD9',
          cream:     '#F8F4EA',
          butter:    '#FFE08A',
          sky:       '#85C8F4',
          coral:     '#F25F4C',
          sage:      '#5E8C77',
          chocolate: '#352F2A',
          ink:       '#26333C',
          paper:     '#FFFDF7',
          line:      '#E8DED1',
        },
        state: {
          success:   '#27A66B',
          danger:    '#D94A4A',
          warning:   '#E5962D',
          sick:      '#8B9295',
        }
      },
      fontFamily: {
        display: ['"ZCOOL KuaiLe"', '"Noto Sans SC"', 'cursive', 'sans-serif'],
        body:    ['"Noto Sans SC"', '"LXGW WenKai"', 'sans-serif'],
        number:  ['"Fredoka"', '"Noto Sans SC"', 'sans-serif'],
      },
      borderRadius: {
        'xl':  '1rem',
        '2xl': '1.25rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
        'full': '9999px',
      },
      boxShadow: {
        'soft':   '0 6px 18px rgba(242, 95, 76, 0.18)',
        'soft-lg': '0 16px 44px rgba(53, 47, 42, 0.16)',
        'card':   '0 6px 18px rgba(38, 51, 60, 0.08)',
        'float':  '0 14px 34px rgba(38, 51, 60, 0.16)',
        'inner-soft': 'inset 0 2px 8px rgba(0, 0, 0, 0.04)',
      },
      animation: {
        'bounce-soft': 'bounce-soft 2s ease-in-out infinite',
        'float':       'float 3s ease-in-out infinite',
        'pulse-soft':  'pulse-soft 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'wiggle':      'wiggle 0.5s ease-in-out',
        'pop':         'pop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'fade-in-up':  'fade-in-up 0.5s ease-out',
        'shimmer':     'shimmer 2s linear infinite',
      },
      keyframes: {
        'bounce-soft': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':      { transform: 'translateY(-8px)' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0) scale(1)' },
          '50%':      { transform: 'translateY(-6px) scale(1.02)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.7' },
        },
        'wiggle': {
          '0%, 100%': { transform: 'rotate(0deg)' },
          '25%':      { transform: 'rotate(-5deg)' },
          '75%':      { transform: 'rotate(5deg)' },
        },
        'pop': {
          '0%':   { transform: 'scale(0.8)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'fade-in-up': {
          '0%':   { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'shimmer': {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
}
