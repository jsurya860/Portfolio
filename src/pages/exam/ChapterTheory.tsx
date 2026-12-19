import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Printer } from 'lucide-react';
import PageShell from '../PageShell';
import NotFound from '../NotFound';
import MiniMarkdown from './MiniMarkdown';
import { pageMeta } from '../../lib/seo';
import { CHAPTERS, chapterPool, type Chapter } from '../../exam/exam';
import { loadStudied, saveStudied, theoryFor } from '../../exam/theory';

function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-90px 0px -60% 0px' },
    );
    els.forEach((e) => obs.observe(e));
    return () => obs.disconnect();
  }, [ids]);
  return active;
}

export default function ChapterTheoryPage() {
  const { chapterId = '' } = useParams();
  const m = /^chapter-([1-6])$/.exec(chapterId);
  if (!m) return <NotFound />;
  return <Theory key={chapterId} n={Number(m[1]) as Chapter} />;
}

function Theory({ n }: { n: Chapter }) {
  const c = CHAPTERS[n - 1];
  const theory = theoryFor(n);
  const ids = useMemo(() => theory.sections.map((s) => s.id), [theory]);
  const active = useActiveSection(ids);
  const [studied, setStudied] = useState<string[]>(() => loadStudied());
  const done = theory.sections.filter((s) => studied.includes(s.id)).length;
  const allDone = done === theory.sections.length;
  const next = n < 6 ? CHAPTERS[n] : null;
  const prev = n > 1 ? CHAPTERS[n - 2] : null;

  const toggle = (id: string) => {
    const nextIds = studied.includes(id) ? studied.filter((x) => x !== id) : [...studied, id];
    saveStudied(nextIds);
    setStudied(nextIds);
  };

  return (
    <PageShell
      meta={pageMeta(`/exam/resources/chapter-${n}`)}
      eyebrow={`Chapter ${n} theory · ${c.weight} of 40 exam questions`}
      wide
      intro={<p>{theory.summary} Read each section, tick it off, then test yourself with the chapter practice set.</p>}
    >
      <div className="res-layout">
        <nav className="res-side no-print" aria-label="Sections in this chapter">
          <div><p className="in-label res-side__group">Chapter {n} · {done}/{theory.sections.length} studied</p></div>
          <div className="theory-progress progress" aria-hidden="true"><span style={{ width: `${(done / theory.sections.length) * 100}%` }} /></div>
          {theory.sections.map((s) => (
            <div key={s.id}>
              <a href={`#${s.id}`} className={`theory-toc ${active === s.id ? 'is-active' : ''}`}>
                <span className={`theory-tick ${studied.includes(s.id) ? 'is-done' : ''}`} aria-hidden="true">
                  {studied.includes(s.id) && <Check className="w-3 h-3" />}
                </span>
                <span className="mono small theory-toc__num">{s.num}</span>
                <span>{s.title}</span>
              </a>
            </div>
          ))}
          <div><p className="in-label res-side__group">Then</p></div>
          <div>
            <Link to={`/exam/chapter-${n}`} className="theory-toc">
              <ArrowRight className="theory-arrow" aria-hidden="true" />
              <span>Practise Chapter {n}</span>
            </Link>
          </div>
          <div>
            <Link to="/exam/resources" className="theory-toc">
              <ArrowRight className="theory-arrow" aria-hidden="true" />
              <span>All chapters</span>
            </Link>
          </div>
          <button type="button" className="btn btn--ghost btn--sm res-side__print" onClick={() => window.print()}>
            <Printer className="w-4 h-4" /> Print / save PDF
          </button>
        </nav>

        <div className="res-content">
          {theory.sections.map((s) => {
            const isDone = studied.includes(s.id);
            return (
              <section key={s.id} id={s.id} className="card res-section theory-section">
                <p className="in-label">Section {s.num}</p>
                <h2 className="card-title res-h2">{s.title}</h2>
                <div className="res-body">
                  <MiniMarkdown source={s.body} />
                </div>
                <div className="theory-section__foot no-print">
                  <button
                    type="button"
                    className={`btn btn--sm ${isDone ? 'btn--ghost' : 'btn--primary'}`}
                    onClick={() => toggle(s.id)}
                    aria-pressed={isDone}
                  >
                    <Check className="w-4 h-4" /> {isDone ? 'Studied' : 'Mark as studied'}
                  </button>
                </div>
              </section>
            );
          })}

          <section className="card theory-cta no-print">
            <div>
              <p className="in-label">{allDone ? 'Theory complete' : `${done} of ${theory.sections.length} sections studied`}</p>
              <p className="card-title" style={{ marginTop: 6 }}>Now test yourself on Chapter {n}</p>
              <p className="muted" style={{ marginTop: 8, lineHeight: 1.6 }}>
                {chapterPool(n).length} untimed questions from this chapter, shuffled, with an explanation for every answer. Aim for 65% or more before moving on.
              </p>
            </div>
            <div className="toolbar">
              <Link className="btn btn--primary" to={`/exam/chapter-${n}`}>Practise Chapter {n}</Link>
              {next && (
                <Link className="btn btn--ghost" to={`/exam/resources/chapter-${next.n}`}>
                  Next: Chapter {next.n} <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              {!next && <Link className="btn btn--ghost" to="/exam">Take a full mock exam</Link>}
            </div>
          </section>

          <nav className="theory-pager no-print" aria-label="Chapters">
            {prev ? (
              <Link to={`/exam/resources/chapter-${prev.n}`} className="theory-pager__link">
                <span className="in-label"><ArrowLeft className="w-3 h-3 inline" /> Previous</span>
                <span>Chapter {prev.n}: {prev.title}</span>
              </Link>
            ) : <span />}
            {next && (
              <Link to={`/exam/resources/chapter-${next.n}`} className="theory-pager__link theory-pager__link--next">
                <span className="in-label">Next <ArrowRight className="w-3 h-3 inline" /></span>
                <span>Chapter {next.n}: {next.title}</span>
              </Link>
            )}
          </nav>
        </div>
      </div>
    </PageShell>
  );
}
