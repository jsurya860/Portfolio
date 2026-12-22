import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Medal, Search, Star, WifiOff } from 'lucide-react';
import PageShell from './PageShell';
import { BOARD_EVENT, fetchLeaderboard, type BoardRow, type Period } from '../lib/huntApi';
import { pageMeta } from '../lib/seo';
import '../hunt/hunt.css';
import '../hunt/map/map.css';

/** The server caps the board at 100 places. */
const LIMIT = 100;
const PAGE = 25;

/** Every tester on the Bug Hunt board, with search and the full stats. */
export default function HuntLeaderboard() {
  const [period, setPeriod] = useState<Period>('all');
  const [rows, setRows] = useState<BoardRow[] | null | undefined>(undefined);
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    let alive = true;
    const load = () => fetchLeaderboard(period, LIMIT).then((r) => alive && setRows(r));
    setRows(undefined);
    setShown(PAGE);
    load();
    window.addEventListener(BOARD_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(BOARD_EVENT, load);
    };
  }, [period]);

  const me = rows?.find((r) => r.is_me);
  const q = query.trim().toLowerCase();
  const list = useMemo(() => (rows ?? []).filter((r) => r.place <= LIMIT && (!q || r.nickname.toLowerCase().includes(q))), [rows, q]);
  const visible = q ? list : list.slice(0, shown);
  // Outside the top 100, your own row still shows at the end.
  const pinMe = me && !visible.includes(me) && !q;

  return (
    <PageShell
      meta={pageMeta('/playground/leaderboard')}
      wide
      intro={<p>Every tester on the Bug Hunt board. Points are the sum of your best run in each hunt, and every confirmed bug counts straight away.</p>}
    >
      <Link to="/playground" className="hl-back"><ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to Bug Hunt</Link>

      <section className="hb-board hl-board" aria-labelledby="hl-title">
        <header className="hb-board__head">
          <h2 id="hl-title">Top Testers {rows && <span className="muted small">· {(rows ?? []).filter((r) => r.place <= LIMIT).length} testers</span>}</h2>
          <div className="hl-tools">
            <label className="hl-search">
              <Search className="w-4 h-4" aria-hidden="true" />
              <span className="sr-only">Find a tester</span>
              <input type="search" placeholder="Find a tester" value={query} onChange={(e) => setQuery(e.target.value)} maxLength={20} />
            </label>
            <div className="hm-toggle" role="group" aria-label="Period">
              <button type="button" aria-pressed={period === 'all'} onClick={() => setPeriod('all')}>All time</button>
              <button type="button" aria-pressed={period === 'week'} onClick={() => setPeriod('week')}>This week</button>
            </div>
          </div>
        </header>

        {me && (
          <p className="hl-me">
            You’re <strong>#{me.place}</strong> {period === 'week' ? 'this week' : 'overall'} with <strong>{me.score}</strong> pts.
          </p>
        )}

        {rows === undefined && <p className="muted small">Loading…</p>}
        {rows === null && (
          <p className="hb-empty"><WifiOff className="w-4 h-4" aria-hidden="true" /> The leaderboard is offline right now. Try again in a minute.</p>
        )}
        {rows && !list.length && (
          <p className="hb-empty">
            {q ? `No tester matches “${query.trim()}”.` : period === 'week' ? 'No scores this week yet.' : 'No scores yet.'}{' '}
            {!q && <Link to="/playground">Play a hunt</Link>}
          </p>
        )}

        {rows && list.length > 0 && (
          <div className="hl-table-wrap">
            <table className="hl-table">
              <thead>
                <tr>
                  <th scope="col" className="hl-num">#</th>
                  <th scope="col">Tester</th>
                  <th scope="col" className="hl-num">Cleared</th>
                  <th scope="col" className="hl-num hl-opt">Bugs</th>
                  <th scope="col" className="hl-num hl-opt">Perfect</th>
                  <th scope="col" className="hl-num">Points</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => <TableRow key={r.nickname} r={r} />)}
                {pinMe && (
                  <>
                    <tr className="hl-gap" aria-hidden="true"><td colSpan={6}>…</td></tr>
                    <TableRow r={me} />
                  </>
                )}
              </tbody>
            </table>
          </div>
        )}

        {!q && list.length > shown && (
          <button type="button" className="btn btn--ghost btn--sm hl-more" onClick={() => setShown(shown + PAGE)}>
            Show {Math.min(PAGE, list.length - shown)} more
          </button>
        )}
      </section>
    </PageShell>
  );
}

function TableRow({ r }: { r: BoardRow }) {
  return (
    <tr className={`${r.is_me ? 'is-me' : ''} ${r.place <= 3 ? `is-top${r.place}` : ''}`}>
      <td className="hl-num hl-place">{r.place <= 3 ? <Medal className="w-4 h-4" aria-label={`Place ${r.place}`} /> : r.place}</td>
      <td className="hl-name">{r.nickname}{r.is_me && <span className="hb-you">you</span>}</td>
      <td className="hl-num">{r.levels}</td>
      <td className="hl-num hl-opt">{r.bugs}</td>
      <td className="hl-num hl-opt">{r.perfect ? <><Star className="w-3.5 h-3.5" aria-hidden="true" /> {r.perfect}</> : '–'}</td>
      <td className="hl-num hl-score">{r.score}</td>
    </tr>
  );
}
