import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import '@fontsource-variable/inter';
import './site-base.css';
import './pages.css';
import { useSeo, type PageMeta } from '../lib/seo';
import ThemeToggle from '../components/ThemeToggle';

const SOCIAL = [
  { id: 'linkedin', platform: 'LinkedIn', url: 'https://linkedin.com/in/jsurya860' },
  { id: 'github', platform: 'GitHub', url: 'https://github.com/jsurya860' },
  { id: 'email', platform: 'Email', url: 'mailto:jsurya860@gmail.com' },
];

const HUB_LINKS: { to: string; label: string; end?: boolean }[] = [
  { to: '/daily', label: 'Daily' },
  { to: '/exam', label: 'Mock Exam', end: true },
  { to: '/exam/resources', label: 'Exam Resources' },
  { to: '/tools', label: 'Tools' },
  { to: '/playground', label: 'Bug Hunt' },
];

function ShellNav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="site-nav is-shown">
      <nav aria-label="Main" className="site-nav__inner">
        <Link to="/" className="site-nav__brand">Surya Joshi</Link>
        <ul className="site-nav__links">
          {HUB_LINKS.map((l) => (
            <li key={l.to}>
              <NavLink to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'is-active' : '')}>{l.label}</NavLink>
            </li>
          ))}
        </ul>
        <a className="site-nav__cta" href="/assets/docs/surya-cv.pdf" download="surya-cv.pdf">
          Résumé
        </a>
        <button
          type="button"
          className="site-nav__toggle"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </nav>
      {open && (
        <ul className="site-nav__sheet">
          <li><Link to="/" onClick={() => setOpen(false)}>Portfolio</Link></li>
          {HUB_LINKS.map((l) => (
            <li key={l.to}><Link to={l.to} onClick={() => setOpen(false)}>{l.label}</Link></li>
          ))}
        </ul>
      )}
    </header>
  );
}

/** Recruiter funnel shown at the bottom of every learning page. */
export function AuthorCta() {
  return (
    <aside className="author-cta">
      <div>
        <p className="label mb-3">Built by</p>
        <p className="author-cta__name">Surya Joshi, QA Engineer</p>
        <p className="author-cta__text">
          I test web apps, APIs and business systems for a living. These tools and questions come from that work.
        </p>
      </div>
      <div className="author-cta__actions">
        <Link className="btn btn--primary" to="/">See my work</Link>
        <a className="btn btn--ghost" href="mailto:jsurya860@gmail.com">
          Hire me
        </a>
      </div>
    </aside>
  );
}

function ShellFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <p className="footer-brand">Surya Joshi</p>
            <p className="footer-tag">QA Engineer. Free daily practice and tools for software testers.</p>
          </div>
          <div>
            <p className="label mb-4">Learn</p>
            <ul className="footer-links">
              {HUB_LINKS.map((l) => (
                <li key={l.to}><Link to={l.to}>{l.label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="label mb-4">Elsewhere</p>
            <ul className="footer-links">
              <li><Link to="/">Portfolio</Link></li>
              {SOCIAL.map((s) => (
                <li key={s.id}>
                  <a href={s.url} target={s.url.startsWith('mailto:') ? undefined : '_blank'} rel="noopener noreferrer">{s.platform}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {year} Surya Joshi</span>
          <span className="flex items-center gap-2"><span className="status-dot" />All tests passing</span>
        </div>
      </div>
    </footer>
  );
}

/** Homepage heading style: last word in the accent colour, short bar below. */
function PageTitle({ text }: { text: string }) {
  const cut = text.lastIndexOf(' ');
  return (
    <>
      <h1 className="page-title">
        {cut > 0 ? <>{text.slice(0, cut + 1)}<span className="page-title__accent">{text.slice(cut + 1)}</span></> : text}
      </h1>
      <div className="page-title__bar" aria-hidden="true" />
    </>
  );
}

export default function PageShell({ meta, eyebrow, intro, children, wide = false, hideCta = false }: {
  meta: PageMeta;
  eyebrow: string;
  intro?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  hideCta?: boolean;
}) {
  useSeo(meta);
  // Page background on <html>/<body>; colours follow the shared light/dark theme.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('site-root');
    return () => root.classList.remove('site-root');
  }, []);
  return (
    <div className="site page">
      <ShellNav />
      <main className="page-main">
        <div className={wide ? 'container' : 'container-narrow'}>
          <header className="page-head">
            <p className="eyebrow">{eyebrow}</p>
            <PageTitle text={meta.heading ?? meta.title} />
            {intro && <div className="section-intro">{intro}</div>}
          </header>
          {children}
          {!hideCta && <AuthorCta />}
        </div>
      </main>
      <ShellFooter />
      <ThemeToggle />
    </div>
  );
}
