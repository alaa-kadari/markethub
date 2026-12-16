import { useState } from 'react';
import api, { errMsg, fmtDateTime, money } from '../../api';
import { useToast } from '../../context/AppContext';
import { Badge, Empty, PageHeader, Spinner, useFetch } from '../../components/ui';

const ACTION = { confirmed: 'Confirm order', shipped: 'Mark as shipped', delivered: 'Mark as delivered', cancelled: 'Cancel order' };

export default function SellerOrders() {
  const [filter, setFilter] = useState('');
  const { data, loading, reload } = useFetch(`/seller/orders${filter ? `?status=${filter}` : ''}`);
  const toast = useToast();

  const move = async (o, status) => {
    if (status === 'cancelled' && !confirm('Cancel this order? Stock will be returned.')) return;
    const note = status === 'shipped' ? prompt('Optional tracking note for the customer (e.g. courier + tracking no.)') : null;
    try { await api.put(`/seller/orders/${o.id}/status`, { status, note }); toast.success(`Order #${o.id} is now ${status}`); reload(); }
    catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div>
      <PageHeader title="Orders" sub="Process the orders customers placed with your store.">
        <select className="input w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All statuses</option>{['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </PageHeader>
      {loading ? <Spinner /> : data.orders.length === 0 ? <Empty title="No orders found" /> : (
        <div className="space-y-4">
          {data.orders.map((o) => (
            <div key={o.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><p className="font-bold">Order #{o.id} <span className="text-sm font-normal text-stone-400">(checkout #{o.order_id})</span></p><p className="text-xs text-stone-500">{fmtDateTime(o.created_at)}</p></div>
                <div className="flex items-center gap-2"><Badge status={o.status} /><span className="font-bold">{money(o.total)}</span></div>
              </div>
              <div className="mt-3 divide-y divide-stone-100 text-sm">
                {o.items.map((it, i) => <div key={i} className="flex justify-between py-1.5"><span>{it.quantity} × {it.product_name}</span><span>{money(it.unit_price * it.quantity)}</span></div>)}
              </div>
              <div className="mt-3 grid gap-2 border-t border-stone-100 pt-3 text-xs text-stone-500 sm:grid-cols-2">
                <p><b className="text-stone-700">Ship to:</b> {o.shipping_name}, {o.shipping_address} · {o.shipping_phone}</p>
                <p className="sm:text-right">Commission {money(o.commission_amount)} · Payment: {o.payment_status}</p>
              </div>
              {o.allowed_next.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {o.allowed_next.map((s) => <button key={s} onClick={() => move(o, s)} className={s === 'cancelled' ? 'btn-outline btn-sm text-rose-600' : 'btn-primary btn-sm'}>{ACTION[s]}</button>)}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
