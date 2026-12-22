import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, GraduationCap, PencilRuler } from 'lucide-react';
import { answeredToday } from '../daily/daily';
import { track } from '../lib/analytics';
import { HUB } from '../content/hub';

// QA Daily has its own button; the menu lists the other practice areas.
const LINKS = HUB.filter((a) => a.id !== 'daily');

/**
 * Homepage shortcut to the learning pages. Sits above the theme toggle and
 * appears once the hero (which has its own Daily / Mock Exam buttons) is
 * scrolled out of view, so the pages are one click away from anywhere.
 */
export default function PracticeDock() {
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  // Whether today's QA Daily question is answered, read when the dock appears.
  const [doneToday, setDoneToday] = useState(false);
  useEffect(() => {
    if (!shown) return;
    const now = new Date();
    setDoneToday(answeredToday(now));
  }, [shown]);

  useEffect(() => {
    // Appear once the hero (which has its own Practice button) has mostly left the screen.
    const onScroll = () => {
      const hero = document.getElementById('home');
      const limit = hero ? hero.offsetHeight - window.innerHeight * 0.25 : window.innerHeight * 0.7;
      const past = window.scrollY > Math.max(limit, 120);
      setShown(past);
      if (!past) setOpen(false);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className={`practice-dock fixed right-4 sm:right-6 bottom-16 sm:bottom-[76px] z-50 flex flex-col items-end gap-2
        transition-[opacity,transform] duration-300 ease-out
        ${shown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'}`}
      aria-hidden={!shown}
    >
      <Link
        to="/daily"
        tabIndex={shown ? 0 : -1}
        onClick={() => track('practice_menu', { to: '/daily', from: 'challenge_button' })}
        title="Today's QA Daily question"
        aria-label={doneToday ? 'QA Daily done' : 'QA Daily'}
        className={`h-10 w-10 sm:w-auto justify-center sm:pl-3.5 sm:pr-4 rounded-full border inline-flex items-center gap-2 text-sm font-semibold select-none
          shadow-md dark:shadow-[0_4px_16px_rgba(0,0,0,0.5)] transition-colors duration-200
          ${doneToday
            ? 'border-[color-mix(in_srgb,var(--accent-primary)_45%,transparent)] bg-[rgb(var(--bg-rgb)_/_0.9)] dark:bg-[rgb(var(--bg-rgb)_/_0.85)] text-[var(--accent-primary)] backdrop-blur-md hover:border-[var(--accent-primary)]'
            : 'border-transparent bg-[var(--accent-primary)] text-white dark:text-[var(--bg-primary)] hover:bg-[var(--accent-hover)] dark:hover:bg-[var(--accent-hover)]'}`}
      >
        {doneToday ? <CircleCheck className="w-4 h-4" aria-hidden="true" /> : <PencilRuler className="w-4 h-4" aria-hidden="true" />}
        <span className="max-sm:hidden">{doneToday ? 'QA Daily done' : 'QA Daily'}</span>
      </Link>
      {open && (
        <nav
          id="practice-menu"
          aria-label="Practice"
          className="practice-dock__menu w-64 p-1.5 rounded-2xl border
            border-[var(--card-border)] bg-[var(--bg-secondary)]
            shadow-[0_12px_32px_rgb(var(--bg-rgb)_/_0.12)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
        >
          {LINKS.map(({ to, nav: label, hint: note, Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => track('practice_menu', { to })}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl
                text-[var(--text-primary)] hover:bg-[color-mix(in_srgb,var(--text-primary)_5%,transparent)]
                focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]
                transition-colors duration-200"
            >
              <Icon className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-tight">{label}</span>
                <span className="block mt-0.5 text-xs text-[var(--text-tertiary)]">{note}</span>
              </span>
            </Link>
          ))}
        </nav>
      )}
      <button
        ref={button}
        type="button"
        tabIndex={shown ? 0 : -1}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="practice-menu"
        aria-label="Practice"
        title="Practice"
        className="h-10 w-10 sm:w-auto justify-center sm:pl-3.5 sm:pr-4 rounded-full border backdrop-blur-md inline-flex items-center gap-2
          text-sm font-semibold select-none
          border-[var(--border-color)] bg-[rgb(var(--bg-rgb)_/_0.9)] text-[var(--text-primary)]
          dark:border-[rgba(255,255,255,0.12)] dark:bg-[rgb(var(--bg-rgb)_/_0.85)]
          shadow-md dark:shadow-[0_4px_16px_rgba(0,0,0,0.5)]
          hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]
          aria-expanded:border-[var(--accent-primary)] aria-expanded:text-[var(--accent-primary)]
          transition-colors duration-200"
      >
        <GraduationCap className="w-4 h-4" aria-hidden="true" />
        <span className="max-sm:hidden">Practice</span>
      </button>
    </div>
  );
}
