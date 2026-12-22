import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bug,
  ClipboardCheck,
  Github,
  HelpCircle,
  Home,
  Linkedin,
  Mail,
  Menu,
  Terminal,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import './site-base.css';
import './pages.css';
import { useSeo, type PageMeta } from '../lib/seo';
import ThemeToggle from '../components/ThemeToggle';

const SOCIAL: { id: string; platform: string; url: string; Icon: LucideIcon }[] = [
  { id: 'linkedin', platform: 'LinkedIn', url: 'https://linkedin.com/in/jsurya860', Icon: Linkedin },
  { id: 'github', platform: 'GitHub', url: 'https://github.com/jsurya860', Icon: Github },
  { id: 'email', platform: 'Email', url: 'mailto:jsurya860@gmail.com', Icon: Mail },
];

const HUB_ICONS: Record<string, LucideIcon> = {
  '/daily': HelpCircle,
  '/exam': ClipboardCheck,
  '/exam/resources': BookOpen,
  '/tools': Wrench,
  '/playground': Bug,
};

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
    <aside className="author-cta" aria-label="About the author">
      <div className="author-cta__who">
        <div className="author-cta__mono" aria-hidden="true"><span>SJ</span></div>
        <div className="author-cta__body">
          <p className="author-cta__by">Built by</p>
          <p className="author-cta__name">Surya Joshi, QA Engineer</p>
          <p className="author-cta__text">
            I test web apps, APIs and business systems for a living. These tools and questions come from that work.
          </p>
        </div>
      </div>
      <div className="author-cta__actions">
        <Link className="btn btn--primary" to="/">See my work <ArrowRight className="w-4 h-4" aria-hidden="true" /></Link>
        <a className="btn btn--ghost" href="mailto:jsurya860@gmail.com">Hire me</a>
      </div>
    </aside>
  );
}

/** Same layout as the homepage footer: brand and socials, then links and status. */
function ShellFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="shell-footer">
      <div className="container">
        <div className="shell-footer__main">
          <div className="shell-footer__brand">
            <Link to="/" className="shell-footer__name">
              <span className="shell-footer__mark" aria-hidden="true"><Terminal className="w-3.5 h-3.5" /></span>
              Surya Joshi
            </Link>
            <p className="shell-footer__tag">QA Engineer. Free daily practice and tools for software testers.</p>
          </div>
          <div className="shell-footer__social">
            <Link to="/" className="icon-btn" aria-label="Portfolio" title="Portfolio"><Home className="w-4 h-4" /></Link>
            {SOCIAL.map(({ id, platform, url, Icon }) => (
              <a
                key={id}
                href={url}
                className="icon-btn"
                aria-label={platform}
                title={platform}
                target={url.startsWith('mailto:') ? undefined : '_blank'}
                rel="noopener noreferrer"
              >
                <Icon className="w-4 h-4" />
              </a>
            ))}
          </div>
        </div>
        <div className="shell-footer__bottom">
          <span>© {year} Surya Joshi</span>
          <nav aria-label="Learn" className="shell-footer__links">
            {HUB_LINKS.map((l) => {
              const Icon = HUB_ICONS[l.to] ?? HelpCircle;
              return (
                <Link key={l.to} to={l.to}>
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {l.label}
                </Link>
              );
            })}
          </nav>
          <span className="shell-footer__status"><span className="status-dot" />All tests passing</span>
        </div>
      </div>
    </footer>
  );
}

/** Homepage heading style: last word in the accent colour. */
function PageTitle({ text }: { text: string }) {
  const cut = text.lastIndexOf(' ');
  return (
    <>
      <h1 className="page-title">
        {cut > 0 ? <>{text.slice(0, cut + 1)}<span className="page-title__accent">{text.slice(cut + 1)}</span></> : text}
      </h1>
    </>
  );
}

export default function PageShell({ meta, intro, art, children, wide = false, hideCta = false, hideHead = false }: {
  meta: PageMeta;
  intro?: ReactNode;
  /** Decorative artwork shown beside the title (hidden from screen readers). */
  art?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  hideCta?: boolean;
  /** Skip the page title block (used by full-screen experiences like a Bug Hunt mission). */
  hideHead?: boolean;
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
          {!hideHead && (
            <header className={art ? 'page-head has-art' : 'page-head'}>
              <PageTitle text={meta.heading ?? meta.title} />
              {intro && <div className="section-intro">{intro}</div>}
              {art && <div className="page-head__art" aria-hidden="true">{art}</div>}
            </header>
          )}
          {children}
          {!hideCta && <AuthorCta />}
        </div>
      </main>
      <ShellFooter />
      <ThemeToggle />
    </div>
  );
}
