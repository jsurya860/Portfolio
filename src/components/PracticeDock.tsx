import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CircleCheck, ClipboardCheck, GraduationCap, HelpCircle, PencilRuler } from 'lucide-react';
import { dateKey, loadAnswers } from '../daily/daily';
import { track } from '../lib/analytics';

const LINKS = [
  { to: '/daily', label: 'Daily question', note: 'One ISTQB question a day', Icon: HelpCircle },
  { to: '/daily/task', label: 'Daily task', note: 'Work out a hands-on problem', Icon: PencilRuler },
  { to: '/exam', label: 'Mock exam', note: '40 questions, 60 minutes', Icon: ClipboardCheck },
  { to: '/exam/resources', label: 'Exam resources', note: 'Theory by chapter', Icon: BookOpen },
];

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

  // Whether today's question (the Daily QA Challenge) is answered, read when the dock appears.
  const [doneToday, setDoneToday] = useState(false);
  useEffect(() => {
    if (!shown) return;
    const now = new Date();
    setDoneToday(!!loadAnswers()[dateKey(now)]);
  }, [shown]);

  useEffect(() => {
    const onScroll = () => {
      const past = window.scrollY > window.innerHeight * 0.7;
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
      className={`practice-dock fixed right-6 bottom-[76px] z-50 flex flex-col items-end gap-2
        transition-[opacity,transform] duration-300 ease-out
        ${shown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'}`}
      aria-hidden={!shown}
    >
      <Link
        to="/daily"
        tabIndex={shown ? 0 : -1}
        onClick={() => track('practice_menu', { to: '/daily', from: 'challenge_button' })}
        title="Today's Daily QA Challenge question"
        className={`h-10 pl-3.5 pr-4 rounded-full border inline-flex items-center gap-2 text-sm font-semibold select-none
          shadow-md dark:shadow-[0_4px_16px_rgba(0,0,0,0.5)] transition-colors duration-200
          ${doneToday
            ? 'border-[color-mix(in_srgb,var(--accent-primary)_45%,transparent)] bg-[#F8FAFC]/90 dark:bg-[rgba(15,23,42,0.85)] text-[var(--accent-primary)] backdrop-blur-md hover:border-[var(--accent-primary)]'
            : 'border-transparent bg-[var(--accent-primary)] text-white dark:text-[#0F172A] hover:bg-[#22C55E] dark:hover:bg-[#16A34A]'}`}
      >
        {doneToday ? <CircleCheck className="w-4 h-4" aria-hidden="true" /> : <PencilRuler className="w-4 h-4" aria-hidden="true" />}
        {doneToday ? 'Challenge done' : 'Daily challenge'}
      </Link>
      {open && (
        <nav
          id="practice-menu"
          aria-label="Practice"
          className="practice-dock__menu w-64 p-1.5 rounded-2xl border
            border-[var(--card-border)] bg-[var(--bg-secondary)]
            shadow-[0_12px_32px_rgba(15,23,42,0.12)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
        >
          {LINKS.map(({ to, label, note, Icon }) => (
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
        className="h-10 pl-3.5 pr-4 rounded-full border backdrop-blur-md inline-flex items-center gap-2
          text-sm font-semibold select-none
          border-[#E2E8F0] bg-[#F8FAFC]/90 text-[var(--text-primary)]
          dark:border-[rgba(255,255,255,0.12)] dark:bg-[rgba(15,23,42,0.85)]
          shadow-md dark:shadow-[0_4px_16px_rgba(0,0,0,0.5)]
          hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]
          aria-expanded:border-[var(--accent-primary)] aria-expanded:text-[var(--accent-primary)]
          transition-colors duration-200"
      >
        <GraduationCap className="w-4 h-4" aria-hidden="true" />
        Practice
      </button>
    </div>
  );
}
