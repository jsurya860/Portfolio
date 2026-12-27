import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Bug, CheckCircle2, ChevronDown, Inbox, Plus, RefreshCw, WifiOff } from 'lucide-react';
import PageShell from './PageShell';
import SignInModal from '../hunt/SignInModal';
import { usePlayer } from '../hunt/usePlayer';
import { WORLDS } from '../hunt/worlds';
import { DIFFICULTIES, SEVERITIES } from '../hunt/types';
import {
  FINDING_POINTS,
  FINDINGS_EVENT,
  fetchBacklog,
  fetchHuntReports,
  fetchMyFindings,
  isHuntAdmin,
  reviewFinding,
  sendFinding,
  type Finding,
  type HuntReport,
  type FindingKind,
  type FindingStatus,
  type FindingWorld,
} from '../lib/huntApi';
import { pageMeta } from '../lib/seo';
import '../hunt/hunt.css';
import '../hunt/map/map.css';

const STATUS: Record<FindingStatus, string> = {
  open: 'Open',
  accepted: 'Accepted',
  fixed: 'Fixed',
  wont_fix: 'Won’t fix',
  duplicate: 'Duplicate',
};
const KIND: Record<FindingKind, string> = { functional: 'Functional', non_functional: 'Non-functional' };

const whereLabel = (w: FindingWorld) => (w === 'site' ? 'This website' : (WORLDS.find((x) => x.id === w)?.product ?? w));
const levelLabel = (l: string | null) => (l ? DIFFICULTIES.find((d) => d.id === l)?.label ?? l : null);
const dateLabel = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/** Real bugs players report outside the planted ones: their own list, and the admin backlog. */
export default function HuntReports() {
  const { player, ready, refresh } = usePlayer();
  const [admin, setAdmin] = useState(false);
  const [tab, setTab] = useState<'mine' | 'backlog'>('mine');
  const [signIn, setSignIn] = useState(false);
  const [writing, setWriting] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!player) { setAdmin(false); return; }
    isHuntAdmin().then((ok) => alive && setAdmin(ok));
    return () => { alive = false; };
  }, [player]);

  const signedIn = !!player?.nickname;

  return (
    <PageShell
      meta={pageMeta('/playground/reports')}
      wide
      intro={
        <p>
          Found something that isn’t one of the planted bugs? Report it here, functional or non-functional, and follow what happens to it. Accepted
          findings earn {FINDING_POINTS} points on Top Testers.
        </p>
      }
    >
      <Link to="/playground" className="hl-back"><ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to Bug Hunt</Link>

      {!ready ? (
        <p className="muted small">Loading…</p>
      ) : !signedIn ? (
        <section className="hr-empty">
          <Inbox className="w-6 h-6" aria-hidden="true" />
          <h2>Sign in to report bugs</h2>
          <p className="muted">Reports need an account, so guests can’t send them. Verify your email once: your reports, their status and any points stay with your Bug Hunt name.</p>
          <button type="button" className="btn btn--primary" onClick={() => setSignIn(true)}>Sign in</button>
        </section>
      ) : (
        <>
          <div className="hr-bar">
            {admin ? (
              <div className="hm-toggle" role="tablist" aria-label="View">
                <button type="button" role="tab" aria-selected={tab === 'mine'} aria-pressed={tab === 'mine'} onClick={() => setTab('mine')}>My reports</button>
                <button type="button" role="tab" aria-selected={tab === 'backlog'} aria-pressed={tab === 'backlog'} onClick={() => setTab('backlog')}>Backlog (admin)</button>
              </div>
            ) : (
              <h2 className="hr-bar__title">My reports</h2>
            )}
            {tab === 'mine' && !writing && (
              <button type="button" className="btn btn--primary btn--sm" onClick={() => setWriting(true)}>
                <Plus className="w-4 h-4" aria-hidden="true" /> New report
              </button>
            )}
          </div>

          {tab === 'mine' ? (
            <>
              {writing && <ReportForm onDone={() => setWriting(false)} />}
              <MyReports />
              <HuntHistory />
            </>
          ) : (
            <Backlog />
          )}
        </>
      )}

      {signIn && (
        <SignInModal player={player} allowGuest={false} onClose={() => setSignIn(false)} onSignedIn={() => { refresh(); setSignIn(false); }} />
      )}
    </PageShell>
  );
}

