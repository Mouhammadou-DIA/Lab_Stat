/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg:       '#0f1623',
        surface:  '#161e2e',
        surface2: '#1d2740',
        border:   '#2a3650',
        accent:   '#e8a020',
        teal:     '#3dbeaa',
        purple:   '#6b7ff0',
        muted:    '#6b7a99',
        bright:   '#ffffff',
        danger:   '#e05c5c',
        success:  '#4ecb8d',
        text:     '#d8e0f0',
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
