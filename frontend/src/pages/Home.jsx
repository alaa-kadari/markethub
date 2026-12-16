import { Link } from 'react-router-dom';
import { money } from '../api';
import { GridSkeleton, SafeImg, catStyle, useFetch } from '../components/ui';
import ProductCard from '../components/ProductCard';

const TICKER = ['Free delivery on every order', 'One cart · many stores', 'Compare before you buy', 'Track each seller separately', 'Verified buyer reviews', 'Secure simulated checkout'];

function FloatingCard({ p, className, tilt, slow }) {
  if (!p) return null;
  return (
    <Link to={`/products/${p.id}`} style={{ '--tilt': tilt }}
      className={`absolute w-56 rounded-2xl border border-white/20 bg-white/10 p-2.5 shadow-2xl shadow-black/30 backdrop-blur-xl transition hover:scale-105 ${slow ? 'animate-float-slow' : 'animate-float'} ${className}`}>
      <SafeImg src={p.image_url} alt={p.name} className="aspect-[4/3] w-full rounded-xl object-cover" />
      <div className="flex items-center justify-between px-1.5 pb-1 pt-2.5">
        <p className="line-clamp-1 pr-2 text-sm font-semibold text-white">{p.name}</p>
        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-extrabold text-stone-900">{money(p.price)}</span>
      </div>
    </Link>
  );
}

