import { useEffect, useState } from 'react';
import { Medal, WifiOff } from 'lucide-react';
import { BOARD_EVENT, fetchLeaderboard, type BoardRow, type Period } from '../lib/huntApi';

/**
 * Top Testers: everyone's points, all-time or this week. Shows the top 5 at
 * first (it sits at the top of the page), with the top 20 one click away.
 * Your own row is pinned when you're outside what's shown.
 */
const SHORT = 5;
export default function Leaderboard() {
  const [period, setPeriod] = useState<Period>('all');
  const [more, setMore] = useState(false);
  const [rows, setRows] = useState<BoardRow[] | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    const load = () => fetchLeaderboard(period).then((r) => alive && setRows(r));
    setRows(undefined);
    load();
    window.addEventListener(BOARD_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(BOARD_EVENT, load);
    };
  }, [period]);

  const limit = more ? 20 : SHORT;
  const all = rows?.filter((r) => r.place <= 20) ?? [];
  const top = all.slice(0, limit);
  const me = rows?.find((r) => r.is_me && !top.includes(r));

  return (
    <section className="hb-board" aria-labelledby="hb-board-title">
      <header className="hb-board__head">
        <h2 id="hb-board-title">Top Testers</h2>
        <div className="hm-toggle" role="group" aria-label="Period">
          <button type="button" aria-pressed={period === 'all'} onClick={() => setPeriod('all')}>All time</button>
          <button type="button" aria-pressed={period === 'week'} onClick={() => setPeriod('week')}>This week</button>
        </div>
      </header>

      {rows === undefined && <p className="muted small">Loading…</p>}
      {rows === null && (
        <p className="hb-empty"><WifiOff className="w-4 h-4" aria-hidden="true" /> The leaderboard is offline right now. Your progress is still saved in this browser.</p>
      )}
      {rows && !top.length && (
        <p className="hb-empty">{period === 'week' ? 'No scores this week yet.' : 'No scores yet.'} Report a bug and you’re first: every confirmed bug counts straight away.</p>
      )}
      {rows && top.length > 0 && (
        <ol className="hb-rows">
          {top.map((r) => <Row key={r.nickname} r={r} />)}
          {me && (
            <>
              <li className="hb-gap" aria-hidden="true">…</li>
              <Row r={me} />
            </>
          )}
        </ol>
      )}
      {all.length > SHORT && (
        <button type="button" className="hb-link hb-more" onClick={() => setMore(!more)} aria-expanded={more}>
          {more ? 'Show top 5' : `Show top ${Math.min(20, all.length)}`}
        </button>
      )}
    </section>
  );
}

function Row({ r }: { r: BoardRow }) {
  return (
    <li className={`hb-row ${r.is_me ? 'is-me' : ''} ${r.place <= 3 ? `is-top is-top${r.place}` : ''}`}>
      <span className="hb-row__place">
        {r.place <= 3 ? <Medal className="w-4 h-4" aria-label={`Place ${r.place}`} /> : r.place}
      </span>
      <span className="hb-row__name">{r.nickname}{r.is_me && <span className="hb-you">you</span>}</span>
      <span className="hb-row__meta">{r.levels} {r.levels === 1 ? 'level' : 'levels'} · {r.bugs} bugs{r.perfect ? ` · ${r.perfect}★` : ''}</span>
      <strong className="hb-row__score">{r.score}</strong>
    </li>
  );
}
