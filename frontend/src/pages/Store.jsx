import { useParams } from 'react-router-dom';
import { Empty, Spinner, Stars, useFetch } from '../components/ui';
import ProductCard from '../components/ProductCard';

export default function Store() {
  const { id } = useParams();
  const store = useFetch(`/stores/${id}`);
  const prods = useFetch(`/products?store=${id}&per_page=48`);
  if (store.loading) return <Spinner />;
  if (store.error) return <div className="mx-auto max-w-3xl px-4 py-10"><Empty title="Store not found" /></div>;
  const s = store.data.store;
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="card mb-8 flex items-center gap-5 p-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-100 text-2xl font-extrabold text-brand-700">{s.name[0]}</div>
        <div>
          <h1 className="text-2xl font-extrabold">{s.name}</h1>
          <p className="text-stone-600">{s.description}</p>
          <p className="mt-1 text-sm text-stone-500">{s.product_count} products {s.rating && <> · <Stars value={s.rating} count={undefined} /> {Number(s.rating).toFixed(1)}</>}</p>
        </div>
      </div>
      {prods.loading ? <Spinner /> : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{prods.data.products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      )}
    </div>
  );
}
