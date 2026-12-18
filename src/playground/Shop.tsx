import { useMemo, useState } from 'react';

/*
 * "Pustak Ghar", a tiny bookshop with bugs planted ON PURPOSE.
 * Every bug is listed in ./bugs.ts. Do not "fix" them.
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
  name: string;
  phone: string;
  address: string;
  items: string;
  total: number;
}

const OTHER_ORDERS: Order[] = [
  { number: 1001, name: 'Bikash Thapa', phone: '9841234567', address: 'Baneshwor-10, Kathmandu', items: 'Seto Dharti × 1', total: 1165.87 },
  { number: 1002, name: 'Anisha Gurung', phone: '9802345678', address: 'Lakeside-6, Pokhara', items: 'Muna Madan × 2', total: 941 },
  { number: 1003, name: 'Prakash Rai', phone: '9813456789', address: 'Dharan-15, Sunsari', items: 'Karnali Blues × 1', total: 658.5 },
];

const VAT = 0.13;
const SHIPPING = 150;
const npr = (n: number) => `Rs ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Pretend server. It recalculates the total itself (BUG: forgets the discount). */
function fakeCreateOrder(lines: Line[], customer: { name: string; phone: string }, number: number): Order {
  const subtotal = lines.reduce((s, l) => s + (PRODUCTS.find((p) => p.id === l.id)!.price * l.qty), 0);
  const total = subtotal + subtotal * VAT + (subtotal > 2000 ? 0 : SHIPPING);
  return {
    number,
    name: customer.name,
    phone: customer.phone,
    address: 'Your address',
    items: lines.map((l) => `${PRODUCTS.find((p) => p.id === l.id)!.title} × ${l.qty}`).join(', '),
    total: Math.round(total * 100) / 100,
  };
}

