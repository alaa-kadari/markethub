import { Link } from 'react-router-dom';
import { useCart, useCompare } from '../context/AppContext';
import { money } from '../api';
import { Empty, Spinner, Stars, useFetch, SafeImg } from '../components/ui';

export default function Compare() {
  const { ids, toggle, clear } = useCompare();
  const { add } = useCart();
  const { data, loading, error } = useFetch(ids.length >= 2 ? `/products/compare?ids=${ids.join(',')}` : null, [ids.join(',')]);

  if (ids.length < 2) return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Empty title="Pick at least two products to compare" hint="Use the Compare button on any product card." action={<Link to="/products" className="btn-primary">Browse products</Link>} />
    </div>
  );
  if (loading) return <Spinner />;
  if (error) return <div className="mx-auto max-w-3xl px-4 py-10"><Empty title="Couldn't load comparison" hint={error} action={<button className="btn-outline" onClick={clear}>Clear list</button>} /></div>;

  const { products, spec_keys } = data;
  const rows = [
    ['Price', (p) => <span className="text-lg font-extrabold">{money(p.price)}</span>],
    ['Rating', (p) => <Stars value={p.rating} count={p.review_count} />],
    ['Seller', (p) => <Link className="text-brand-700 hover:underline" to={`/stores/${p.store_id}`}>{p.store_name}</Link>],
    ['Category', (p) => p.category_name],
    ['Availability', (p) => Number(p.stock) > 0 ? <span className="font-semibold text-emerald-600">{p.stock > 5 ? 'In stock' : `Only ${p.stock} left`}</span> : <span className="font-semibold text-rose-600">Out of stock</span>],
    ...spec_keys.map((k) => [k, (p) => p.specs[k] || <span className="text-stone-300">—</span>]),
  ];
  const cheapest = Math.min(...products.map((p) => Number(p.price)));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">Compare products</h1>
        <button className="btn-outline btn-sm" onClick={clear}>Clear all</button>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr>
              <th className="w-36 p-4"></th>
              {products.map((p) => (
                <th key={p.id} className="p-4 text-left align-top">
                  <SafeImg src={p.image_url} alt="" className="mb-2 aspect-[4/3] w-full rounded-lg object-cover" />
                  <Link to={`/products/${p.id}`} className="block font-bold hover:text-brand-700">{p.name}</Link>
                  {Number(p.price) === cheapest && <span className="mt-1 inline-block rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">Lowest price</span>}
                  <div className="mt-2 flex gap-2">
                    <button className="btn-primary btn-sm" disabled={Number(p.stock) <= 0} onClick={() => add(p.id, 1)}>Add to cart</button>
                    <button className="btn-outline btn-sm" onClick={() => toggle(p.id)}>Remove</button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, render]) => (
              <tr key={label} className="border-t border-stone-100">
                <td className="p-4 font-semibold text-stone-500">{label}</td>
                {products.map((p) => <td key={p.id} className="p-4">{render(p)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
