import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CalendarDays, Clock, Coffee, Croissant, CupSoda, Heart, ImageOff, Info, Leaf, MapPin, Menu, Minus, Monitor, Moon,
  Phone, Plus, ShoppingBag, Smartphone, Sparkles, Star, Sun, Tablet, Trash2, X, type LucideIcon,
} from 'lucide-react';
import type { WorldApi } from '../../types';
import './ui.css';

/*
 * "Kaffa Corner, Thamel": a café website with UI defects planted ON PURPOSE
 * (see ./bugs.ts). Each defect is only switched on in its own level: has(id)
 * decides. With a bug off, the site looks and behaves correctly.
 * Do not "fix" the buggy branches.
 */

type Cat = 'coffee' | 'tea' | 'bakery';
interface Item {
  id: number;
  name: string;
  cat: Cat;
  desc: string;
  price: number;
  Icon: LucideIcon;
  tone: string;
}

const MENU: Item[] = [
  { id: 1, name: 'Masala Chiya', cat: 'tea', desc: 'Assam leaf simmered with ginger, cardamom and clove.', price: 120, Icon: Leaf, tone: '#d9a066' },
  { id: 2, name: 'Himalayan Flat White', cat: 'coffee', desc: 'Double shot of Gulmi arabica with silky milk.', price: 280, Icon: Coffee, tone: '#a46b45' },
  { id: 3, name: 'Timur Cold Brew', cat: 'coffee', desc: '18-hour cold brew with a whisper of timur pepper.', price: 320, Icon: CupSoda, tone: '#6b4a3a' },
  { id: 4, name: 'Butter Croissant', cat: 'bakery', desc: 'Laminated in our kitchen every morning at 5.', price: 180, Icon: Croissant, tone: '#e0b25c' },
  { id: 5, name: 'Honey Lemon Ginger', cat: 'tea', desc: 'Our cure for a Kathmandu winter evening.', price: 150, Icon: Leaf, tone: '#c9a227' },
  { id: 6, name: 'Sel Roti Waffle', cat: 'bakery', desc: 'Rice-flour waffle, banana and Chitwan honey.', price: 250, Icon: Croissant, tone: '#c8834f' },
  { id: 7, name: 'Cappuccino', cat: 'coffee', desc: 'Equal parts espresso, milk and foam.', price: 260, Icon: Coffee, tone: '#8a5a3c' },
  { id: 8, name: 'Chocolate Walnut Brownie', cat: 'bakery', desc: 'Fudgy, with walnuts from Jumla.', price: 220, Icon: Croissant, tone: '#5c3b2e' },
  { id: 9, name: 'Ilam First-Flush Orthodox Black Tea (Single-Estate, Hand-Rolled)', cat: 'tea', desc: 'Bright, floral first-flush leaf from the Ilam hills.', price: 340, Icon: Leaf, tone: '#7a8b4a' },
  { id: 10, name: 'Iced Americano', cat: 'coffee', desc: 'Two shots over ice, nothing else.', price: 240, Icon: CupSoda, tone: '#4a3328' },
  { id: 11, name: 'Veg Momo Puff', cat: 'bakery', desc: 'Flaky pastry filled with spiced momo stuffing.', price: 200, Icon: Croissant, tone: '#b0703f' },
  { id: 12, name: 'Lapsi Iced Tea', cat: 'tea', desc: 'Sweet-sour hog plum with black tea and mint.', price: 190, Icon: CupSoda, tone: '#b5643c' },
];
const LONG_ID = 9;
const FIRST = 6;

const SPECIALS = [
  { id: 101, name: 'Juju Dhau Affogato', desc: 'Bhaktapur’s king curd with a hot shot of espresso poured over.', price: 340, Icon: Coffee, tone: '#a8693f' },
  { id: 102, name: 'Cardamom Bun & Chiya Set', desc: 'Two warm cardamom buns with a pot of masala chiya. Mornings only.', price: 290, Icon: Croissant, tone: '#c98d4a' },
];

