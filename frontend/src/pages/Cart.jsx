import { Link } from 'react-router-dom';
import { useCart } from '../context/AppContext';
import { money } from '../api';
import { Empty, SafeImg } from '../components/ui';

export default function Cart() {
  const { cart, update, remove } = useCart();
  if (!cart.items.length) return <div className="mx-auto max-w-3xl px-4 py-10"><Empty title="Your cart is empty" hint="Add products from any seller — you'll check out once." action={<Link className="btn-primary" to="/products">Start shopping</Link>} /></div>;

  const groups = cart.items.reduce((m, it) => { (m[it.store_id] ||= { name: it.store_name, items: [] }).items.push(it); return m; }, {});
  const blocked = cart.items.some((i) => !i.available || i.quantity > i.stock);

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[1fr_320px]">
      <div>
        <h1 className="mb-4 text-2xl font-extrabold">Shopping cart</h1>
        <div className="space-y-5">
          {Object.entries(groups).map(([sid, g]) => (
            <div key={sid} className="card overflow-hidden">
              <p className="border-b border-stone-200 bg-stone-50 px-4 py-2 text-sm font-bold">Sold by <Link className="text-brand-700" to={`/stores/${sid}`}>{g.name}</Link></p>
              {g.items.map((it) => (
                <div key={it.product_id} className="flex gap-4 border-b border-stone-100 p-4 last:border-0">
                  <SafeImg src={it.image_url} alt="" className="h-20 w-24 rounded-lg object-cover" />
                  <div className="flex-1">
                    <Link to={`/products/${it.product_id}`} className="font-semibold hover:text-brand-700">{it.name}</Link>
                    <p className="text-sm text-stone-500">{money(it.price)} each</p>
                    {!it.available && <p className="text-xs font-semibold text-rose-600">No longer available — remove to continue</p>}
                    {it.available && it.quantity > it.stock && <p className="text-xs font-semibold text-rose-600">Only {it.stock} in stock</p>}
                    <div className="mt-2 flex items-center gap-2">
                      <button className="btn-outline btn-sm" onClick={() => update(it.product_id, it.quantity - 1)}>−</button>
                      <span className="w-8 text-center text-sm font-semibold">{it.quantity}</span>
                      <button className="btn-outline btn-sm" onClick={() => update(it.product_id, it.quantity + 1)} disabled={it.quantity >= it.stock}>+</button>
                      <button className="ml-3 text-xs text-rose-600 underline" onClick={() => remove(it.product_id)}>Remove</button>
                    </div>
                  </div>
                  <p className="font-bold">{money(it.line_total)}</p>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <aside className="card h-fit p-5">
        <h2 className="font-bold">Order summary</h2>
        <div className="mt-3 flex justify-between text-sm"><span className="text-stone-500">Items ({cart.count})</span><span>{money(cart.subtotal)}</span></div>
        <div className="mt-1 flex justify-between text-sm"><span className="text-stone-500">Shipping</span><span>Free</span></div>
        <div className="mt-3 flex justify-between border-t pt-3 text-lg font-extrabold"><span>Total</span><span>{money(cart.subtotal)}</span></div>
        <p className="mt-2 text-xs text-stone-500">{Object.keys(groups).length > 1 ? `Your order will be split into ${Object.keys(groups).length} seller orders for separate fulfilment.` : ''}</p>
        {blocked ? <button className="btn-primary mt-4 w-full" disabled>Fix items to continue</button> : <Link to="/checkout" className="btn-primary mt-4 w-full">Checkout</Link>}
      </aside>
    </div>
  );
}
