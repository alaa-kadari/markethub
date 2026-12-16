import { fmtDateTime, money } from '../../api';
import { Badge, PageHeader, Spinner, useFetch } from '../../components/ui';

export default function AdminOrders() {
  const { data, loading } = useFetch('/admin/orders');
  if (loading) return <Spinner />;
  return (
    <div>
      <PageHeader title="All orders" sub="Every checkout across the marketplace." />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b bg-stone-50 text-xs uppercase text-stone-500"><tr><th className="p-3">Order</th><th>Customer</th><th>Sellers</th><th>Total</th><th>Commission</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>{data.orders.map((o) => (
            <tr key={o.id} className="border-b border-stone-100 last:border-0"><td className="p-3 font-semibold">#{o.id}</td><td>{o.customer}</td><td>{o.seller_count}</td><td>{money(o.total)}</td><td>{money(o.commission)}</td><td><Badge status={o.status} /></td><td className="text-stone-500">{fmtDateTime(o.created_at)}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
