/** @type {import('tailwindcss').Config} */
// Tailwind scans these files and generates CSS classes based on what's used.
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      // Custom color palette — editorial sports magazine feel.
      // Deep forest green with a warm paper background and a tangerine accent.
      colors: {
        paper:   '#f5f1e8',   // warm off-white (page background)
        ink:     '#1a1f1c',   // near-black with a green tint (body text)
        forest:  '#0f3d2e',   // primary green (buttons, headers)
        moss:    '#2d5a3d',   // lighter green (hover/secondary)
        cream:   '#ebe5d3',   // slightly darker paper (cards, borders)
        tangerine:'#e86a33',  // accent (CTAs, status highlights)
        rust:    '#b04a1c',   // darker accent (hover state)
      },
      fontFamily: {
        // Fraunces for display (characterful serif with soft curves).
        // Space Mono for meta/labels (monospace gives sports-data feel).
        // Plus Jakarta Sans as the clean body font.
        display: ['"Fraunces"', 'serif'],
        sans:    ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono:    ['"Space Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
