import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { WorldApi } from '../../types';

/*
 * "Pustak Ghar", a tiny bookshop. Bugs are planted ON PURPOSE (see ./bugs.ts)
 * and only switched on in their own level: has(id) decides. With a bug off,
 * the shop behaves correctly. Do not "fix" the buggy branches.
 */

interface Product {
  id: number;
  title: string;
  author: string;
  price: number;
  stock: number;
}

const PRODUCTS: Product[] = [
  { id: 1, title: 'Muna Madan', author: 'Laxmi Prasad Devkota', price: 350, stock: 8 },
  { id: 2, title: 'Palpasa Cafe', author: 'Narayan Wagle', price: 1200, stock: 3 },
  { id: 3, title: 'Seto Dharti', author: 'Amar Neupane', price: 899, stock: 5 },
  { id: 4, title: 'Karnali Blues', author: 'Buddhisagar', price: 450, stock: 6 },
  { id: 5, title: 'Summer Love', author: 'Subin Bhattarai', price: 1500, stock: 4 },
  { id: 6, title: 'Shirishko Phool', author: 'Parijat', price: 2000, stock: 2 },
];

interface Line {
  id: number;
  qty: number;
}

interface Order {
  number: number;
  mine: boolean;
  items: string;
  total: number;
  cartTotal: number;
  createdAt: number;
}

const SEED_ORDERS: Order[] = [
  { number: 1001, mine: false, items: 'Seto Dharti × 1', total: 1165.87, cartTotal: 1165.87, createdAt: 0 },
  { number: 1002, mine: false, items: 'Muna Madan × 2', total: 941, cartTotal: 941, createdAt: 0 },
  { number: 1003, mine: false, items: 'Karnali Blues × 1', total: 658.5, cartTotal: 658.5, createdAt: 0 },
];

