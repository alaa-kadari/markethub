import { Link } from 'react-router-dom';
import { fmtDate, money } from '../api';
import { Badge, Empty, Spinner, useFetch } from '../components/ui';

export default function Orders() {
  const { data, loading } = useFetch('/orders');
  if (loading) return <Spinner />;
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-4 text-2xl font-extrabold">My orders</h1>
      {data.orders.length === 0 ? <Empty title="No orders yet" action={<Link to="/products" className="btn-primary">Start shopping</Link>} /> : (
        <div className="space-y-3">
          {data.orders.map((o) => (
            <Link key={o.id} to={`/orders/${o.id}`} className="card flex items-center justify-between p-4 transition hover:border-brand-300">
              <div>
                <p className="font-bold">Order #{o.id}</p>
                <p className="text-sm text-stone-500">{fmtDate(o.created_at)} · {o.item_count} item{o.item_count == 1 ? '' : 's'} · {o.seller_count} seller{o.seller_count == 1 ? '' : 's'}</p>
              </div>
              <div className="text-right"><p className="font-bold">{money(o.total)}</p><Badge status={o.status} /></div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