const REVIEWS = [
  { name: 'Aarav Shrestha', from: 'Thamel local', text: 'The timur cold brew is unlike anything else in Kathmandu. I come here three times a week.' },
  { name: 'Priya Gurung', from: 'Pokhara', text: 'Cosy corner seats, quick Wi-Fi and the best sel roti waffle I have had. Staff remember your order.' },
  { name: 'Tom Delacroix', from: 'Trekker from Lyon', text: 'Our first stop after Annapurna. The flat white tasted like home, the cardamom bun even better.' },
];

const TIMES = ['8:00 am', '10:00 am', '12:30 pm', '3:00 pm', '5:30 pm', '7:00 pm', '8:30 pm'];
const DEVICES = [
  { id: 'desktop', label: 'Desktop', width: 0, Icon: Monitor },
  { id: 'tablet', label: 'Tablet', width: 680, Icon: Tablet },
  { id: 'mobile', label: 'Mobile', width: 375, Icon: Smartphone },
] as const;
type Device = (typeof DEVICES)[number]['id'];

const FREE_OVER = 1000;
const DELIVERY = 80;
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');
const rs = (n: number) => `Rs ${n.toLocaleString('en-IN')}`;
const parseDate = (v: string) => {
  const [y, m, d] = v.split('-').map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
};
const longDate = (d: Date) => `${WD[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

interface Line { key: number; name: string; price: number; qty: number }
interface Booking { name: string; phone: string; date: string; time: string; guests: string; notes: string }

export default function UiWorld({ has, trigger, log, setUrl }: WorldApi) {
  const [device, setDevice] = useState<Device>('desktop');
  const [dark, setDark] = useState(false);
  const [frameW, setFrameW] = useState(0);
  const [navOpen, setNavOpen] = useState(false);
  const [cat, setCat] = useState<'all' | Cat>('all');
  const [showAll, setShowAll] = useState(false);
  const [favs, setFavs] = useState<number[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [modal, setModal] = useState(false);
  const [placedNo, setPlacedNo] = useState<string | null>(null);
  const [tip, setTip] = useState(false);
  const [book, setBook] = useState<Booking>({ name: '', phone: '', date: '', time: '7:00 pm', guests: '2', notes: '' });
  const [bookErrors, setBookErrors] = useState<Partial<Record<keyof Booking, string>>>({});
  const [booked, setBooked] = useState<Booking | null>(null);
  const [touched, setTouched] = useState(false);
  const [banner, setBanner] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const orderSeq = useRef(2418);

  const narrow = frameW > 0 && frameW < 480;
  const today = new Date();

  useEffect(() => { setUrl('kaffacorner.com.np'); }, [setUrl]);

  // Measure the site's own width (device toolbar or a genuinely small screen).
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setFrameW(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => { if (!narrow) setNavOpen(false); }, [narrow]);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  // ── Triggers for repro bugs ──
  useEffect(() => { if (has('mobile-overflow') && narrow) trigger('mobile-overflow'); }, [narrow, has, trigger]);
  useEffect(() => { if (has('dark-ignored') && dark) trigger('dark-ignored'); }, [dark, has, trigger]);
  useEffect(() => { if (has('toast-covers') && toast && narrow && lines.length > 0) trigger('toast-covers'); }, [toast, narrow, lines.length, has, trigger]);
  useEffect(() => { if (has('modal-no-close') && modal && narrow) trigger('modal-no-close'); }, [modal, narrow, has, trigger]);
  useEffect(() => { if (has('tooltip-wrong') && tip) trigger('tooltip-wrong'); }, [tip, has, trigger]);
  useEffect(() => { if (has('date-format') && booked) trigger('date-format'); }, [booked, has, trigger]);

  // The promo banner "lazy loads" a moment after the visitor starts booking.
  useEffect(() => {
    if (!touched || banner) return;
    const t = window.setTimeout(() => {
      setBanner(true);
      log('Promo banner finished loading in the booking form');
      if (has('layout-shift')) trigger('layout-shift');
    }, 1400);
    return () => window.clearTimeout(t);
  }, [touched, banner, has, trigger, log]);

  // ── Menu ──
  const filtered = MENU.filter((m) => cat === 'all' || m.cat === cat);
  const visible = showAll ? filtered : filtered.slice(0, FIRST);
  const longShown = visible.some((m) => m.id === LONG_ID);
  useEffect(() => { if (has('long-name-break') && longShown) trigger('long-name-break'); }, [longShown, has, trigger]);

  // ── Order ──
  const add = (key: number, name: string, price: number, note = 'to your order') => {
    setLines((ls) => (ls.some((l) => l.key === key) ? ls.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l)) : [...ls, { key, name, price, qty: 1 }]));
    setPlacedNo(null);
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), text: `Added ${name} ${note}` });
    toastTimer.current = window.setTimeout(() => setToast(null), 4200);
  };
  const changeQty = (key: number, d: number) => {
    setLines((ls) => ls.flatMap((l) => (l.key !== key ? [l] : l.qty + d <= 0 ? [] : [{ ...l, qty: l.qty + d }])));
  };
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + l.qty * l.price, 0);
  const delivery = subtotal === 0 || subtotal >= FREE_OVER ? 0 : DELIVERY;
  const trapped = has('modal-no-close') && narrow;

  const openOrder = () => {
    setModal(true);
    setTip(false);
    setUrl('kaffacorner.com.np/order');
  };
  const closeOrder = () => {
    setModal(false);
    setTip(false);
    setUrl('kaffacorner.com.np');
  };
  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || trapped) return;
      setModal(false);
      setTip(false);
      setUrl('kaffacorner.com.np');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, trapped, setUrl]);

  const placeOrder = () => {
    const no = `KC-${orderSeq.current++}`;
    log(`Order ${no} placed for ${rs(subtotal + delivery)}`);
    setPlacedNo(no);
    setLines([]);
    setUrl(`kaffacorner.com.np/order/${no}`);
  };

  // ── Booking ──
  const setField = (k: keyof Booking, v: string) => {
    setBook((b) => ({ ...b, [k]: v }));
    if (has('placeholder-label') && (k === 'name' || k === 'phone') && v.trim()) trigger('placeholder-label');
  };
  const submitBooking = (e: FormEvent) => {
    e.preventDefault();
    const errs: Partial<Record<keyof Booking, string>> = {};
    if (!book.name.trim()) errs.name = 'Please tell us your name.';
    if (!/^9[678]\d{8}$/.test(book.phone.replace(/[\s-]/g, ''))) errs.phone = 'Enter a 10-digit mobile number, e.g. 9841234567.';
    const d = parseDate(book.date);
    if (!d) errs.date = 'Pick a date for your visit.';
    else if (isoDate(d) < isoDate(today)) errs.date = 'That date has already passed.';
    setBookErrors(errs);
    if (Object.keys(errs).length) return;
    setBooked({ ...book });
    setUrl('kaffacorner.com.np/book/confirmed');
  };
  const pickedDate = parseDate(book.date);
  const bookedDate = booked ? parseDate(booked.date) : null;

  const go = (sec: string) => {
    setNavOpen(false);
    setUrl(`kaffacorner.com.np/#${sec}`);
    frameRef.current?.querySelector(`[data-sec="${sec}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const navLinks = [
    { id: 'menu', label: 'Menu' },
    { id: 'specials', label: 'Specials' },
    { id: 'book', label: 'Book a table' },
    { id: 'reviews', label: 'Reviews' },
  ];
  const spill = has('mobile-overflow') && narrow;
  const devWidth = DEVICES.find((d) => d.id === device)!.width;

  const promoBanner = (
    <div className="wui-promo" data-spot="layout-shift">
      <Sparkles size={18} aria-hidden="true" />
      <div><strong>Live sitar tonight from 7 pm.</strong> Book now and get a free cardamom bun.</div>
    </div>
  );

  return (
    <div className="w-ui" aria-label="Kaffa Corner café website">
      {/* ── Device toolbar (the tester's tool, not part of the café site) ── */}
      <div className="wui-tools" role="toolbar" aria-label="Device preview">
        <span className="wui-tools__label">Preview</span>
        <div className="wui-tools__group">
          {DEVICES.map((d) => (
            <button
              key={d.id}
              type="button"
              className={device === d.id ? 'is-on' : ''}
              aria-pressed={device === d.id}
              aria-label={`${d.label} width`}
              onClick={() => { setDevice(d.id); log(`Switched preview to ${d.label}${d.width ? ` (${d.width}px)` : ''}`); }}
            >
              <d.Icon size={15} aria-hidden="true" />
              <span>{d.label}</span>
            </button>
          ))}
        </div>
        <span className="wui-tools__size">{frameW ? `${frameW} px` : ''}</span>
      </div>

      <div className="wui-stage">
        <div
          ref={frameRef}
          className={`wui-frame ${dark ? 'is-dark' : ''} ${device !== 'desktop' ? 'is-device' : ''} ${spill ? 'is-spill' : ''}`}
          style={{ maxWidth: devWidth || undefined }}
        >
          {/* Announcement strip */}
          <div className="wui-strip" data-spot="tooltip-wrong">
            Free delivery in Thamel on orders over {rs(FREE_OVER)} · Open daily 7 am – 9 pm
          </div>

          {/* Header */}
          <header className={`wui-head ${spill ? 'is-overflow' : ''}`} data-spot="mobile-overflow">
            <button type="button" className="wui-logo" onClick={() => go('top')} aria-label="Kaffa Corner home">
              <span className="wui-logo__mark"><Coffee size={18} aria-hidden="true" /></span>
              <span className="wui-logo__text">
                <strong>Kaffa Corner</strong>
                <small>Thamel · since 2014</small>
              </span>
            </button>
            {narrow && !spill ? (
              <button type="button" className="wui-icon-btn" aria-label={navOpen ? 'Close menu' : 'Open menu'} aria-expanded={navOpen} onClick={() => setNavOpen((o) => !o)}>
                {navOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            ) : (
              <nav className="wui-nav" aria-label="Main">
                {navLinks.map((l) => (
                  <button key={l.id} type="button" onClick={() => go(l.id)}>{l.label}</button>
                ))}
              </nav>
            )}
            <button
              type="button"
              className="wui-icon-btn wui-theme"
              aria-label={dark ? 'Switch café site to light mode' : 'Switch café site to dark mode'}
              title={dark ? 'Light mode' : 'Dark mode'}
              onClick={() => setDark((v) => !v)}
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            {narrow && !spill && navOpen && (
              <div className="wui-drawer">
                {navLinks.map((l) => (
                  <button key={l.id} type="button" onClick={() => go(l.id)}>{l.label}</button>
                ))}
              </div>
            )}
          </header>

          {/* Hero */}
          <section className="wui-hero" data-sec="top">
            <div className="wui-hero__copy">
              <span className="wui-eyebrow">Specialty coffee · Nepali tea · Fresh bakes</span>
              <h1 data-spot="hero-typo">
                Freshly roasted, {has('hero-typo') ? 'lovinlgy' : 'lovingly'} brewed
                <span> in the heart of Thamel.</span>
              </h1>
              <p>Beans from Gulmi and Sindhupalchok, tea from Ilam, and a kitchen that starts baking before the city wakes up.</p>
              <div className="wui-hero__cta">
                <button
                  type="button"
                  className={`wui-btn wui-btn--primary ${has('hover-wrong') ? 'is-hoverbug' : ''}`}
                  data-spot="hover-wrong"
                  onMouseEnter={() => { if (has('hover-wrong')) trigger('hover-wrong'); }}
                  onClick={() => go('book')}
                >
                  <CalendarDays size={16} aria-hidden="true" /> Book a table
                </button>
                <button type="button" className="wui-btn wui-btn--ghost" onClick={() => go('menu')}>See the menu</button>
              </div>
              <div className="wui-hero__facts">
                <span><Star size={14} aria-hidden="true" /> 4.8 from 1,200 reviews</span>
                <span><MapPin size={14} aria-hidden="true" /> Thamel Marg, Kathmandu</span>
              </div>
            </div>
            <div className="wui-hero__art" aria-hidden="true">
              <div className="wui-steam"><i /><i /><i /></div>
              <div className="wui-cup"><Coffee size={86} strokeWidth={1.4} /></div>
              <div className="wui-badge">Since<br /><strong>2014</strong></div>
            </div>
          </section>

          {/* Specials */}
          <section className="wui-sec" data-sec="specials">
            <div className="wui-sec__head">
              <h2>Today’s specials</h2>
              <span className="wui-muted">{WD[today.getDay()]}, {today.getDate()} {MON[today.getMonth()]}</span>
            </div>
            <div className="wui-specials">
              {SPECIALS.map((s, i) => {
                const broken = i === 0 && has('broken-image');
                const clipped = i === 1 && has('button-cutoff');
                return (
                  <article key={s.id} className="wui-special" data-spot={broken ? 'broken-image' : undefined}>
                    {broken ? (
                      <div className="wui-photo is-broken" data-spot="broken-image" role="img" aria-label="special-affogato_FINAL(2).jpg">
                        <ImageOff size={22} aria-hidden="true" />
                        <span>special-affogato_FINAL(2).jpg</span>
                      </div>
                    ) : (
                      <div className="wui-photo" style={{ ['--tone' as string]: s.tone }} role="img" aria-label={s.name}>
                        <s.Icon size={54} strokeWidth={1.3} aria-hidden="true" />
                      </div>
                    )}
                    <div className="wui-special__body">
                      <div className="wui-special__top">
                        <h3>{s.name}</h3>
                        <span className="wui-price">{rs(s.price)}</span>
                      </div>
                      <p>{s.desc}</p>
                      {i === 1 ? (
                        <button
                          type="button"
                          className={`wui-btn wui-btn--primary wui-btn--sm ${clipped ? 'is-clipped' : ''}`}
                          data-spot="button-cutoff"
                          onClick={() => add(s.id, s.name, s.price, 'for tomorrow morning')}
                        >
                          Pre-order for tomorrow
                        </button>
                      ) : (
                        <button type="button" className="wui-btn wui-btn--primary wui-btn--sm" onClick={() => add(s.id, s.name, s.price)}>
                          Add to order
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Menu */}
          <section className="wui-sec" data-sec="menu">
            <div className="wui-sec__head">
              <h2>Our menu</h2>
              <div className="wui-chips" role="tablist" aria-label="Menu category">
                {(['all', 'coffee', 'tea', 'bakery'] as const).map((c) => (
                  <button key={c} type="button" role="tab" aria-selected={cat === c} className={cat === c ? 'is-on' : ''} onClick={() => setCat(c)}>
                    {c === 'all' ? 'All' : c[0].toUpperCase() + c.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div className="wui-grid">
              {visible.map((m, idx) => {
                const off = has('card-misaligned') && cat === 'all' && idx === 2;
                const dollar = has('price-format') && m.id === 6;
                const isLong = m.id === LONG_ID && has('long-name-break');
                const fav = favs.includes(m.id);
                const spots = [off && 'card-misaligned', dollar && 'price-format', isLong && 'long-name-break'].filter(Boolean).join(' ');
                return (
                  <article key={m.id} className={`wui-card ${off ? 'is-off' : ''} ${isLong ? 'is-long' : ''}`} data-spot={spots || undefined}>
                    <div className="wui-card__art" style={{ ['--tone' as string]: m.tone }}>
                      <m.Icon size={28} strokeWidth={1.5} aria-hidden="true" />
                      <button
                        type="button"
                        className={`wui-fav ${fav ? 'is-on' : ''}`}
                        aria-label={fav ? `Remove ${m.name} from favourites` : `Save ${m.name} to favourites`}
                        title="Save to favourites"
                        aria-pressed={fav}
                        data-spot="icon-mismatch"
                        onClick={() => setFavs((f) => (fav ? f.filter((x) => x !== m.id) : [...f, m.id]))}
                      >
                        {has('icon-mismatch') ? <Trash2 size={15} /> : <Heart size={15} fill={fav ? 'currentColor' : 'none'} />}
                      </button>
                    </div>
                    <div className="wui-card__top">
                      <h4 className="wui-card__name">{m.name}</h4>
                      <span className="wui-price" data-spot={dollar ? 'price-format' : undefined}>
                        {dollar ? `$${(m.price / 100).toFixed(2)}` : rs(m.price)}
                      </span>
                    </div>
                    <p className="wui-card__desc">{m.desc}</p>
                    <button type="button" className="wui-add" aria-label={`Add ${m.name} to order`} onClick={() => add(m.id, m.name, m.price)}>
                      <Plus size={14} aria-hidden="true" /> Add
                    </button>
                  </article>
                );
              })}
            </div>
            {filtered.length > FIRST && (
              <div className="wui-more">
                <button type="button" className="wui-btn wui-btn--ghost wui-btn--sm" onClick={() => setShowAll((v) => !v)}>
                  {showAll ? 'Show fewer' : `Show all items (${filtered.length})`}
                </button>
              </div>
            )}
          </section>

          {/* Booking */}
          <section
            className={`wui-sec wui-book ${has('dark-ignored') ? 'is-stuck' : ''}`}
            data-sec="book"
            data-spot={has('dark-ignored') && dark ? 'dark-ignored' : undefined}
          >
            <div className="wui-book__intro">
              <h2>Book a table</h2>
              <p>Corner sofas, window seats or the rooftop. We hold tables for 15 minutes.</p>
              <ul>
                <li><Clock size={15} aria-hidden="true" /> 7 am – 9 pm, every day</li>
                <li><Phone size={15} aria-hidden="true" /> 01-4700 123</li>
                <li><MapPin size={15} aria-hidden="true" /> Thamel Marg 12, Kathmandu</li>
              </ul>
            </div>

            {booked && bookedDate ? (
              <div className="wui-booked" data-spot="date-format">
                <div className="wui-booked__tick">✓</div>
                <h3>See you soon, {booked.name.trim().split(' ')[0]}!</h3>
                <p>
                  Table for {booked.guests} on{' '}
                  <strong>{has('date-format') ? `${pad(bookedDate.getMonth() + 1)}/${pad(bookedDate.getDate())}/${bookedDate.getFullYear()}` : longDate(bookedDate)}</strong>{' '}
                  at <strong>{booked.time}</strong>.
                </p>
                <p className="wui-muted">We’ll send a reminder to {booked.phone}.</p>
                <button type="button" className="wui-btn wui-btn--ghost wui-btn--sm" onClick={() => { setBooked(null); setUrl('kaffacorner.com.np/#book'); }}>Make another booking</button>
              </div>
            ) : (
              <form className="wui-form" onSubmit={submitBooking} onFocus={() => setTouched(true)} noValidate>
                <div className="wui-form__row">
                  {has('placeholder-label') ? (
                    <label className="wui-field" data-spot="placeholder-label">
                      <input value={book.name} onChange={(e) => setField('name', e.target.value)} placeholder="Your name" aria-label="Your name" />
                    </label>
                  ) : (
                    <label className="wui-field">
                      <span>Your name</span>
                      <input value={book.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Sita Gurung" />
                    </label>
                  )}
                  <label className="wui-field" data-spot={[has('placeholder-label') && 'placeholder-label', has('focus-outline') && 'focus-outline'].filter(Boolean).join(' ') || undefined}>
                    {!has('placeholder-label') && <span>Mobile number</span>}
                    <input
                      className={has('focus-outline') ? 'no-ring' : ''}
                      inputMode="tel"
                      value={book.phone}
                      onChange={(e) => setField('phone', e.target.value)}
                      onFocus={() => { if (has('focus-outline')) trigger('focus-outline'); }}
                      placeholder={has('placeholder-label') ? 'Mobile number' : '98XXXXXXXX'}
                      aria-label="Mobile number"
                    />
                  </label>
                </div>
                {(bookErrors.name || bookErrors.phone) && (
                  <div className="wui-err">{bookErrors.name && <div>{bookErrors.name}</div>}{bookErrors.phone && <div>{bookErrors.phone}</div>}</div>
                )}
                <div className="wui-form__row wui-form__row--3">
                  <label className="wui-field" data-spot="date-format">
                    <span>Date</span>
                    <input type="date" value={book.date} min={isoDate(today)} onChange={(e) => setField('date', e.target.value)} />
                  </label>
                  <label className="wui-field">
                    <span>Time</span>
                    <select value={book.time} onChange={(e) => setField('time', e.target.value)}>
                      {TIMES.map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </label>
                  <label className="wui-field">
                    <span>Guests</span>
                    <select value={book.guests} onChange={(e) => setField('guests', e.target.value)}>
                      {Array.from({ length: 8 }, (_, i) => String(i + 1)).map((g) => <option key={g} value={g}>{g} {g === '1' ? 'guest' : 'guests'}</option>)}
                    </select>
                  </label>
                </div>
                <div className="wui-picked" data-spot="date-format">
                  {pickedDate ? <>You picked <strong>{longDate(pickedDate)}</strong> at {book.time}</> : bookErrors.date ?? 'Pick a date to see availability.'}
                  {pickedDate && bookErrors.date && <span className="wui-err-inline"> · {bookErrors.date}</span>}
                </div>
                <label className="wui-field">
                  <span>Anything we should know? <em>(optional)</em></span>
                  <textarea rows={2} value={book.notes} onChange={(e) => setField('notes', e.target.value)} placeholder="Birthday, high chair, rooftop seat…" />
                </label>

                {has('layout-shift') ? (
                  banner && promoBanner
                ) : (
                  <div className="wui-promo-slot">{banner ? promoBanner : <div className="wui-skeleton" aria-hidden="true" />}</div>
                )}

                <button type="submit" className="wui-btn wui-btn--primary wui-book__submit" data-spot="layout-shift">
                  <CalendarDays size={16} aria-hidden="true" /> Book table
                </button>
              </form>
            )}
          </section>

          {/* Reviews */}
          <section className="wui-sec" data-sec="reviews">
            <div className="wui-sec__head">
              <h2>What guests say</h2>
              <span className="wui-stars" aria-label="Rated 4.8 out of 5">{Array.from({ length: 5 }, (_, i) => <Star key={i} size={14} fill="currentColor" />)}</span>
            </div>
            <div className={`wui-reviews ${has('low-contrast') ? 'is-faint' : ''}`} data-spot="low-contrast">
              {REVIEWS.map((r) => (
                <figure key={r.name} className="wui-quote" data-spot="low-contrast">
                  <blockquote>“{r.text}”</blockquote>
                  <figcaption><strong>{r.name}</strong> · {r.from}</figcaption>
                </figure>
              ))}
            </div>
          </section>

          {/* Footer */}
          <footer className="wui-foot">
            <div>
              <div className="wui-foot__brand"><Coffee size={16} aria-hidden="true" /> Kaffa Corner</div>
              <p>Thamel Marg 12, Kathmandu 44600<br />01-4700 123 · hello@kaffacorner.com.np</p>
            </div>
            <div>
              <strong>Hours</strong>
              <p>Every day 7 am – 9 pm<br />Kitchen closes 8:30 pm</p>
            </div>
            <div className="wui-foot__copy" data-spot="copyright-year">
              © {has('copyright-year') ? 2019 : today.getFullYear()} Kaffa Corner Pvt. Ltd. All rights reserved.
            </div>
          </footer>

          {/* Sticky dock: toast, order bar and the order window */}
          {(lines.length > 0 || toast || modal) && (
            <div className="wui-dock" data-spot={has('toast-covers') && narrow && toast ? 'toast-covers' : undefined}>
              {modal && (
                <>
                  <div className="wui-backdrop" onClick={() => { if (!trapped) closeOrder(); }} />
                  <div className={`wui-modal ${trapped ? 'is-trapped' : ''}`} role="dialog" aria-modal="true" aria-label="Your order" data-spot="modal-no-close">
                    <div className="wui-modal__head">
                      <h3><ShoppingBag size={17} aria-hidden="true" /> Your order</h3>
                      <button type="button" className="wui-modal__close" aria-label="Close order window" onClick={closeOrder}><X size={18} /></button>
                    </div>
                    {placedNo ? (
                      <div className="wui-modal__done">
                        <div className="wui-booked__tick">✓</div>
                        <h4>Order {placedNo} is being made</h4>
                        <p className="wui-muted">Ready for pickup in about 15 minutes, or with you in 30.</p>
                        <button type="button" className="wui-btn wui-btn--primary wui-btn--sm" onClick={closeOrder}>Done</button>
                      </div>
                    ) : lines.length === 0 ? (
                      <p className="wui-muted" style={{ padding: '18px 0' }}>Your order is empty. Add something from the menu.</p>
                    ) : (
                      <>
                        <ul className="wui-lines">
                          {lines.map((l) => (
                            <li key={l.key}>
                              <span className="wui-lines__name">{l.name}</span>
                              <span className="wui-qty">
                                <button type="button" aria-label={`One less ${l.name}`} onClick={() => changeQty(l.key, -1)}><Minus size={13} /></button>
                                <b>{l.qty}</b>
                                <button type="button" aria-label={`One more ${l.name}`} onClick={() => changeQty(l.key, 1)}><Plus size={13} /></button>
                              </span>
                              <span className="wui-lines__price">{rs(l.qty * l.price)}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="wui-sum"><span>Subtotal</span><span>{rs(subtotal)}</span></div>
                        <div className="wui-sum" data-spot="tooltip-wrong">
                          <span className="wui-tipwrap">
                            Delivery
                            <button
                              type="button"
                              className="wui-tipbtn"
                              aria-label="About delivery charges"
                              onMouseEnter={() => setTip(true)}
                              onMouseLeave={() => setTip(false)}
                              onFocus={() => setTip(true)}
                              onBlur={() => setTip(false)}
                            >
                              <Info size={14} />
                            </button>
                            {tip && (
                              <span className="wui-tip" role="tooltip">
                                {has('tooltip-wrong') ? 'Free delivery on orders over Rs 500.' : `Free delivery in Thamel on orders over ${rs(FREE_OVER)}.`}
                              </span>
                            )}
                          </span>
                          <span>{delivery === 0 ? 'Free' : rs(delivery)}</span>
                        </div>
                        <div className="wui-sum wui-sum--total"><span>Total</span><span>{rs(subtotal + delivery)}</span></div>
                        <button type="button" className="wui-btn wui-btn--primary" style={{ width: '100%', marginTop: 12 }} onClick={placeOrder}>
                          Place order · {rs(subtotal + delivery)}
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
              {toast && !modal && (
                <div key={toast.id} className={`wui-toast ${has('toast-covers') && narrow ? 'is-cover' : ''}`} role="status" data-spot="toast-covers">
                  <span className="wui-toast__dot">✓</span> {toast.text}
                </div>
              )}
              {lines.length > 0 && !modal && (
                <div className="wui-bar">
                  <span><ShoppingBag size={16} aria-hidden="true" /> {count} {count === 1 ? 'item' : 'items'} · <strong>{rs(subtotal)}</strong></span>
                  <button type="button" className="wui-btn wui-btn--primary wui-btn--sm" onClick={openOrder}>Checkout</button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
