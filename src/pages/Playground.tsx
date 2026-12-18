import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Lightbulb, Linkedin, RotateCcw } from 'lucide-react';
import PageShell from './PageShell';
import Shop from '../playground/Shop';
import { AREAS, BUGS, CATEGORIES, findBug, score, type Area, type Category } from '../playground/bugs';
import { pageMeta } from '../lib/seo';
import { track } from '../lib/analytics';

const BEST_KEY = 'bug-hunt-best';

function readBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export default function Playground() {
  const [found, setFound] = useState<string[]>([]);
  const [falseReports, setFalseReports] = useState(0);
  const [hints, setHints] = useState<string[]>([]);
  const [area, setArea] = useState<Area | ''>('');
  const [category, setCategory] = useState<Category | ''>('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [best, setBest] = useState(readBest);
  const [copied, setCopied] = useState(false);
  const [round, setRound] = useState(0);

  const finished = finishedAt !== null;
  const points = score(found.length, falseReports, hints.length);
  const elapsed = startedAt ? Math.max(0, (finishedAt ?? now) - startedAt) : 0;

  useEffect(() => {
    if (!startedAt || finished) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [startedAt, finished]);

  const start = () => {
    if (startedAt) return;
    const t = Date.now();
    setStartedAt(t);
    setNow(t);
  };

  const report = () => {
    if (!area || !category || finished) return;
    start();
    const bug = findBug(area, category);
    if (bug && !found.includes(bug.id)) {
      setFound([...found, bug.id]);
      setFeedback({ ok: true, text: `Found it: ${bug.title}.` });
      track('bug_found', { bug: bug.id, count: found.length + 1 });
      if (found.length + 1 === BUGS.length) finish(found.length + 1);
    } else if (bug) {
      setFeedback({ ok: false, text: 'You already reported that one.' });
    } else {
      setFalseReports((n) => n + 1);
      const sameArea = BUGS.some((b) => b.area === area && !found.includes(b.id));
      setFeedback({
        ok: false,
        text: sameArea
          ? 'There is a planted bug in that area, but not of that kind. Look again and pick a different category. (−2)'
          : 'No planted bug matches that. Keep exploring. (−2)',
      });
    }
    setArea('');
    setCategory('');
  };

  const hint = () => {
    const next = BUGS.find((b) => !found.includes(b.id) && !hints.includes(b.id));
    if (!next) return;
    start();
    setHints([...hints, next.id]);
  };

  const finish = (foundCount = found.length) => {
    const end = Date.now();
    setFinishedAt(end);
    const final = score(foundCount, falseReports, hints.length);
    if (final > best) {
      setBest(final);
      try {
        localStorage.setItem(BEST_KEY, String(final));
      } catch {
        /* ignore */
      }
    }
    track('hunt_finished', { found: foundCount, score: final, seconds: startedAt ? Math.round((end - startedAt) / 1000) : 0 });
  };

  const reset = () => {
    setFound([]);
    setFalseReports(0);
    setHints([]);
    setFeedback(null);
    setStartedAt(null);
    setFinishedAt(null);
    setRound((r) => r + 1);
  };

  const share = [
    `🐞 I found ${found.length}/${BUGS.length} planted bugs in the Bug Hunt (score ${points}, ${fmt(elapsed)}).`,
    'Can you beat it? https://joshisurya.com.np/playground',
  ].join('\n');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(share);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
      track('share', { channel: 'copy', from: 'playground' });
    } catch {
      /* ignore */
    }
  };

  return (
    <PageShell
      meta={pageMeta('/playground')}
      eyebrow={`Bug Hunt · ${BUGS.length} planted bugs`}
      wide
      intro={
        <p>
          This little bookshop has {BUGS.length} bugs planted on purpose. Use it like a tester: search, sort, change quantities, apply the coupon, sign up,
          place an order, track it. When something is wrong, report the area and the kind of bug.
        </p>
      }
    >
      <div className="hunt-layout">
        <Shop key={round} onInteract={start} />

        <aside className="hunt-side stack">
          <div className="card stack">
            <div className="quiz-stats">
              <div className="quiz-stat"><div className="quiz-stat__v">{found.length}/{BUGS.length}</div><div className="quiz-stat__l">Found</div></div>
              <div className="quiz-stat"><div className="quiz-stat__v">{points}</div><div className="quiz-stat__l">Score</div></div>
              <div className="quiz-stat"><div className="quiz-stat__v mono" style={{ fontSize: '1.4rem' }}>{fmt(elapsed)}</div><div className="quiz-stat__l">Time</div></div>
            </div>
            <div className="progress" aria-hidden="true"><span style={{ width: `${(found.length / BUGS.length) * 100}%` }} /></div>
            {best > 0 && <p className="muted small">Your best score: {best}</p>}
          </div>

          {!finished && (
            <div className="card stack">
              <p className="card-title">Report a bug</p>
              <label className="block">
                <span className="in-label">Where?</span>
                <select className="in-select" value={area} onChange={(e) => setArea(e.target.value as Area)}>
                  <option value="">Choose an area…</option>
                  {Object.entries(AREAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="in-label">What kind of bug?</span>
                <select className="in-select" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
                  <option value="">Choose a category…</option>
                  {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <div className="toolbar">
                <button type="button" className="btn btn--primary btn--sm" disabled={!area || !category} onClick={report}>Report bug</button>
                <button type="button" className="btn btn--ghost btn--sm" onClick={hint} disabled={hints.length + found.length >= BUGS.length}>
                  <Lightbulb className="w-4 h-4" /> Hint (−3)
                </button>
              </div>
              {feedback && <div className={`notice ${feedback.ok ? 'notice--ok' : 'notice--bad'}`} aria-live="polite">{feedback.text}</div>}
              {hints.filter((h) => !found.includes(h)).map((h) => {
                const b = BUGS.find((x) => x.id === h)!;
                return <div key={h} className="notice"><strong>Hint:</strong> {b.hint}</div>;
              })}
              <p className="muted small">Wrong reports cost 2 points, so test before you report.</p>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => finish()}>I’m done, show me all the bugs</button>
            </div>
          )}

          {finished && (
            <div className="card stack">
              <p className="card-title">You found {found.length} of {BUGS.length} bugs</p>
              <pre className="output">{share}</pre>
              <div className="toolbar">
                <button type="button" className="btn btn--primary btn--sm" onClick={copy}>
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied' : 'Copy result'}
                </button>
                <a
                  className="btn btn--ghost btn--sm"
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent('https://joshisurya.com.np/playground')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track('share', { channel: 'linkedin', from: 'playground' })}
                >
                  <Linkedin className="w-4 h-4" /> Share
                </a>
                <button type="button" className="btn btn--ghost btn--sm" onClick={reset}><RotateCcw className="w-4 h-4" /> Play again</button>
              </div>
            </div>
          )}

          <div className="card stack">
            <p className="card-title">{finished ? 'Every planted bug' : 'Bugs you’ve found'}</p>
            <div className="bug-log">
              {(finished ? BUGS : BUGS.filter((b) => found.includes(b.id))).map((b) => (
                <div key={b.id} className={`bug-log__item ${found.includes(b.id) ? 'is-found' : 'is-miss'}`}>
                  <strong>{found.includes(b.id) ? '✓' : '✗'} {b.title}</strong>
                  <div className="muted small" style={{ marginTop: 4 }}>{AREAS[b.area]} · {CATEGORIES[b.category]}</div>
                  {finished && (
                    <>
                      <p style={{ marginTop: 6 }}>{b.explanation}</p>
                      <p className="small" style={{ marginTop: 6, color: 'var(--accent)' }}>Lesson: {b.lesson}</p>
                    </>
                  )}
                </div>
              ))}
              {!finished && found.length === 0 && <p className="muted small">Nothing yet. Start by searching for a book.</p>}
            </div>
          </div>

          <div className="card">
            <p className="muted small">
              Want to write these up properly? Use the <Link className="accent" to="/tools/bug-report-formatter">bug report formatter</Link>.
            </p>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}
