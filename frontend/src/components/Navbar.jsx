import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import api, { fmtDateTime } from '../api';
import { useAuth, useCart, useCompare } from '../context/AppContext';

export function Logo({ light = false }) {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label="MarketHub home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-orange-400 shadow-lg shadow-violet-500/30 transition group-hover:rotate-6">
        <svg viewBox="0 0 64 64" className="h-5 w-5"><path d="M16 46V20l16 16 16-16v26" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      <span className={`font-display text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-stone-900'}`}>Market<span className="gradient-text">Hub</span></span>
    </Link>
  );
}

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const flip = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('mh_theme', next ? 'dark' : 'light'); } catch { /* ignore */ }
    setDark(next);
  };
  return (
    <button onClick={flip} aria-label="Toggle dark mode" title={dark ? 'Switch to light' : 'Switch to dark'}
      className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-white/70 text-base transition hover:border-brand-400 hover:rotate-12">
      {dark ? '☀️' : '🌙'}
    </button>
  );
}

function Bell() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ notifications: [], unread: 0 });
  const nav = useNavigate();
  const ref = useRef();

  const load = () => api.get('/notifications').then((r) => setData(r.data)).catch(() => {});
  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next) { await load(); }
    else if (data.unread) { await api.post('/notifications/read'); load(); }
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={toggle} className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-white/70 transition hover:border-brand-400" aria-label="Notifications">
        <span className="text-base">🔔</span>
        {data.unread > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-orange-500 px-1 text-[10px] font-bold text-white">{data.unread}</span>}
      </button>
      {open && (
        <div className="card absolute right-0 z-50 mt-3 max-h-96 w-80 animate-rise overflow-y-auto p-1.5 shadow-2xl">
          <p className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-stone-400">Notifications</p>
          {data.notifications.length === 0 && <p className="p-4 text-sm text-stone-500">You're all caught up ✨</p>}
          {data.notifications.map((n) => (
            <button key={n.id} onClick={() => { setOpen(false); api.post('/notifications/read'); n.link && nav(n.link); }}
              className={`block w-full rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-stone-100 ${n.is_read ? '' : 'bg-brand-50'}`}>
              <p className="font-medium text-stone-700">{n.message}</p>
              <p className="mt-0.5 text-xs text-stone-400">{fmtDateTime(n.created_at)}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const { ids } = useCompare();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState(false);

  const search = (e) => { e.preventDefault(); nav(`/products?search=${encodeURIComponent(q)}`); };
  const dash = user?.role === 'seller' ? '/seller' : user?.role === 'admin' ? '/admin' : null;
  const link = ({ isActive }) => `relative rounded-lg px-3 py-1.5 text-sm font-semibold transition ${isActive ? 'bg-brand-100 text-brand-700' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'}`;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-white/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Logo />
        <form onSubmit={search} className="relative order-last w-full md:order-none md:max-w-md md:flex-1">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400">⌕</span>
          <input className="input rounded-full pl-9" placeholder="Search products or stores…" value={q} onChange={(e) => setQ(e.target.value)} />
        </form>
        <nav className="ml-auto flex items-center gap-1.5">
          <NavLink to="/products" className={link}>Shop</NavLink>
          {ids.length > 0 && <NavLink to="/compare" className={link}>Compare <span className="ml-0.5 rounded-full bg-brand-600 px-1.5 text-[10px] text-white">{ids.length}</span></NavLink>}
          {user?.role === 'customer' && (
            <>
              <NavLink to="/wishlist" className={`${link({ isActive: false })} hidden sm:block`}>Wishlist</NavLink>
              <NavLink to="/orders" className={`${link({ isActive: false })} hidden sm:block`}>Orders</NavLink>
              <Link to="/cart" className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-white/70 transition hover:border-brand-400" aria-label="Cart">
                <span className="text-base">🛒</span>
                {cart.count > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-1 text-[10px] font-bold text-white">{cart.count}</span>}
              </Link>
            </>
          )}
          {dash && <Link to={dash} className="btn-primary btn-sm ml-1">{user.role === 'admin' ? 'Admin panel' : 'Seller hub'}</Link>}
          <ThemeToggle />
          {user && <Bell />}
          {user ? (
            <div className="relative">
              <button onClick={() => setMenu(!menu)} className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-sm font-bold text-white shadow-md">
                {user.name?.[0]?.toUpperCase()}
              </button>
              {menu && (
                <div className="card absolute right-0 z-50 mt-3 w-52 animate-rise p-2 shadow-2xl" onMouseLeave={() => setMenu(false)}>
                  <p className="truncate px-3 pt-1 text-sm font-bold">{user.name}</p>
                  <p className="truncate px-3 pb-2 text-xs capitalize text-stone-500">{user.role}</p>
                  <button onClick={() => { logout(); setMenu(false); nav('/'); }} className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-stone-100">Log out</button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="btn-outline btn-sm">Log in</Link>
              <Link to="/register" className="btn-primary btn-sm">Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