export default function Shop({ onInteract }: { onInteract?: () => void }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'featured' | 'price'>('featured');
  const [lines, setLines] = useState<Line[]>([]);
  const [badge, setBadge] = useState(0);
  const [qtyError, setQtyError] = useState<string | null>(null);
  const [coupon, setCoupon] = useState('');
  const [couponUses, setCouponUses] = useState(0);
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [orders, setOrders] = useState<Order[]>(OTHER_ORDERS);
  const [placed, setPlaced] = useState<{ order: Order; cartTotal: number } | null>(null);
  const [track, setTrack] = useState('');
  const [tracked, setTracked] = useState<Order | null | 'none'>(null);

  const touch = () => onInteract?.();

  const products = useMemo(() => {
    const list = PRODUCTS.filter((p) => p.title.includes(query.trim()) || p.author.includes(query.trim()));
    if (sort === 'price') return [...list].sort((a, b) => String(a.price).localeCompare(String(b.price)));
    return list;
  }, [query, sort]);

  const add = (id: number) => {
    touch();
    setLines((ls) => (ls.some((l) => l.id === id) ? ls.map((l) => (l.id === id ? { ...l, qty: l.qty + 1 } : l)) : [...ls, { id, qty: 1 }]));
    setBadge((b) => b + 1);
    setPlaced(null);
  };

  const setQty = (id: number, raw: string) => {
    touch();
    const qty = Number(raw);
    const p = PRODUCTS.find((x) => x.id === id)!;
    if (Number.isNaN(qty)) return;
    if (qty > p.stock + 1) {
      setQtyError(`Only ${p.stock} copies of ${p.title} in stock.`);
      return;
    }
    setQtyError(null);
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, qty } : l)));
  };

  const remove = (id: number) => {
    touch();
    setLines((ls) => ls.filter((l) => l.id !== id));
  };

  const applyCoupon = () => {
    touch();
    if (coupon.trim().toUpperCase() === 'SAVE10') {
      setCouponUses((n) => n + 1);
      setCouponMsg({ ok: true, text: 'Coupon SAVE10 applied: 10% off.' });
    } else {
      setCouponMsg({ ok: false, text: 'That coupon code is not valid.' });
    }
  };

  const subtotal = lines.reduce((s, l) => s + PRODUCTS.find((p) => p.id === l.id)!.price * l.qty, 0);
  const discount = Math.min(subtotal, subtotal * 0.1 * couponUses);
  const vat = subtotal * VAT;
  const shipping = lines.length === 0 ? 0 : subtotal > 2000 ? 0 : SHIPPING;
  const total = subtotal - discount + vat + shipping;

  const placeOrder = (e: React.FormEvent) => {
    e.preventDefault();
    touch();
    const errs: string[] = [];
    if (!form.name.trim()) errs.push('Please enter your name.');
    if (!/^[^@\s]+@/.test(form.email)) errs.push('Please enter a valid email address.');
    if (!/^9[678]\d{8}$/.test(form.phone.replace(/\s/g, ''))) errs.push('Please enter a valid email address.');
    if (form.password.length < 6) errs.push('Password must be at least 8 characters.');
    if (lines.length === 0) errs.push('Your cart is empty.');
    setFormErrors(errs);
    if (errs.length) return;
    const order = fakeCreateOrder(lines, form, 1000 + orders.length + 1);
    setOrders((os) => [...os, order]);
    setPlaced({ order, cartTotal: Math.round(total * 100) / 100 });
    setLines([]);
    setCouponUses(0);
    setCouponMsg(null);
  };

  const lookUp = (e: React.FormEvent) => {
    e.preventDefault();
    touch();
    const n = Number(track.replace(/[^0-9]/g, ''));
    setTracked(orders.find((o) => o.number === n) ?? 'none');
  };

  return (
    <div className="hunt-app" aria-label="Bug Hunt practice shop">
      <div className="hunt-app__bar">
        <span>📚 Pustak Ghar</span>
        <span style={{ fontSize: 14 }}>🛒 Cart <span style={{ background: '#2563eb', color: '#fff', borderRadius: 999, padding: '1px 8px', fontSize: 12 }}>{badge}</span></span>
      </div>
      <div style={{ background: '#dbeafe', color: '#1e3a8a', fontSize: 13, padding: '8px 20px' }}>
        Free shipping on orders of Rs 2,000 or more · Use code SAVE10 for 10% off
      </div>
      <div className="hunt-app__body">
        <div className="h-card">
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <input className="h-input" style={{ flex: 1, minWidth: 160 }} placeholder="Search books or authors" value={query} onChange={(e) => { setQuery(e.target.value); touch(); }} aria-label="Search books" />
            <select className="h-input" style={{ width: 'auto' }} value={sort} onChange={(e) => { setSort(e.target.value as 'featured' | 'price'); touch(); }} aria-label="Sort">
              <option value="featured">Featured</option>
              <option value="price">Price: low to high</option>
            </select>
          </div>
          {products.length === 0 ? (
            <p style={{ fontSize: 14, color: '#64748b' }}>No books match “{query}”.</p>
          ) : (
            <div className="h-products">
              {products.map((p) => (
                <div key={p.id} className="h-product">
                  <strong>{p.title}</strong>
                  <span style={{ color: '#64748b', fontSize: 12.5 }}>{p.author}</span>
                  <span className="h-price">{npr(p.price)}</span>
                  <span className="h-low">In stock · Only {p.stock} left</span>
                  <button type="button" className="h-btn" onClick={() => add(p.id)}>Add to cart</button>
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
                  <div key={l.id} className="h-row" style={{ alignItems: 'center' }}>
                    <span style={{ flex: 1 }}>{p.title}</span>
                    <input className="h-input h-qty" type="number" value={l.qty} onChange={(e) => setQty(l.id, e.target.value)} aria-label={`Quantity of ${p.title}`} />
                    <span style={{ width: 100, textAlign: 'right' }}>{npr(p.price * l.qty)}</span>
                    <button type="button" className="h-btn h-btn--ghost" onClick={() => remove(l.id)} aria-label={`Remove ${p.title}`}>✕</button>
                  </div>
                );
              })}
              {qtyError && <div className="h-msg h-msg--err">{qtyError}</div>}
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <input className="h-input" placeholder="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value)} aria-label="Coupon code" />
                <button type="button" className="h-btn" onClick={applyCoupon}>Apply</button>
              </div>
              {couponMsg && <div className={`h-msg ${couponMsg.ok ? 'h-msg--ok' : 'h-msg--err'}`}>{couponMsg.text}</div>}
              <div style={{ borderTop: '1px solid #e2e8f0', marginTop: 8, paddingTop: 8 }}>
                <div className="h-row"><span>Subtotal</span><span>{npr(subtotal)}</span></div>
                {discount > 0 && <div className="h-row"><span>Discount</span><span>− {npr(discount)}</span></div>}
                <div className="h-row"><span>VAT (13%)</span><span>{npr(vat)}</span></div>
                <div className="h-row"><span>Shipping</span><span>{shipping === 0 ? 'Free' : npr(shipping)}</span></div>
                <div className="h-row" style={{ fontWeight: 700 }}><span>Total</span><span>{npr(total)}</span></div>
              </div>
            </div>
          )}
        </div>

        <form className="h-card" onSubmit={placeOrder} noValidate>
          <h3>Create account & checkout</h3>
          <div style={{ display: 'grid', gap: 10 }}>
            <label>Full name<input className="h-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label>Email<input className="h-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label>Mobile number<input className="h-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="98XXXXXXXX" /></label>
            <label>Password<input className="h-input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <span style={{ fontSize: 12, color: '#64748b' }}>At least 8 characters.</span>
            </label>
            {formErrors.length > 0 && (
              <div className="h-msg h-msg--err">{formErrors.map((er, i) => <div key={i}>{er}</div>)}</div>
            )}
            <button type="submit" className="h-btn" style={{ height: 40 }}>Place order</button>
          </div>
        </form>

        {placed && (
          <div className="h-card" style={{ borderColor: '#86efac' }}>
            <h3>✅ Order #{placed.order.number} confirmed</h3>
            <div className="h-row"><span>Items</span><span>{placed.order.items}</span></div>
            <div className="h-row"><span>Cart total shown</span><span>{npr(placed.cartTotal)}</span></div>
            <div className="h-row" style={{ fontWeight: 700 }}><span>Amount charged</span><span>{npr(placed.order.total)}</span></div>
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
            <div style={{ marginTop: 10, fontSize: 14 }}>
              <div className="h-row"><span>Order</span><span>#{tracked.number} · Dispatched</span></div>
              <div className="h-row"><span>Customer</span><span>{tracked.name}</span></div>
              <div className="h-row"><span>Phone</span><span>{tracked.phone}</span></div>
              <div className="h-row"><span>Deliver to</span><span>{tracked.address}</span></div>
              <div className="h-row"><span>Items</span><span>{tracked.items}</span></div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
