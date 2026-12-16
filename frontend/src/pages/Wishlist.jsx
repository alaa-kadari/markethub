import { Link } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useToast } from '../context/AppContext';
import { Empty, Spinner, useFetch } from '../components/ui';
import ProductCard from '../components/ProductCard';

export default function Wishlist() {
  const { data, loading, reload } = useFetch('/wishlist');
  const toast = useToast();
  if (loading) return <Spinner />;
  const remove = async (id) => { try { await api.delete(`/wishlist/${id}`); reload(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-4 text-2xl font-extrabold">Wishlist</h1>
      {data.products.length === 0 ? <Empty title="Nothing saved yet" action={<Link to="/products" className="btn-primary">Browse products</Link>} /> : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {data.products.map((p) => (
            <div key={p.id}>
              <ProductCard p={p} />
              <button onClick={() => remove(p.id)} className="mt-1 w-full text-center text-xs text-stone-500 underline">Remove from wishlist</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
