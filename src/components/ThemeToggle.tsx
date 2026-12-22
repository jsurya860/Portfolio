import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

export default function ThemeToggle() {
  const { isDark, toggle } = useTheme();

  return (
    <button
      onClick={toggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-10 h-10 rounded-full border backdrop-blur-md flex items-center justify-center
        border-[var(--border-color)] bg-[rgb(var(--bg-rgb)_/_0.9)] text-[var(--text-secondary)]
        dark:border-[rgba(255,255,255,0.12)] dark:bg-[rgb(var(--bg-rgb)_/_0.85)] dark:text-[var(--text-secondary)]
        shadow-md dark:shadow-[0_4px_16px_rgba(0,0,0,0.5)]
        hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:shadow-[0_0_16px_var(--glow-green)]
        dark:hover:border-[rgb(var(--accent-rgb)_/_0.5)] dark:hover:shadow-[0_0_16px_rgb(var(--accent-rgb)_/_0.25)]
        transition-all duration-300 select-none"
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}
