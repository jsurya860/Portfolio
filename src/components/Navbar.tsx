import { useEffect, useState } from 'react';
import { Menu, Send, X } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

const LINKS = [
  { label: 'Home', id: 'home' },
  { label: 'About', id: 'about' },
  { label: 'Experience', id: 'experience' },
  { label: 'Projects', id: 'projects' },
  { label: 'Practice', id: 'practice' },
  { label: 'Certificates', id: 'certifications' },
];

function go(id: string) {
  if (id === 'home') window.scrollTo({ top: 0, behavior: 'smooth' });
  else document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

/** Homepage top bar: monogram, section links, "Let's talk". Turns solid once you scroll. */
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('home');
  const [scrolled, setScrolled] = useState(false);

  const [hidden, setHidden] = useState(false);

  // Solid once scrolled; slides away while scrolling down, comes back on any scroll up.
  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (Math.abs(y - last) > 6) {
        setHidden(y > last && y > 120);
        last = y;
      }
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const els = [...LINKS.map((l) => l.id), 'contact'].map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const pick = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    go(id);
  };

  return (
    <header
      className={`home-nav ${scrolled || open ? 'is-scrolled' : ''} ${hidden && !open ? 'is-hidden' : ''}`}
      onFocusCapture={() => setHidden(false)}
    >
      <nav aria-label="Sections" className="max-w-7xl mx-auto h-16 px-5 sm:px-6 flex items-center justify-between gap-4">
        <a href="#home" onClick={pick('home')} className="flex items-center gap-2.5 shrink-0" aria-label="Surya Joshi, back to top">
          <span className="home-mono" aria-hidden="true">SJ</span>
          <span className="font-bold text-[15px] tracking-tight text-[var(--text-primary)]">Surya Joshi</span>
        </a>

        <div className="hidden lg:flex items-center gap-1">
          {LINKS.map((l) => (
            <a key={l.id} href={`#${l.id}`} onClick={pick(l.id)} className="home-nav__link" aria-current={active === l.id ? 'true' : undefined}>
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <a href="#contact" onClick={pick('contact')} className="home-btn home-btn--primary home-btn--sm hidden sm:inline-flex">
            Let's talk <Send className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            className="lg:hidden w-10 h-10 inline-flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="home-menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {open && (
        <div id="home-menu" className="lg:hidden bg-[var(--bg-primary)] shadow-lg">
          <div className="max-w-7xl mx-auto px-5 py-3 flex flex-col">
            {[...LINKS, { label: 'Contact', id: 'contact' }].map((l) => (
              <a
                key={l.id}
                href={`#${l.id}`}
                onClick={pick(l.id)}
                aria-current={active === l.id ? 'true' : undefined}
                className={`px-3 py-3 rounded-xl text-[15px] font-medium ${active === l.id ? 'text-[var(--accent-primary)] bg-[var(--accent-soft)]' : 'text-[var(--text-secondary)]'}`}
              >
                {l.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
