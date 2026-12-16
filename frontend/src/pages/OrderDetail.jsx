import { Link, useLocation, useParams } from 'react-router-dom';
import { fmtDate, fmtDateTime, money } from '../api';
import { BackLink, Badge, Spinner, useFetch, SafeImg } from '../components/ui';

const STEPS = ['pending', 'confirmed', 'shipped', 'delivered'];
const LABEL = { pending: 'Placed', confirmed: 'Confirmed', shipped: 'Shipped', delivered: 'Delivered' };

function Timeline({ so }) {
  if (so.status === 'cancelled') return <p className="rounded-lg bg-rose-50 p-3 text-sm font-semibold text-rose-700">This seller order was cancelled.</p>;
  const idx = STEPS.indexOf(so.status);
  return (
    <div>
      <div className="flex items-center">
        {STEPS.map((s, i) => (
          <div key={s} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center">
              <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${i <= idx ? 'bg-brand-700 text-white' : 'bg-stone-200 text-stone-500'}`}>{i <= idx ? '✓' : i + 1}</div>
              <span className={`mt-1 text-xs font-medium ${i <= idx ? 'text-brand-700' : 'text-stone-400'}`}>{LABEL[s]}</span>
            </div>
            {i < STEPS.length - 1 && <div className={`mx-1 mb-5 h-1 flex-1 rounded ${i < idx ? 'bg-brand-700' : 'bg-stone-200'}`} />}
          </div>
        ))}
      </div>
      <ul className="mt-3 space-y-1 text-xs text-stone-500">
        {[...so.timeline].reverse().map((t, i) => <li key={i}><span className="font-semibold capitalize text-stone-700">{t.status}</span> — {t.note || 'Status updated'} · {fmtDateTime(t.created_at)}</li>)}
      </ul>
    </div>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const { state } = useLocation();
  const { data, loading, error } = useFetch(`/orders/${id}`);
  if (loading) return <Spinner />;
  if (error) return <div className="p-10 text-center text-stone-500">{error}</div>;
  const o = data.order;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <BackLink to="/orders">My orders</BackLink>
      {state?.placed && (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
          <p className="font-bold">🎉 Thank you! Your order has been placed.</p>
          {state.sellers > 1 && <p className="text-sm">It was split into {state.sellers} seller orders — track each one below.</p>}
        </div>
      )}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div><h1 className="text-2xl font-extrabold">Order #{o.id}</h1><p className="text-sm text-stone-500">Placed {fmtDate(o.created_at)}</p></div>
        <Badge status={o.status} />
      </div>

      <div className="space-y-5">
        {o.seller_orders.map((so) => (
          <div key={so.id} className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-bold">{so.store_name} <span className="text-sm font-normal text-stone-400">· Seller order #{so.id}</span></p>
              <Badge status={so.status} />
            </div>
            <Timeline so={so} />
            <div className="mt-4 divide-y divide-stone-100 border-t border-stone-100">
              {so.items.map((it, i) => (
                <div key={i} className="flex items-center gap-3 py-3">
                  <SafeImg src={it.image_url} alt="" className="h-14 w-16 rounded object-cover" />
                  <Link to={`/products/${it.product_id}`} className="flex-1 text-sm font-medium hover:text-brand-700">{it.product_name}</Link>
                  <span className="text-sm text-stone-500">{it.quantity} × {money(it.unit_price)}</span>
                </div>
              ))}
            </div>
            {so.status === 'delivered' && <p className="mt-2 text-xs text-stone-500">Delivered — you can now <b>review</b> these products from their pages.</p>}
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <div className="card p-5 text-sm">
          <p className="mb-1 font-bold">Delivery</p>
          <p>{o.shipping_name}</p><p className="text-stone-500">{o.shipping_address}</p><p className="text-stone-500">{o.shipping_phone}</p>
        </div>
        <div className="card space-y-1 p-5 text-sm">
          <p className="mb-1 font-bold">Payment <span className="font-normal text-stone-400">({o.payment_method?.replaceAll('_', ' ')})</span> <Badge status={o.payment_status} /></p>
          <div className="flex justify-between"><span className="text-stone-500">Subtotal</span><span>{money(o.subtotal)}</span></div>
          {Number(o.discount_total) > 0 && <div className="flex justify-between text-emerald-700"><span>Discounts</span><span>−{money(o.discount_total)}</span></div>}
          <div className="flex justify-between border-t pt-2 text-base font-extrabold"><span>Total</span><span>{money(o.total)}</span></div>
        </div>
      </div>
    </div>
  );
}