const VAT = 0.13;
const SHIPPING = 150;
const npr = (n: number) => `Rs ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const round2 = (n: number) => Math.round(n * 100) / 100;

export default function FunctionalWorld({ has, trigger, setUrl }: WorldApi) {
  const [stock, setStock] = useState<Record<number, number>>(() => Object.fromEntries(PRODUCTS.map((p) => [p.id, p.stock])));
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'featured' | 'price'>('featured');
  const [lines, setLines] = useState<Line[]>([]);
  const [addCount, setAddCount] = useState(0);
  const [qtyError, setQtyError] = useState<string | null>(null);
  const [coupon, setCoupon] = useState('');
  const [couponUses, setCouponUses] = useState(0);
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [orders, setOrders] = useState<Order[]>(SEED_ORDERS);
  const [placed, setPlaced] = useState<Order[]>([]);
  const [processing, setProcessing] = useState(false);
  const [track, setTrack] = useState('');
  const [tracked, setTracked] = useState<Order | null | 'none'>(null);
  const nextNumber = useRef(1004);
  const cartId = useRef(1);
  const ordersPerCart = useRef<Record<number, number>>({});

  // ── Search and sort ──
  const products = useMemo(() => {
    const q = query.trim();
    const match = (s: string) => (has('search-case') ? s.includes(q) : s.toLowerCase().includes(q.toLowerCase()));
    const list = PRODUCTS.filter((p) => match(p.title) || match(p.author));
    if (sort === 'price') {
      return [...list].sort((a, b) => (has('sort-string') ? String(a.price).localeCompare(String(b.price)) : a.price - b.price));
    }
    return list;
  }, [query, sort, has]);

  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (has('search-case') && q && products.length === 0 && PRODUCTS.some((p) => p.title.toLowerCase().includes(q) || p.author.toLowerCase().includes(q))) {
      trigger('search-case');
    }
    if (has('sort-string') && sort === 'price') trigger('sort-string');
  }, [products, query, sort, has, trigger]);

  // ── Cart ──
  const cartCount = lines.reduce((s, l) => s + Math.max(0, l.qty), 0);
  const badge = has('badge-stale') ? addCount : cartCount;
  useEffect(() => {
    if (has('badge-stale') && badge !== cartCount) trigger('badge-stale');
  }, [badge, cartCount, has, trigger]);

  const add = (id: number) => {
    setLines((ls) => (ls.some((l) => l.id === id) ? ls.map((l) => (l.id === id ? { ...l, qty: l.qty + 1 } : l)) : [...ls, { id, qty: 1 }]));
    setAddCount((b) => b + 1);
    setPlaced([]);
    setUrl('pustakghar.np/cart');
  };

  const setQty = (id: number, raw: string) => {
    const qty = Number(raw);
    const p = PRODUCTS.find((x) => x.id === id)!;
    const left = stock[id];
    if (raw === '' || Number.isNaN(qty)) return;
    if (!has('qty-negative') && (qty < 1 || !Number.isInteger(qty))) {
      setQtyError('Quantity must be a whole number of at least 1.');
      return;
    }
    const over = has('qty-stock') ? qty > left + 1 : qty > left;
    if (over) {
      setQtyError(`Only ${left} copies of ${p.title} in stock.`);
      return;
    }
    if (has('qty-negative') && qty < 1) trigger('qty-negative');
    if (has('qty-stock') && qty === left + 1) trigger('qty-stock');
    setQtyError(null);
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, qty } : l)));
  };

  const remove = (id: number) => {
    setLines((ls) => ls.filter((l) => l.id !== id));
    setQtyError(null);
  };

  const applyCoupon = () => {
    if (coupon.trim().toUpperCase() !== 'SAVE10') {
      setCouponMsg({ ok: false, text: 'That coupon code is not valid.' });
      return;
    }
    if (couponUses > 0 && !has('coupon-stack')) {
      setCouponMsg({ ok: false, text: 'SAVE10 is already applied.' });
      return;
    }
    if (has('coupon-stack') && couponUses >= 1) trigger('coupon-stack');
    setCouponUses((n) => n + 1);
    setCouponMsg({ ok: true, text: 'Coupon SAVE10 applied: 10% off.' });
  };

  const subtotal = lines.reduce((s, l) => s + PRODUCTS.find((p) => p.id === l.id)!.price * l.qty, 0);
  const discount = Math.min(Math.max(0, subtotal), subtotal * 0.1 * couponUses);
  const vat = has('vat-before-discount') ? subtotal * VAT : (subtotal - discount) * VAT;
  const freeShip = has('shipping-boundary') ? subtotal > 2000 : subtotal >= 2000;
  const shipping = lines.length === 0 ? 0 : freeShip ? 0 : SHIPPING;
  const total = subtotal - discount + vat + shipping;

  useEffect(() => {
    if (has('vat-before-discount') && discount > 0) trigger('vat-before-discount');
    if (has('shipping-boundary') && subtotal === 2000 && shipping > 0) trigger('shipping-boundary');
  }, [discount, subtotal, shipping, has, trigger]);

  // ── Checkout ──
  const placeOrder = (e: FormEvent) => {
    e.preventDefault();
    if (processing && !has('double-order')) return;
    const errs: string[] = [];
    const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(form.email.trim());
    const emailPasses = has('email-no-domain') ? /^[^@\s]+@/.test(form.email) : emailOk;
    const phoneOk = /^9[678]\d{8}$/.test(form.phone.replace(/\s/g, ''));
    const minLen = has('password-length') ? 6 : 8;
    if (!form.name.trim()) errs.push('Please enter your name.');
    if (!emailPasses) errs.push('Please enter a valid email address.');
    if (!phoneOk) errs.push(has('phone-message') ? 'Please enter a valid email address.' : 'Please enter a valid 10-digit mobile number.');
    if (form.password.length < minLen) errs.push('Password must be at least 8 characters.');
    if (lines.length === 0) errs.push('Your cart is empty.');
    if (has('email-no-domain') && emailPasses && !emailOk) trigger('email-no-domain');
    if (has('password-length') && form.password.length >= 6 && form.password.length < 8) trigger('password-length');
    if (has('phone-message') && !phoneOk && form.phone.trim()) trigger('phone-message');
    setFormErrors(errs);
    if (errs.length) return;

    const snapshot = { lines, total, discount, cart: cartId.current };
    setProcessing(true);
    window.setTimeout(() => {
      const sub = snapshot.lines.reduce((s, l) => s + PRODUCTS.find((p) => p.id === l.id)!.price * l.qty, 0);
      // The pretend server recalculates the total itself.
      const serverDiscount = has('order-total-mismatch') ? 0 : snapshot.discount;
      const serverVat = has('vat-before-discount') ? sub * VAT : (sub - serverDiscount) * VAT;
      const serverShip = (has('shipping-boundary') ? sub > 2000 : sub >= 2000) ? 0 : SHIPPING;
      const order: Order = {
        number: nextNumber.current++,
        mine: true,
        items: snapshot.lines.map((l) => `${PRODUCTS.find((p) => p.id === l.id)!.title} × ${l.qty}`).join(', '),
        total: round2(sub - serverDiscount + serverVat + serverShip),
        cartTotal: round2(snapshot.total),
        createdAt: Date.now(),
      };
      ordersPerCart.current[snapshot.cart] = (ordersPerCart.current[snapshot.cart] ?? 0) + 1;
      if (has('double-order') && ordersPerCart.current[snapshot.cart] > 1) trigger('double-order');
      if (has('order-total-mismatch') && snapshot.discount > 0) trigger('order-total-mismatch');
      if (has('stock-not-decremented')) trigger('stock-not-decremented');
      else setStock((s) => {
        const next = { ...s };
        snapshot.lines.forEach((l) => { next[l.id] = Math.max(0, next[l.id] - l.qty); });
        return next;
      });
      setOrders((os) => [...os, order]);
      setPlaced((ps) => [...ps, order]);
      setLines([]);
      setCouponUses(0);
      setCouponMsg(null);
      setProcessing(false);
      setUrl(`pustakghar.np/orders/${order.number}`);
    }, 900);
  };

  // A new cart starts once the previous order has gone through.
  useEffect(() => {
    if (lines.length === 0) cartId.current += 1;
  }, [lines.length]);

  const status = (o: Order) => {
    if (!o.mine) return 'Dispatched';
    if (has('status-wrong')) return o.number % 2 === 0 ? 'Delivered' : 'Processing';
    return 'Processing';
  };

  const lookUp = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(track.replace(/[^0-9]/g, ''));
    const o = orders.find((x) => x.number === n) ?? null;
    setTracked(o ?? 'none');
    setUrl(`pustakghar.np/track?order=${n || ''}`);
    if (o && o.mine && has('status-wrong') && status(o) === 'Delivered') trigger('status-wrong');
  };

  return (
    <div className="hunt-app" aria-label="Pustak Ghar bookshop">
      <div className="hunt-app__bar">
        <span>📚 Pustak Ghar</span>
        <span style={{ fontSize: 14 }} data-spot="badge-stale">
          🛒 Cart <span style={{ background: '#2563eb', color: '#fff', borderRadius: 999, padding: '1px 8px', fontSize: 12 }}>{badge}</span>
        </span>
      </div>
      <div style={{ background: '#dbeafe', color: '#1e3a8a', fontSize: 13, padding: '8px 20px' }}>
        Free shipping on orders of Rs 2,000 or more · Use code SAVE10 for 10% off
      </div>
      <div className="hunt-app__body">
        <div className="h-card">
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <input className="h-input" data-spot="search-case" style={{ flex: 1, minWidth: 160 }} placeholder="Search books or authors" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search books" />
            <select className="h-input" data-spot="sort-string" style={{ width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value as 'featured' | 'price')} aria-label="Sort">
              <option value="featured">Featured</option>
              <option value="price">Price: low to high</option>
            </select>
          </div>
          {products.length === 0 ? (
            <p style={{ fontSize: 14, color: '#64748b' }} data-spot="search-case">No books match “{query}”.</p>
          ) : (
            <div className="h-products" data-spot="sort-string search-case">
              {products.map((p) => (
                <div key={p.id} className="h-product" data-spot="stock-not-decremented">
                  <strong>{p.title}</strong>
                  <span style={{ color: '#64748b', fontSize: 12.5 }}>{p.author}</span>
                  <span className="h-price">{npr(p.price)}</span>
                  <span style={{ color: stock[p.id] ? '#15803d' : '#b91c1c', fontSize: 12 }}>
                    {stock[p.id] ? `In stock · Only ${stock[p.id]} left` : 'Out of stock'}
                  </span>
                  <button type="button" className="h-btn" onClick={() => add(p.id)} disabled={!stock[p.id]}>Add to cart</button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="h-card">
          <h3>Your cart</h3>
          {lines.length === 0 ? (
            <p style={{ fontSize: 14, color: '#64748b' }}>Your cart is empty.</p>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {lines.map((l) => {
                const p = PRODUCTS.find((x) => x.id === l.id)!;
                return (
                  <div key={l.id} className="h-row" style={{ alignItems: 'center' }} data-spot="qty-negative qty-stock">
                    <span style={{ flex: 1 }}>{p.title}</span>
                    <input className="h-input h-qty" type="number" value={l.qty} onChange={(e) => setQty(l.id, e.target.value)} aria-label={`Quantity of ${p.title}`} />
                    <span style={{ width: 100, textAlign: 'right' }}>{npr(p.price * l.qty)}</span>
                    <button type="button" className="h-btn h-btn--ghost" onClick={() => remove(l.id)} aria-label={`Remove ${p.title}`}>✕</button>
                  </div>
                );
              })}
              {qtyError && <div className="h-msg h-msg--err">{qtyError}</div>}
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }} data-spot="coupon-stack">
                <input className="h-input" placeholder="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value)} aria-label="Coupon code" />
                <button type="button" className="h-btn" onClick={applyCoupon}>Apply</button>
              </div>
              {couponMsg && <div className={`h-msg ${couponMsg.ok ? 'h-msg--ok' : 'h-msg--err'}`} data-spot="coupon-stack">{couponMsg.text}</div>}
              <div style={{ borderTop: '1px solid #e2e8f0', marginTop: 8, paddingTop: 8 }}>
                <div className="h-row" data-spot="qty-negative"><span>Subtotal</span><span>{npr(subtotal)}</span></div>
                {discount > 0 && <div className="h-row" data-spot="coupon-stack"><span>Discount{couponUses > 1 ? ` (${couponUses}×)` : ''}</span><span>− {npr(discount)}</span></div>}
                <div className="h-row" data-spot="vat-before-discount"><span>VAT (13%)</span><span>{npr(vat)}</span></div>
                <div className="h-row" data-spot="shipping-boundary"><span>Shipping</span><span>{shipping === 0 ? 'Free' : npr(shipping)}</span></div>
                <div className="h-row" style={{ fontWeight: 700 }} data-spot="vat-before-discount coupon-stack"><span>Total</span><span>{npr(total)}</span></div>
              </div>
            </div>
          )}
        </div>

        <form className="h-card" onSubmit={placeOrder} noValidate>
          <h3>Create account & checkout</h3>
          <div style={{ display: 'grid', gap: 10 }}>
            <label>Full name<input className="h-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label data-spot="email-no-domain">Email<input className="h-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label data-spot="phone-message">Mobile number<input className="h-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="98XXXXXXXX" /></label>
            <label data-spot="password-length">Password<input className="h-input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <span style={{ fontSize: 12, color: '#64748b' }}>At least 8 characters.</span>
            </label>
            {formErrors.length > 0 && (
              <div className="h-msg h-msg--err" data-spot="phone-message">{formErrors.map((er, i) => <div key={i}>{er}</div>)}</div>
            )}
            <button type="submit" className="h-btn" style={{ height: 40 }} data-spot="double-order" disabled={processing && !has('double-order')}>
              {processing ? 'Processing…' : 'Place order'}
            </button>
          </div>
        </form>

        {placed.length > 0 && (
          <div className="h-card" style={{ borderColor: '#86efac' }} data-spot="double-order email-no-domain password-length">
            {placed.map((o) => (
              <div key={o.number} data-spot="order-total-mismatch" style={{ marginBottom: 8 }}>
                <h3>✅ Order #{o.number} confirmed</h3>
                <div className="h-row"><span>Items</span><span>{o.items}</span></div>
                <div className="h-row"><span>Cart total shown</span><span>{npr(o.cartTotal)}</span></div>
                <div className="h-row" style={{ fontWeight: 700 }}><span>Amount charged</span><span>{npr(o.total)}</span></div>
              </div>
            ))}
          </div>
        )}

        <form className="h-card" onSubmit={lookUp}>
          <h3>Track an order</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="h-input" placeholder="Order number, e.g. 1004" value={track} onChange={(e) => setTrack(e.target.value)} aria-label="Order number" />
            <button type="submit" className="h-btn">Track</button>
          </div>
          {tracked === 'none' && <div className="h-msg h-msg--err" style={{ marginTop: 8 }}>No order with that number.</div>}
          {tracked && tracked !== 'none' && (
            <div style={{ marginTop: 10, fontSize: 14 }} data-spot="status-wrong">
              <div className="h-row"><span>Order</span><span>#{tracked.number}</span></div>
              <div className="h-row"><span>Status</span><strong>{status(tracked)}</strong></div>
              <div className="h-row"><span>Items</span><span>{tracked.mine ? tracked.items : 'Hidden: not your order'}</span></div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