// ── New report ──

function ReportForm({ onDone }: { onDone: () => void }) {
  const [f, setF] = useState({
    world: 'functional' as FindingWorld,
    kind: 'functional' as FindingKind,
    severity: '',
    title: '',
    steps: '',
    expected: '',
    actual: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (patch: Partial<typeof f>) => { setF({ ...f, ...patch }); setError(''); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (f.title.trim().length < 3) return setError('Give it a short title (at least 3 characters).');
    if (!f.actual.trim()) return setError('Say what actually happens.');
    setBusy(true);
    const res = await sendFinding({ ...f, severity: f.severity || null, level: null });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    onDone();
  };

  return (
    <form className="hr-form" onSubmit={submit}>
      <h3>New report</h3>
      <div className="hr-form__row">
        <label className="hs-field">
          <span>Where</span>
          <select className="hr-input" value={f.world} onChange={(e) => set({ world: e.target.value as FindingWorld })}>
            {WORLDS.map((w) => <option key={w.id} value={w.id}>{w.product} ({w.name} hunts)</option>)}
            <option value="site">This website</option>
          </select>
        </label>
        <div className="hs-field">
          <span>Type</span>
          <div className="hs-miss__kind" role="radiogroup" aria-label="Type">
            {(Object.keys(KIND) as FindingKind[]).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={f.kind === k} className={f.kind === k ? 'is-on' : ''} onClick={() => set({ kind: k })}>{KIND[k]}</button>
            ))}
          </div>
        </div>
      </div>
      <label className="hs-field">
        <span>Title</span>
        <input className="hr-input" value={f.title} onChange={(e) => set({ title: e.target.value })} maxLength={120} placeholder="What is wrong, in one line" />
      </label>
      <div className="hs-field">
        <span>Severity</span>
        <div className="hs-sev" role="radiogroup" aria-label="Severity">
          {SEVERITIES.map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={f.severity === s.id} className={`hs-sev--${s.id} ${f.severity === s.id ? 'is-on' : ''}`} onClick={() => set({ severity: f.severity === s.id ? '' : s.id })}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <label className="hs-field">
        <span>Steps to reproduce</span>
        <textarea className="hr-input" rows={4} value={f.steps} onChange={(e) => set({ steps: e.target.value })} maxLength={2000} placeholder={'1. Open …\n2. Click …'} />
      </label>
      <div className="hr-form__row">
        <label className="hs-field">
          <span>Expected</span>
          <textarea className="hr-input" rows={3} value={f.expected} onChange={(e) => set({ expected: e.target.value })} maxLength={1000} />
        </label>
        <label className="hs-field">
          <span>Actual</span>
          <textarea className="hr-input" rows={3} value={f.actual} onChange={(e) => set({ actual: e.target.value })} maxLength={1000} />
        </label>
      </div>
      {error && <p className="hs-card__warn" role="alert">{error}</p>}
      <div className="hr-form__foot">
        <button type="submit" className="btn btn--primary btn--sm" disabled={busy}><Bug className="w-4 h-4" aria-hidden="true" /> {busy ? 'Sending…' : 'Send report'}</button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={onDone} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

// ── My reports ──

function useFindings(load: () => Promise<Finding[] | null>) {
  const [rows, setRows] = useState<Finding[] | null | undefined>(undefined);
  const reload = useCallback(() => { load().then(setRows); }, [load]);
  useEffect(() => {
    reload();
    window.addEventListener(FINDINGS_EVENT, reload);
    return () => window.removeEventListener(FINDINGS_EVENT, reload);
  }, [reload]);
  return { rows, reload };
}

function MyReports() {
  const { rows } = useFindings(fetchMyFindings);
  const points = (rows ?? []).reduce((s, r) => s + r.points, 0);
  const count = (st: FindingStatus) => (rows ?? []).filter((r) => r.status === st).length;

  if (rows === undefined) return <p className="muted small">Loading your reports…</p>;
  if (rows === null) return <p className="hb-empty"><WifiOff className="w-4 h-4" aria-hidden="true" /> Your reports can’t be loaded right now. Try again in a minute.</p>;

  return (
    <section aria-label="My reports">
      <dl className="hr-sum">
        <div><dt>Sent</dt><dd>{rows.length}</dd></div>
        <div><dt>Open</dt><dd>{count('open')}</dd></div>
        <div><dt>Accepted</dt><dd>{count('accepted') + count('fixed')}</dd></div>
        <div><dt>Points earned</dt><dd>{points}</dd></div>
      </dl>
      {!rows.length ? (
        <p className="hb-empty">No reports yet. Send one with <strong>New report</strong>, or from a hunt when a report isn’t one of the planted bugs.</p>
      ) : (
        <ul className="hr-list">
          {rows.map((r) => <FindingCard key={r.id} r={r} />)}
        </ul>
      )}
    </section>
  );
}

function FindingCard({ r, children }: { r: Finding; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={`hr-card is-${r.status}`}>
      <button type="button" className="hr-card__head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className={`hr-status hr-status--${r.status}`}>{STATUS[r.status]}</span>
        <span className="hr-card__title">{r.title}</span>
        {r.points > 0 && <span className="hr-points">+{r.points}</span>}
        <ChevronDown className="w-4 h-4 hr-card__chev" aria-hidden="true" />
      </button>
      <p className="hr-meta">
        {r.nickname && <><strong>{r.nickname}</strong> · </>}
        {KIND[r.kind]} · {whereLabel(r.world)}{levelLabel(r.level) ? ` (${levelLabel(r.level)})` : ''}
        {r.severity ? ` · ${SEVERITIES.find((s) => s.id === r.severity)?.label ?? r.severity}` : ''} · {dateLabel(r.created_at)}
      </p>
      {r.admin_note && !open && <p className="hr-note"><CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> {r.admin_note}</p>}
      {open && (
        <div className="hr-detail">
          {r.target && <p><b>Where on the page</b> {r.target}</p>}
          {r.steps && <div><b>Steps</b><pre>{r.steps}</pre></div>}
          {r.expected && <div><b>Expected</b><p>{r.expected}</p></div>}
          {r.actual && <div><b>Actual</b><p>{r.actual}</p></div>}
          {r.admin_note && <p className="hr-note"><CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> {r.admin_note}</p>}
          {children}
        </div>
      )}
    </li>
  );
}

// ── Report history: planted bugs reported in the hunts ──

function HuntHistory() {
  const [rows, setRows] = useState<HuntReport[] | null | undefined>(undefined);
  useEffect(() => { fetchHuntReports().then(setRows); }, []);
  if (rows === undefined) return null;

  return (
    <section className="hr-history" aria-labelledby="hr-history-title">
      <h2 id="hr-history-title" className="hr-bar__title">Bug Hunt history {rows && <span className="muted small">· {rows.length} confirmed</span>}</h2>
      <p className="muted small">Every planted bug you’ve reported, once each. A bug you’ve reported can’t be reported again when you replay its level.</p>
      {rows === null ? (
        <p className="hb-empty"><WifiOff className="w-4 h-4" aria-hidden="true" /> Your history can’t be loaded right now.</p>
      ) : !rows.length ? (
        <p className="hb-empty">No confirmed bugs yet. <Link to="/playground">Play a hunt</Link></p>
      ) : (
        <ul className="hr-list">
          {rows.map((r) => {
            const w = WORLDS.find((x) => x.id === r.world);
            const bug = w?.bugs.find((b) => b.id === r.bug_id);
            return (
              <li key={`${r.world}:${r.level}:${r.bug_id}`} className="hr-card">
                <div className="hr-card__head">
                  <span className="hr-status hr-status--fixed">+{r.bonus}/5</span>
                  <span className="hr-card__title">{bug?.title ?? r.bug_id}</span>
                </div>
                <p className="hr-meta">
                  {w?.product ?? r.world} · {levelLabel(r.level)} · {dateLabel(r.created_at)}
                  {r.title && <> · your title: “{r.title}”</>}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

// ── Admin backlog ──

function Backlog() {
  const { rows, reload } = useFindings(fetchBacklog);
  const [filter, setFilter] = useState<FindingStatus | 'all'>('open');
  const list = useMemo(() => (rows ?? []).filter((r) => filter === 'all' || r.status === filter), [rows, filter]);
  const count = (st: FindingStatus | 'all') => (rows ?? []).filter((r) => st === 'all' || r.status === st).length;

  if (rows === undefined) return <p className="muted small">Loading the backlog…</p>;
  if (rows === null) return <p className="hb-empty"><WifiOff className="w-4 h-4" aria-hidden="true" /> The backlog can’t be loaded. Has the findings migration been run?</p>;

  return (
    <section aria-label="Backlog">
      <div className="hr-filters" role="group" aria-label="Status">
        {(['open', 'accepted', 'fixed', 'wont_fix', 'duplicate', 'all'] as const).map((st) => (
          <button key={st} type="button" aria-pressed={filter === st} className={filter === st ? 'is-on' : ''} onClick={() => setFilter(st)}>
            {st === 'all' ? 'All' : STATUS[st]} <span>{count(st)}</span>
          </button>
        ))}
        <button type="button" className="hr-filters__reload" onClick={reload} aria-label="Reload"><RefreshCw className="w-4 h-4" /></button>
      </div>
      {!list.length ? (
        <p className="hb-empty">Nothing here.</p>
      ) : (
        <ul className="hr-list">
          {list.map((r) => (
            <FindingCard key={r.id} r={r}>
              <Review r={r} />
            </FindingCard>
          ))}
        </ul>
      )}
    </section>
  );
}

function Review({ r }: { r: Finding }) {
  const [status, setStatus] = useState<FindingStatus>(r.status);
  const [points, setPoints] = useState(r.points);
  const [note, setNote] = useState(r.admin_note);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const scored = status === 'accepted' || status === 'fixed';

  const pick = (st: FindingStatus) => {
    setStatus(st);
    if ((st === 'accepted' || st === 'fixed') && points === 0) setPoints(FINDING_POINTS);
    if (st !== 'accepted' && st !== 'fixed') setPoints(0);
  };
  const save = async () => {
    setState('saving');
    setState((await reviewFinding(r.id, { status, points: scored ? points : 0, admin_note: note })) ? 'saved' : 'error');
  };

  return (
    <div className="hr-review">
      <div className="hr-filters" role="radiogroup" aria-label="Set status">
        {(Object.keys(STATUS) as FindingStatus[]).map((st) => (
          <button key={st} type="button" role="radio" aria-checked={status === st} className={status === st ? 'is-on' : ''} onClick={() => pick(st)}>{STATUS[st]}</button>
        ))}
      </div>
      <div className="hr-form__row">
        <label className="hs-field">
          <span>Points</span>
          <input className="hr-input" type="number" min={0} max={100} value={points} disabled={!scored} onChange={(e) => setPoints(Number(e.target.value) || 0)} />
        </label>
        <label className="hs-field">
          <span>Note to the tester</span>
          <input className="hr-input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Thanks! Fixed in the next release." />
        </label>
      </div>
      <div className="hr-form__foot">
        <button type="button" className="btn btn--primary btn--sm" onClick={save} disabled={state === 'saving'}>{state === 'saving' ? 'Saving…' : 'Save'}</button>
        {state === 'saved' && <span className="muted small">Saved.</span>}
        {state === 'error' && <span className="hb-error" role="alert">Couldn’t save. Are you signed in as the admin?</span>}
      </div>
    </div>
  );
}
