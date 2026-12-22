import { useEffect, useState, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Code2, Wrench, FlaskConical, Layers, ShieldCheck, Rocket } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

type StageStatus = 'pending' | 'running' | 'fail' | 'pass';

interface StageConfig {
  label: string;
  Icon: LucideIcon;
}

const STAGES: StageConfig[] = [
  { label: 'Code',      Icon: Code2 },
  { label: 'Build',     Icon: Wrench },
  { label: 'Tests',     Icon: FlaskConical },
  { label: 'Integrate', Icon: Layers },
  { label: 'QA Gate',   Icon: ShieldCheck },
  { label: 'Deploy',    Icon: Rocket },
];

const N = STAGES.length;
const INIT: StageStatus[] = Array(N).fill('pending');

// ─── Color helpers ────────────────────────────────────────────────────────────

function borderCol(s: StageStatus, isDark: boolean): string {
  if (s === 'fail')    return '#EF4444';
  if (s === 'running') return 'var(--accent-secondary)';
  if (s === 'pass')    return 'var(--accent-success)';
  return isDark ? 'rgba(255,255,255,0.1)' : 'var(--border-color)';
}

function iconCol(s: StageStatus, isDark: boolean): string {
  if (s === 'fail')    return '#EF4444';
  if (s === 'running') return 'var(--accent-secondary)';
  if (s === 'pass')    return 'var(--accent-success)';
  return isDark ? 'var(--text-secondary)' : 'var(--border-color)';
}

function labelCol(s: StageStatus): string {
  if (s === 'fail')    return '#EF4444';
  if (s === 'running') return 'var(--accent-secondary)';
  if (s === 'pass')    return 'var(--accent-success)';
  return 'var(--text-secondary)';
}

function bgCol(s: StageStatus): string {
  if (s === 'pass')    return 'color-mix(in srgb, var(--accent-success) 8%, transparent)';
  if (s === 'fail')    return                                     'rgba(239,68,68,0.08)';
  if (s === 'running') return 'rgb(var(--accent2-rgb) / 0.07)';
  return 'transparent';
}

// ─── Pipeline node ────────────────────────────────────────────────────────────

function PipelineNode({
  label,
  Icon,
  status,
  reduced,
  isDark,
}: {
  label: string;
  Icon: LucideIcon;
  status: StageStatus;
  reduced: boolean;
  isDark: boolean;
}) {
  const isRun = status === 'running';
  const isFail = status === 'fail';
  // framer-motion can't tween var(), so read the theme's running colour as numbers.
  void isDark; // re-read when the theme flips
  const runColor = typeof window === 'undefined'
    ? '37,99,235'
    : getComputedStyle(document.documentElement).getPropertyValue('--accent2-rgb').trim().split(/\s+/).join(',') || '37,99,235';
  const failColor = '239,68,68';

  const pulseAnim = isRun
    ? {
        boxShadow: [
          `0 0 0 0px rgba(${runColor},0.45)`,
          `0 0 0 7px rgba(${runColor},0)`,
          `0 0 0 0px rgba(${runColor},0.45)`,
        ],
      }
    : isFail
    ? {
        boxShadow: [
          `0 0 0 0px rgba(${failColor},0.55)`,
          `0 0 0 9px rgba(${failColor},0)`,
          `0 0 0 0px rgba(${failColor},0.55)`,
        ],
      }
    : { boxShadow: '0 0 0 0px rgba(0,0,0,0)' };

  return (
    <div className="flex flex-col items-center gap-1.5 w-10 sm:w-14">
      <motion.div
        animate={reduced ? undefined : pulseAnim}
        transition={{ duration: 1.4, repeat: Infinity }}
        className="w-8 h-8 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0"
        style={{
          border: `1.5px solid ${borderCol(status, isDark)}`,
          background: bgCol(status),
          transition: 'border-color 0.35s ease, background 0.35s ease',
        }}
      >
        <Icon
          className="w-3.5 h-3.5 sm:w-5 sm:h-5"
          style={{ color: iconCol(status, isDark), transition: 'color 0.35s ease' }}
        />
      </motion.div>
      <span
        className="w-full text-[8px] sm:text-[10px] font-mono font-medium text-center leading-tight break-words"
        style={{ color: labelCol(status), transition: 'color 0.35s ease' }}
      >
        {label}
      </span>
    </div>
  );
}

// ─── Connector line ───────────────────────────────────────────────────────────

function PipelineConnector({ active, reduced, isDark, compact = false }: { active: boolean; reduced: boolean; isDark: boolean; compact?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`flex-shrink-0 mt-[15px] sm:mt-[23px] mx-0.5 sm:mx-1.5 ${compact ? 'w-2.5 sm:w-4' : 'w-2.5 sm:w-7'}`}
    >
      <div
        className="w-full h-px relative overflow-hidden"
        style={{ background: isDark ? 'rgba(255,255,255,0.08)' : 'var(--border-color)' }}
      >
        <motion.div
          className="absolute inset-0"
          style={{ background: 'var(--accent-secondary)', transformOrigin: 'left' }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: active || reduced ? 1 : 0 }}
          transition={{ duration: 0.4, ease: 'easeInOut' }}
        />
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

