import { Link, useNavigate } from 'react-router-dom';
import { money } from '../api';
import { useAuth, useCart, useCompare } from '../context/AppContext';
import { SafeImg, Stars } from './ui';

export default function ProductCard({ p, index = 0 }) {
  const { user } = useAuth();
  const { add } = useCart();
  const compare = useCompare();
  const nav = useNavigate();
  const stock = Number(p.stock);
  const sold = stock <= 0;
  const price = Number(p.price);
  const was = Number(p.compare_at_price || 0);
  const onSale = was > price;
  const off = onSale ? Math.round((1 - price / was) * 100) : 0;

  const addToCart = () => {
    if (!user) return nav('/login');
    if (user.role !== 'customer') return;
    add(p.id, 1);
  };

  return (
    <div className="card group flex animate-rise flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-500/10" style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}>
      <div className="relative aspect-[4/3] overflow-hidden bg-stone-100">
        <Link to={`/products/${p.id}`} className="block h-full">
          <SafeImg src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
        </Link>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-stone-950/40 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />

        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {onSale && <span className="rounded-full bg-gradient-to-r from-rose-500 to-orange-500 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-md">−{off}%</span>}
          {!sold && stock <= 5 && <span className="rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-amber-950 shadow-md">Only {stock} left</span>}
        </div>

        <button onClick={() => compare.toggle(p.id)} title={compare.has(p.id) ? 'Remove from compare' : 'Add to compare'} aria-label="Compare"
          className={`absolute right-3 top-3 flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-bold shadow-md backdrop-blur transition ${compare.has(p.id) ? 'bg-brand-600 text-white' : 'bg-white/85 text-stone-700 hover:bg-white'}`}>
          {compare.has(p.id) ? '✓ Comparing' : '⇄ Compare'}
        </button>

        {sold && <div className="absolute inset-0 flex items-center justify-center bg-stone-950/55 backdrop-blur-[2px]"><span className="rounded-full bg-white px-4 py-1.5 text-sm font-bold text-stone-800">Sold out</span></div>}

        {!sold && (!user || user.role === 'customer') && (
          <button onClick={addToCart} className="btn-primary absolute inset-x-3 bottom-3 translate-y-12 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            🛒 Quick add
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <Link to={`/stores/${p.store_id}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 transition hover:text-brand-700">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-[9px] font-bold text-white">{p.store_name?.[0]}</span>
          {p.store_name}
        </Link>
        <Link to={`/products/${p.id}`} className="mt-1.5 line-clamp-2 font-display text-[15px] font-semibold leading-snug transition hover:text-brand-700">{p.name}</Link>
        <div className="mt-1.5"><Stars value={p.rating} count={p.review_count} /></div>
        <div className="mt-auto flex items-end justify-between pt-3">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-xl font-extrabold">{money(price)}</span>
            {onSale && <span className="text-sm text-stone-400 line-through">{money(was)}</span>}
          </div>
          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-500">{p.category_name}</span>
        </div>
      </div>
    </div>
  );
}
