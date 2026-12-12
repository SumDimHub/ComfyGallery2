/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './**/*.{js,ts,jsx,tsx}'],
  theme: { extend: {
    colors: { primary: 'var(--accent)', gray: { 750: '#2d3748', 850: '#1a202c', 950: '#0d1117' } },
    boxShadow: { glow: '0 0 20px var(--accent-glow)', 'glow-lg': '0 0 35px var(--accent-glow)', glass: '0 8px 32px 0 rgba(0, 0, 0, 0.3)' },
    animation: { 'spin-slow': 'spin 8s linear infinite', 'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite', sparkle: 'sparkle 2s ease-in-out infinite', float: 'float 6s ease-in-out infinite', 'transform-icon': 'transform-icon 4s ease-in-out infinite' },
    keyframes: {
      sparkle: { '0%, 100%': { opacity: '1', transform: 'scale(1)' }, '50%': { opacity: '0.5', transform: 'scale(0.8)' } },
      float: { '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
      'transform-icon': { '0%': { transform: 'rotate(0deg) scale(1)' }, '25%': { transform: 'rotate(45deg) scale(1.15)' }, '50%': { transform: 'rotate(0deg) scale(1)' }, '75%': { transform: 'rotate(-45deg) scale(1.15)' }, '100%': { transform: 'rotate(0deg) scale(1)' } }
    }
  }}
};
