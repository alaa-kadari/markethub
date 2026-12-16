import { useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useFetch, GridSkeleton, Empty, catStyle } from '../components/ui';
import ProductCard from '../components/ProductCard';

export default function Products() {
  const [sp, setSp] = useSearchParams();
  const cats = useFetch('/categories');
  const qs = sp.toString();
  const { data, loading } = useFetch(`/products?${qs}`);
  const [min, setMin] = useState(sp.get('min') || '');
  const [max, setMax] = useState(sp.get('max') || '');
  const [search, setSearch] = useState(sp.get('search') || '');
  useEffect(() => { setSearch(sp.get('search') || ''); }, [sp]);

  const set = (k, v) => {
    const n = new URLSearchParams(sp);
    v ? n.set(k, v) : n.delete(k);
    if (k !== 'page') n.delete('page');
    setSp(n);
  };

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[260px_1fr]">
      <aside className="card h-fit space-y-5 p-5 lg:sticky lg:top-24">
        <div>
          <p className="label">Search</p>
          <form onSubmit={(e) => { e.preventDefault(); set('search', search); }}>
            <input className="input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" />
          </form>
        </div>
        <div>
          <p className="label">Category</p>
          <div className="flex flex-wrap gap-2 text-sm">
            <button onClick={() => set('category', '')} className={`rounded-full border px-3 py-1.5 font-semibold transition ${!sp.get('category') ? 'border-transparent bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow' : 'border-stone-300 text-stone-600 hover:border-brand-400'}`}>All</button>
            {cats.data?.categories.map((c) => (
              <button key={c.id} onClick={() => set('category', c.id)} className={`rounded-full border px-3 py-1.5 font-semibold transition ${sp.get('category') == c.id ? 'border-transparent bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow' : 'border-stone-300 text-stone-600 hover:border-brand-400'}`}>{catStyle(c.name).icon} {c.name}</button>
            ))}
          </div>
        </div>
        <div>
          <p className="label">Price</p>
          <div className="flex gap-2">
            <input className="input" type="number" min="0" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value)} />
            <input className="input" type="number" min="0" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value)} />
          </div>
          <button className="btn-outline btn-sm mt-2 w-full" onClick={() => { const n = new URLSearchParams(sp); min ? n.set('min', min) : n.delete('min'); max ? n.set('max', max) : n.delete('max'); n.delete('page'); setSp(n); }}>Apply</button>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!sp.get('in_stock')} onChange={(e) => set('in_stock', e.target.checked ? '1' : '')} /> In stock only
        </label>
        <button className="text-sm text-stone-500 underline" onClick={() => { setMin(''); setMax(''); setSp({}); }}>Clear filters</button>
      </aside>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-stone-500">{data ? `${data.total} product${data.total === 1 ? '' : 's'}` : ''}</p>
          <select className="input w-auto" value={sp.get('sort') || 'newest'} onChange={(e) => set('sort', e.target.value)}>
            <option value="newest">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="rating">Top rated</option>
          </select>
        </div>
        {loading ? <GridSkeleton count={6} cols="sm:grid-cols-2 xl:grid-cols-3" /> : data.products.length === 0 ? <Empty icon="🔍" title="No products found" hint="Try different filters or search terms." /> : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {data.products.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}
            </div>
            {data.pages > 1 && (
              <div className="mt-8 flex justify-center gap-2">
                {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) => (
                  <button key={n} onClick={() => set('page', n)} className={`h-9 w-9 rounded-lg text-sm font-semibold ${data.page === n ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow' : 'border border-stone-300 bg-white'}`}>{n}</button>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
