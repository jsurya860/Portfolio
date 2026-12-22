import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import { ArrowRight, Flame, Medal, Trophy } from 'lucide-react';
import { HUB, hubArea, type HubArea } from '../content/hub';
import { loadPracticeStats, type PracticeStats } from '../lib/hubStats';
import { track } from '../lib/analytics';
import SectionHeading from './SectionHeading';

/**
 * Homepage section linking to the free practice areas. Bug Hunt gets the wide
 * card with the mountains; the others sit beside and below it. Signed-in
 * visitors see their own progress on each card. Stats load only once the
 * section scrolls into view, so the top of the page stays fast.
 */
export default function PracticeSection() {
  const root = useRef<HTMLElement>(null);
  const seen = useInView(root, { once: true, margin: '200px 0px' });
  const [stats, setStats] = useState<PracticeStats | null>(null);

  useEffect(() => {
    if (!seen) return;
    let alive = true;
    loadPracticeStats().then((s) => alive && setStats(s));
    return () => {
      alive = false;
    };
  }, [seen]);

  const hunt = hubArea('hunt');
  const rest = HUB.filter((a) => a.id !== 'hunt');

  return (
    <section ref={root} id="practice" className="relative py-10 sm:py-14 md:py-20 px-5 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <SectionHeading lead="Practice" accent="With Me">
          Free QA practice I built for testers and ISTQB learners. Look around without signing up; verify your email once to save your streak and points.
        </SectionHeading>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card area={hunt} wide index={0} stat={huntStat(stats)} cta="Start the journey" />
          {rest.map((a, i) => (
            <Card key={a.id} area={a} index={i + 1} stat={statFor(a, stats)} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Card({ area, stat, wide = false, index, cta }: { area: HubArea; stat: ReactNode; wide?: boolean; index: number; cta?: string }) {
  const { to, name, note, Icon } = area;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, delay: 0.06 * index }}
      className={wide ? 'md:col-span-2' : ''}
    >
      <Link
        to={to}
        onClick={() => track('practice_menu', { to, from: 'homepage_section' })}
        className={`group relative flex flex-col h-full home-card home-card--link p-5 sm:p-7 overflow-hidden min-w-0
          ${wide ? 'min-h-[260px] sm:pr-[42%]' : ''}`}
      >
        {wide && (
          <img
            src="/assets/hunt/himalaya.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="practice-card__art pointer-events-none select-none absolute right-0 bottom-0 w-[78%] sm:w-[62%] max-w-none opacity-90 dark:opacity-45"
          />
        )}
        <div className="relative flex items-center gap-3 mb-4">
          <span className="home-icon">
            <Icon className="w-5 h-5" aria-hidden="true" />
          </span>
          <h3 className={`${wide ? 'text-2xl' : 'text-lg'} font-bold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary)]`}>{name}</h3>
        </div>
        <p className={`relative text-sm text-[var(--text-secondary)] leading-relaxed flex-grow ${wide ? 'max-w-md sm:text-base' : 'max-sm:hidden'}`}>{note}</p>
        <div className={`relative ${wide ? 'mt-5' : 'mt-1 sm:mt-5'} pt-4 border-t border-[var(--card-border)] flex flex-wrap items-center justify-between gap-x-3 gap-y-2 min-h-[2.25rem]`}>
          <span className="text-xs text-[var(--text-tertiary)]">{stat}</span>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)] whitespace-nowrap">
            {cta ?? 'Open'}
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}

const strong = (t: ReactNode) => <strong className="font-semibold text-[var(--text-primary)]">{t}</strong>;

function huntStat(s: PracticeStats | null): ReactNode {
  if (!s?.hunt) return '7 cities · 12 hunts · Top Testers board';
  if (s.hunt.kind === 'me') {
    return <span><Medal className="inline w-3.5 h-3.5 mr-1.5 -mt-0.5 text-[var(--accent-primary)]" aria-hidden="true" />You’re {strong(`#${s.hunt.place}`)} on Top Testers · {s.hunt.score} pts</span>;
  }
  return <span><Trophy className="inline w-3.5 h-3.5 mr-1.5 -mt-0.5 text-[var(--accent-primary)]" aria-hidden="true" />Top tester: {strong(s.hunt.nickname)} · {s.hunt.score} pts</span>;
}

function statFor(a: HubArea, s: PracticeStats | null): ReactNode {
  switch (a.id) {
    case 'daily':
      if (!s?.daily) return 'A new question every day';
      return (
        <span>
          <Flame className="inline w-3.5 h-3.5 mr-1.5 -mt-0.5 text-[var(--accent-primary)]" aria-hidden="true" />
          {s.daily.streak > 0 ? <>{strong(`${s.daily.streak}-day`)} streak</> : 'Start a streak'} · {s.daily.today ? 'today’s done' : 'today’s waiting'}
        </span>
      );
    case 'exam':
      return s?.exam ? <>Last paper: {strong(`${s.exam.score}/${s.exam.total}`)} · {s.exam.passed ? 'passed' : 'not passed yet'}</> : '3 fixed papers + a random one';
    case 'resources':
      return s?.studied ? <>{strong(s.studied)} {s.studied === 1 ? 'note' : 'notes'} studied</> : '6 chapters of theory';
    case 'tools':
      return '5 free tools, no sign-up';
    default:
      return null;
  }
}