export default function Home() {
  const cats = useFetch('/categories');
  const latest = useFetch('/products?per_page=8&sort=newest');
  const top = useFetch('/products?per_page=4&sort=rating');
  const hero = useFetch('/products?per_page=3&sort=rating&in_stock=1');
  const hp = hero.data?.products || [];

  return (
    <div>
      {/* ---------------- HERO ---------------- */}
      <section className="mesh-dark relative overflow-hidden text-white">
        <div className="grid-lines absolute inset-0" />
        <div className="pointer-events-none absolute -left-20 top-10 h-72 w-72 animate-blob rounded-full bg-violet-600/30 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-1/4 h-72 w-72 animate-blob rounded-full bg-orange-500/20 blur-3xl [animation-delay:-8s]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 md:py-24 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold backdrop-blur">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> Multi-vendor marketplace · live demo
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Shop many stores.<br />
              <span className="gradient-text">Check out once.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/70">
              Discover products from independent sellers, compare them side by side, and pay in a single checkout — we split the order and track every seller for you.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/products" className="btn-primary px-6 py-3">Start shopping →</Link>
              <Link to="/register?role=seller" className="btn border border-white/25 bg-white/10 px-6 py-3 text-white backdrop-blur hover:bg-white/20">Open your store</Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/60">
              {['Verified reviews', 'Order tracking', 'Product comparison'].map((t) => (
                <span key={t} className="flex items-center gap-2"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400/20 text-[11px] text-emerald-300">✓</span>{t}</span>
              ))}
            </div>
          </div>

          {/* floating product showcase */}
          <div className="relative hidden h-[460px] lg:block">
            <div className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-violet-500/40 via-fuchsia-500/30 to-orange-400/30 blur-3xl" />
            <FloatingCard p={hp[0]} tilt="-5deg" className="left-2 top-0" />
            <FloatingCard p={hp[1]} tilt="4deg" slow className="right-0 top-28" />
            <FloatingCard p={hp[2]} tilt="-2deg" className="bottom-0 left-16" />
          </div>
        </div>

        {/* ticker */}
        <div className="relative border-t border-white/10 bg-black/20 py-3 backdrop-blur">
          <div className="flex w-max animate-marquee gap-10 whitespace-nowrap text-sm font-semibold text-white/70">
            {[...TICKER, ...TICKER, ...TICKER, ...TICKER].map((t, i) => <span key={i} className="flex items-center gap-10">{t}<span className="gradient-text">✦</span></span>)}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-14">
        {/* ---------------- CATEGORIES ---------------- */}
        <section>
          <div className="mb-6 flex items-end justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Explore</p>
              <h2 className="text-2xl font-extrabold md:text-3xl">Shop by category</h2>
            </div>
          </div>
          {cats.loading ? <div className="skeleton h-32" /> : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {cats.data?.categories.map((c, i) => {
                const s = catStyle(c.name);
                return (
                  <Link key={c.id} to={`/products?category=${c.id}`} style={{ animationDelay: `${i * 60}ms` }}
                    className="group relative animate-rise overflow-hidden rounded-2xl p-5 text-white shadow-lg transition duration-300 hover:-translate-y-1 hover:shadow-2xl">
                    <div className={`absolute inset-0 bg-gradient-to-br ${s.grad}`} />
                    <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/15 transition duration-500 group-hover:scale-150" />
                    <div className="relative">
                      <span className="text-3xl drop-shadow">{s.icon}</span>
                      <p className="mt-6 font-display text-lg font-bold leading-tight">{c.name}</p>
                      <p className="text-xs font-medium text-white/80">{c.product_count} products →</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* ---------------- NEW ARRIVALS ---------------- */}
        <section>
          <div className="mb-6 flex items-end justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Just landed</p>
              <h2 className="text-2xl font-extrabold md:text-3xl">New arrivals</h2>
            </div>
            <Link to="/products" className="btn-outline btn-sm">View all →</Link>
          </div>
          {latest.loading ? <GridSkeleton /> : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {latest.data?.products.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}
            </div>
          )}
        </section>

        {/* ---------------- HOW IT WORKS ---------------- */}
        <section className="card overflow-hidden p-8 md:p-12">
          <div className="mb-8 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600">How it works</p>
            <h2 className="text-2xl font-extrabold md:text-3xl">One checkout. Every seller handled.</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              ['01', '🛍️', 'Fill one cart', 'Add products from any store — no juggling separate checkouts.'],
              ['02', '✂️', 'We split the order', 'Your order is divided per seller and stock is reserved instantly.'],
              ['03', '📍', 'Track each parcel', 'Every seller confirms, ships and delivers on their own timeline.'],
            ].map(([n, icon, t, d]) => (
              <div key={n} className="relative rounded-2xl border border-stone-200 bg-stone-50/60 p-6">
                <span className="absolute right-5 top-4 font-display text-4xl font-extrabold text-stone-200">{n}</span>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-2xl shadow-lg shadow-violet-500/25">{icon}</span>
                <h3 className="mt-4 font-display text-lg font-bold">{t}</h3>
                <p className="mt-1 text-sm leading-relaxed text-stone-500">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---------------- TOP RATED ---------------- */}
        {top.data?.products?.some((p) => p.rating) && (
          <section>
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-widest text-brand-600">Loved by buyers</p>
              <h2 className="text-2xl font-extrabold md:text-3xl">Top rated</h2>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {top.data.products.filter((p) => p.rating).map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}
            </div>
          </section>
        )}

        {/* ---------------- SELLER CTA ---------------- */}
        <section className="mesh-dark relative overflow-hidden rounded-3xl p-8 text-white md:p-14">
          <div className="grid-lines absolute inset-0 opacity-70" />
          <div className="relative grid items-center gap-8 md:grid-cols-[1.3fr_1fr]">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-fuchsia-300">For sellers</p>
              <h2 className="mt-2 text-3xl font-extrabold md:text-4xl">Open your store in <span className="gradient-text">minutes</span>.</h2>
              <p className="mt-3 max-w-lg text-white/70">Your own storefront, inventory alerts, promo codes and a live analytics dashboard. We only earn when you sell.</p>
              <Link to="/register?role=seller" className="btn-primary mt-6 px-6 py-3">Become a seller →</Link>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[['📊', 'Analytics'], ['📦', 'Inventory'], ['🏷️', 'Promo codes']].map(([i, t]) => (
                <div key={t} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur"><div className="text-2xl">{i}</div><p className="mt-1 text-xs font-semibold">{t}</p></div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
