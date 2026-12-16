import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg, fmtDate, money } from '../api';
import { useAuth, useCart, useCompare, useToast } from '../context/AppContext';
import { BackLink, Empty, Modal, Spinner, Stars, useFetch, SafeImg } from '../components/ui';
import ProductCard from '../components/ProductCard';

export default function ProductDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(`/products/${id}`, [useAuth().user?.id]);
  const { user } = useAuth();
  const { add } = useCart();
  const compare = useCompare();
  const toast = useToast();
  const nav = useNavigate();
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [report, setReport] = useState(false);
  const [reason, setReason] = useState('');

  if (loading) return <Spinner />;
  if (error) return <div className="mx-auto max-w-3xl px-4 py-10"><Empty title="Product not found" hint={error} action={<Link className="btn-primary" to="/products">Back to shop</Link>} /></div>;
  const p = data.product;
  const isCustomer = user?.role === 'customer';
  const stock = Number(p.stock);
  const specs = Object.entries(p.specs || {});

  const addToCart = async () => { if (!user) return nav('/login'); await add(p.id, qty); };
  const wish = async () => {
    if (!user) return nav('/login');
    try {
      p.in_wishlist ? await api.delete(`/wishlist/${p.id}`) : await api.post(`/wishlist/${p.id}`);
      reload();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const submitReview = async (e) => {
    e.preventDefault();
    try { await api.post('/reviews', { product_id: p.id, rating, comment }); toast.success('Thanks for your review!'); setComment(''); reload(); }
    catch (err) { toast.error(errMsg(err)); }
  };
  const submitReport = async (e) => {
    e.preventDefault();
    try { await api.post(`/products/${p.id}/report`, { reason }); toast.success('Report sent to moderators'); setReport(false); setReason(''); }
    catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <BackLink to="/products">All products</BackLink>
      <div className="grid gap-8 md:grid-cols-2">
        <div className="card relative overflow-hidden p-2"><SafeImg src={p.image_url} alt={p.name} className="aspect-[4/3] w-full rounded-xl object-cover" /></div>
        <div>
          <Link to={`/stores/${p.store_id}`} className="text-sm font-semibold text-brand-700 hover:underline">{p.store_name}</Link>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">{p.name}</h1>
          <div className="mt-2"><Stars value={p.rating} count={p.review_count} /></div>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="gradient-text font-display text-4xl font-extrabold">{money(p.price)}</span>
            {p.compare_at_price && Number(p.compare_at_price) > Number(p.price) && <span className="text-lg text-stone-400 line-through">{money(p.compare_at_price)}</span>}
          </div>
          <p className="mt-4 text-stone-600">{p.description}</p>
          <p className={`mt-4 text-sm font-semibold ${stock > 5 ? 'text-emerald-600' : stock > 0 ? 'text-amber-600' : 'text-rose-600'}`}>
            {stock > 5 ? 'In stock' : stock > 0 ? `Only ${stock} left` : 'Out of stock'}
          </p>
          {p.status !== 'published' && <p className="mt-2 rounded bg-amber-50 p-2 text-sm text-amber-800">This listing is not public ({p.status}).</p>}

          {(!user || isCustomer) && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <input type="number" min="1" max={stock || 1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value)))} className="input w-20" />
              <button className="btn-primary" disabled={stock <= 0} onClick={addToCart}>Add to cart</button>
              <button className="btn-outline" onClick={wish}>{p.in_wishlist ? '♥ Saved' : '♡ Save'}</button>
              <button className={compare.has(p.id) ? 'btn-primary' : 'btn-outline'} onClick={() => compare.toggle(p.id)}>{compare.has(p.id) ? '✓ In compare' : 'Compare'}</button>
            </div>
          )}
          {isCustomer && <button onClick={() => setReport(true)} className="mt-4 text-xs text-stone-400 underline hover:text-stone-600">Report this listing</button>}

          {specs.length > 0 && (
            <div className="card mt-6 overflow-hidden">
              <p className="border-b border-stone-200 bg-stone-50 px-4 py-2 text-sm font-bold">Specifications</p>
              <dl>{specs.map(([k, v]) => (
                <div key={k} className="flex border-b border-stone-100 px-4 py-2 text-sm last:border-0"><dt className="w-40 text-stone-500">{k}</dt><dd className="font-medium">{v}</dd></div>
              ))}</dl>
            </div>
          )}
        </div>
      </div>

      <section className="mt-12">
        <h2 className="mb-4 text-xl font-bold">Customer reviews</h2>
        {p.can_review && (
          <form onSubmit={submitReview} className="card mb-6 space-y-3 p-5">
            <p className="font-semibold">Share your experience</p>
            <div className="flex gap-1 text-2xl">{[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} onClick={() => setRating(n)} className={n <= rating ? 'text-amber-400' : 'text-stone-300'}>★</button>
            ))}</div>
            <textarea className="input" rows="3" placeholder="What did you think?" value={comment} onChange={(e) => setComment(e.target.value)} />
            <button className="btn-primary">Submit review</button>
          </form>
        )}
        {p.reviews.length === 0 ? <p className="text-sm text-stone-500">No reviews yet. Verified buyers can review after delivery.</p> : (
          <div className="space-y-3">{p.reviews.map((r) => (
            <div key={r.id} className="card p-4">
              <div className="flex items-center justify-between"><Stars value={r.rating} /><span className="text-xs text-stone-400">{fmtDate(r.created_at)}</span></div>
              <p className="mt-1 text-sm font-semibold">{r.customer_name}</p>
              {r.comment && <p className="mt-1 text-sm text-stone-600">{r.comment}</p>}
            </div>
          ))}</div>
        )}
      </section>

      {p.related.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-bold">You may also like</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">{p.related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}

      {report && (
        <Modal title="Report this listing" onClose={() => setReport(false)}>
          <form onSubmit={submitReport} className="space-y-3">
            <textarea required className="input" rows="4" placeholder="Why are you reporting this product?" value={reason} onChange={(e) => setReason(e.target.value)} />
            <button className="btn-danger w-full">Send report</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
