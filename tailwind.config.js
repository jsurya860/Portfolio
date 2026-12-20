/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      // One standard type system for the whole site (docs/design-standards.md).
      fontFamily: {
        sans: ["'Inter Variable'", "'Inter'", '-apple-system', 'BlinkMacSystemFont', "'Segoe UI'", 'Roboto', 'sans-serif'],
        mono: ["'JetBrains Mono Variable'", "'JetBrains Mono'", 'ui-monospace', 'Consolas', 'monospace'],
      },
      backgroundColor: {
        primary:   'var(--bg-primary)',
        secondary: 'var(--bg-secondary)',
        tertiary:  'var(--bg-tertiary)',
        card:      'var(--card-bg)',
        surface:   'var(--bg-surface)',
      },
      textColor: {
        primary:   'var(--text-primary)',
        secondary: 'var(--text-secondary)',
        tertiary:  'var(--text-tertiary)',
      },
      borderColor: {
        DEFAULT: 'var(--border-color)',
        card:    'var(--card-border)',
        subtle:  'var(--border-subtle)',
      },
      colors: {
        // Palette-aware stand-ins for Tailwind's green and blue families.
        brand:  'rgb(var(--accent-rgb) / <alpha-value>)',
        brand2: 'rgb(var(--accent2-rgb) / <alpha-value>)',
        accent: {
          primary:   'var(--accent-primary)',
          secondary: 'var(--accent-secondary)',
          indigo:    'var(--accent-indigo)',
          success:   'var(--accent-success)',
          error:     'var(--accent-error)',
          warning:   'var(--accent-warning)',
          glow:      'var(--accent-glow)',
        },
      },
      boxShadow: {
        'glow-green': '0 0 0 1px rgb(var(--accent-rgb) / 0.4), 0 0 24px rgb(var(--accent-rgb) / 0.22)',
        'glow-blue':  '0 0 0 1px rgb(var(--accent2-rgb) / 0.4), 0 0 24px rgb(var(--accent2-rgb) / 0.22)',
        'glow-red':   '0 0 0 1px rgba(239,68,68,0.4),  0 0 24px rgba(239,68,68,0.22)',
        'card':       'var(--card-shadow)',
      },
      transitionDuration: {
        '350': '350ms',
        '400': '400ms',
      },
      backdropBlur: {
        xs: '4px',
      },
    },
  },
  plugins: [],
};
