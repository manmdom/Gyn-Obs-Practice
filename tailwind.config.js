/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: { 50:'#f3f6fb',100:'#e4ebf5',200:'#c6d5e9',300:'#9db6d6',400:'#6d90bf',500:'#4a6fa5',600:'#38578a',700:'#2d4570',800:'#1f3055',900:'#111d38',950:'#0a1428' },
        med: { 50:'#eff8ff',100:'#dbeefe',200:'#bfe2fe',300:'#93d0fd',400:'#60b6fa',500:'#3b9bf6',600:'#257eea',700:'#1d68d7',800:'#1e55ae',900:'#1e4a89' },
        ok:  { 50:'#ecfdf5',100:'#d1fae5',200:'#a7f3d0',500:'#10b981',600:'#059669',700:'#047857' },
        bad: { 50:'#fef2f2',100:'#fee2e2',200:'#fecaca',500:'#ef4444',600:'#dc2626',700:'#b91c1c' },
      },
      fontFamily: {
        sans: ['Inter','Segoe UI','system-ui','-apple-system','sans-serif'],
        arabic: ['Tajawal','Inter','system-ui','sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,.04), 0 8px 24px -12px rgba(16,24,40,.12)',
        lift: '0 2px 6px rgba(16,24,40,.06), 0 18px 40px -18px rgba(16,24,40,.25)',
      },
      borderRadius: { xl2: '1.25rem' },
    },
  },
  plugins: [],
}
