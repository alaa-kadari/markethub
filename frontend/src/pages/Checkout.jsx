import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errMsg, money } from '../api';
import { useAuth, useCart, useToast } from '../context/AppContext';
import { Empty } from '../components/ui';

export default function Checkout() {
  const { user } = useAuth();
  const { cart, reload } = useCart();
  const toast = useToast();
  const nav = useNavigate();
  const [f, setF] = useState({ shipping_name: user?.name || '', shipping_phone: user?.phone || '', shipping_address: '', payment_method: 'card' });
  const [code, setCode] = useState('');
  const [promos, setPromos] = useState([]); // [{code, discount}]
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState([]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (!cart.items.length) return <div className="mx-auto max-w-3xl px-4 py-10"><Empty title="Nothing to check out" action={<Link to="/products" className="btn-primary">Shop now</Link>} /></div>;

  const discount = promos.reduce((s, p) => s + p.discount, 0);
  const total = cart.subtotal - discount;
  const sellers = new Set(cart.items.map((i) => i.store_id)).size;

  const applyCode = async () => {
    try {
      const { data } = await api.post('/promo/check', { code });
      if (promos.some((p) => p.store_id === data.store_id)) return toast.error('A code is already applied for that seller');
      setPromos([...promos, { code: code.toUpperCase(), discount: data.discount, store_id: data.store_id, pct: data.discount_percent }]);
      setCode('');
      toast.success(`${data.discount_percent}% off applied`);
    } catch (e) { toast.error(errMsg(e)); }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setProblems([]);
    try {
      const { data } = await api.post('/checkout', { ...f, promo_codes: promos.map((p) => p.code) });
      await reload();
      toast.success('Order placed!');
      nav(`/orders/${data.order_id}`, { state: { placed: true, sellers: data.seller_orders } });
    } catch (err) {
      const d = err.response?.data;
      if (d?.errors) setProblems(d.errors); else toast.error(errMsg(err));
      reload();
    } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <h1 className="text-2xl font-extrabold">Checkout</h1>
        {problems.length > 0 && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"><p className="font-bold">Please review your cart:</p><ul className="ml-4 list-disc">{problems.map((p) => <li key={p}>{p}</li>)}</ul></div>}
        <div className="card space-y-4 p-5">
          <h2 className="font-bold">Delivery details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label><span className="label">Full name</span><input required className="input" value={f.shipping_name} onChange={set('shipping_name')} /></label>
            <label><span className="label">Phone</span><input required className="input" value={f.shipping_phone} onChange={set('shipping_phone')} /></label>
          </div>
          <label className="block"><span className="label">Delivery address</span><textarea required rows="3" className="input" value={f.shipping_address} onChange={set('shipping_address')} /></label>
        </div>
        <div className="card space-y-3 p-5">
          <h2 className="font-bold">Payment <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Simulated</span></h2>
          {[['card', 'Card (simulated — no real charge)'], ['cash_on_delivery', 'Cash on delivery']].map(([v, l]) => (
            <label key={v} className="flex cursor-pointer items-center gap-3 rounded-lg border border-stone-200 p-3 text-sm has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50">
              <input type="radio" name="pay" checked={f.payment_method === v} onChange={() => setF({ ...f, payment_method: v })} /> {l}
            </label>
          ))}
        </div>
      </div>
      <aside className="card h-fit space-y-3 p-5">
        <h2 className="font-bold">Summary</h2>
        {cart.items.map((i) => <div key={i.product_id} className="flex justify-between text-sm"><span className="truncate pr-2">{i.quantity} × {i.name}</span><span>{money(i.line_total)}</span></div>)}
        <div className="flex gap-2 border-t pt-3">
          <input className="input" placeholder="Promo code" value={code} onChange={(e) => setCode(e.target.value)} />
          <button type="button" className="btn-outline" disabled={!code} onClick={applyCode}>Apply</button>
        </div>
        {promos.map((p) => <div key={p.code} className="flex justify-between text-sm text-emerald-700"><span>{p.code} (−{p.pct}%)</span><span>−{money(p.discount)}</span></div>)}
        <div className="flex justify-between border-t pt-3 text-lg font-extrabold"><span>Total</span><span>{money(total)}</span></div>
        {sellers > 1 && <p className="text-xs text-stone-500">One payment, {sellers} seller orders — each seller ships separately.</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
      </aside>
    </form>
  );
}
