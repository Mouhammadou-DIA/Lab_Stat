/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          100: '#dbeafe',
          600: '#2563eb',
        },
        bg:       '#f1f5f9',
        surface:  '#ffffff',
        surface2: '#f8fafc',
        border:   '#e2e8f0',
        accent:   '#2563eb',
        teal:     '#0891b2',
        purple:   '#6366f1',
        muted:    '#64748b',
        bright:   '#0f172a',
        danger:   '#e11d48',
        success:  '#059669',
        text:     '#334155',
      },
      fontFamily: {
        sans:    ['DM Sans', 'system-ui', 'sans-serif'],
        display: ['DM Serif Display', 'serif'],
        mono:    ['DM Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}