/** `bare`: no window chrome or frame, for use inside another card. */
export default function HeroPipeline({ bare = false }: { bare?: boolean }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const prefersReduced = useReducedMotion() ?? false;
  const [statuses, setStatuses] = useState<StageStatus[]>(
    prefersReduced ? (Array(N).fill('pass') as StageStatus[]) : INIT,
  );
  const [statusText, setStatusText] = useState(
    prefersReduced ? '✓ Deployed — v2.4.1' : 'Pipeline ready',
  );

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const startRef = useRef<(delay?: number) => void>(() => {});

  const setOne = (idx: number, s: StageStatus) =>
    setStatuses(prev => prev.map((v, i) => (i === idx ? s : v)));

  function clearAll() {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }

  // Re-assign on every render so closures always see fresh state setters
  startRef.current = (delay = 1000) => {
    clearAll();
    setStatuses([...INIT]);
    setStatusText('Pipeline ready');

    const a = (ms: number, fn: () => void) => {
      timersRef.current.push(setTimeout(fn, ms));
    };

    a(delay,         () => { setOne(0, 'running'); setStatusText('Checking out source code...'); });
    a(delay + 500,   () => setOne(0, 'pass'));
    a(delay + 600,   () => { setOne(1, 'running'); setStatusText('Compiling and building artifacts...'); });
    a(delay + 1100,  () => setOne(1, 'pass'));
    a(delay + 1200,  () => { setOne(2, 'running'); setStatusText('Running 127 unit tests...'); });
    a(delay + 1700,  () => setOne(2, 'pass'));
    a(delay + 1800,  () => { setOne(3, 'running'); setStatusText('Integration checks...'); });
    a(delay + 2300,  () => setOne(3, 'pass'));
    a(delay + 2400,  () => { setOne(4, 'running'); setStatusText('QA gate evaluation...'); });
    a(delay + 3000,  () => { setOne(4, 'fail'); setStatusText('✗ Bug detected: null ref in payment module'); });
    a(delay + 3800,  () => { setOne(4, 'running'); setStatusText('Applying fix, retrying QA gate...'); });
    a(delay + 4600,  () => { setOne(4, 'pass'); setStatusText('✓ All quality checks passed'); });
    a(delay + 4700,  () => { setOne(5, 'running'); setStatusText('Deploying to production...'); });
    a(delay + 5400,  () => { setOne(5, 'pass'); setStatusText('✓ Deployed — v2.4.1'); });
    // Loop: reset after a 2.5s pause, restart with short delay
    a(delay + 7900,  () => startRef.current(300));
  };

  useEffect(() => {
    if (prefersReduced) return;
    startRef.current(1000);
    return clearAll;
  }, [prefersReduced]);

  const statusColor = statusText.startsWith('✗')
    ? '#EF4444'
    : statusText.startsWith('✓')
    ? 'var(--accent-success)'
    : 'var(--text-secondary)';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 1.0 }}
      className="w-full px-0 mb-0"
      role="img"
      aria-label="Animated CI/CD pipeline showing code, build, tests, integration, QA gate, and deployment stages"
    >
      {/* Window chrome */}
      {!bare && <div className="flex items-center gap-2 mb-3" aria-hidden="true">
        <div className="flex gap-1.5 items-center">
          <div className="w-2.5 h-2.5 rounded-full bg-[var(--accent-error)]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[var(--accent-warning)]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[var(--accent-primary)]" />
        </div>
        <span className="text-[11px] font-mono font-semibold text-[var(--text-secondary)] tracking-widest uppercase select-none">
          ci / cd · pipeline
        </span>
      </div>}

      {/* Card */}
      <div className={bare ? 'overflow-x-auto' : 'rounded-2xl border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.07)] bg-[rgb(var(--bg-rgb)_/_0.8)] dark:bg-[rgba(255,255,255,0.03)] overflow-x-auto'}>
        <div className={bare ? 'pt-1' : 'p-3 sm:p-6'}>
          {/* Stage row */}
          <div className="flex items-start justify-between sm:justify-center">
            {STAGES.map((stage, i) => (
              <div key={stage.label} className="flex items-start">
                <PipelineNode
                  label={stage.label}
                  Icon={stage.Icon}
                  status={statuses[i]}
                  reduced={prefersReduced}
                  isDark={isDark}
                />
                {i < N - 1 && (
                  <PipelineConnector
                    active={statuses[i] === 'pass'}
                    reduced={prefersReduced}
                    isDark={isDark}
                    compact={bare}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Status bar */}
          <div
            className="mt-4 pt-3 border-t border-[var(--border-color)] dark:border-[rgba(255,255,255,0.07)]"
            aria-live="polite"
            aria-atomic="true"
          >
            <motion.p
              key={statusText}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25 }}
              className="text-[10px] sm:text-xs font-mono"
              style={{ color: statusColor }}
            >
              {'$ '}{statusText}
            </motion.p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
