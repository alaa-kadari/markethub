import { Link } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmtDate, money } from '../../api';
import { Badge, PageHeader, Spinner, StatCard, useFetch } from '../../components/ui';

const TIP = { background: 'var(--color-white)', border: '1px solid var(--color-stone-200)', borderRadius: 12, boxShadow: '0 10px 30px rgba(0,0,0,.15)' };

export default function AdminDashboard() {
  const { data: d, loading } = useFetch('/admin/stats');
  if (loading) return <Spinner />;
  const count = (arr, k, v) => arr.find((x) => x[k] === v)?.count || 0;
  const trend = d.trend.map((x) => ({ day: fmtDate(x.day).replace(/, \d{4}/, ''), revenue: Number(x.revenue) }));
  return (
    <div>
      <PageHeader title="Marketplace overview" sub="Activity across all stores." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon="💳" label="Gross sales" value={money(d.gmv)} hint={`${d.orders} orders`} />
        <StatCard icon="💸" label="Commission earned" value={money(d.commission)} tone="emerald" />
        <StatCard icon="👥" label="Customers" value={count(d.users, 'role', 'customer')} tone="sky" hint={`${count(d.users, 'role', 'seller')} sellers`} />
        <StatCard icon="📦" label="Live listings" value={d.products} tone="amber" />
      </div>
      {(d.pending_stores > 0 || d.open_reports > 0) && (
        <div className="mt-4 flex flex-wrap gap-3">
          {d.pending_stores > 0 && <Link to="/admin/sellers" className="rounded-lg bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-800">⏳ {d.pending_stores} seller application{d.pending_stores > 1 ? 's' : ''} waiting</Link>}
          {d.open_reports > 0 && <Link to="/admin/products" className="rounded-lg bg-rose-100 px-4 py-2 text-sm font-semibold text-rose-800">🚩 {d.open_reports} open product report{d.open_reports > 1 ? 's' : ''}</Link>}
        </div>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <p className="mb-3 font-bold">Sales (last 30 days)</p>
          {trend.length === 0 ? <p className="py-10 text-center text-sm text-stone-400">No sales yet.</p> : (
            <ResponsiveContainer width="100%" height={230}><LineChart data={trend}><CartesianGrid strokeDasharray="3 3" stroke="#8d91b8" strokeOpacity={0.25} /><XAxis dataKey="day" fontSize={12} /><YAxis fontSize={12} /><Tooltip cursor={{ fill: 'rgba(138,99,251,0.12)' }} contentStyle={TIP} labelStyle={{ color: 'var(--color-stone-500)' }} itemStyle={{ color: 'var(--color-stone-800)' }} formatter={(v) => money(v)} /><Line type="monotone" dataKey="revenue" stroke="#7440f2" strokeWidth={2} /></LineChart></ResponsiveContainer>
          )}
        </div>
        <div className="card p-5">
          <p className="mb-3 font-bold">Top stores</p>
          {d.top_stores.map((s) => <div key={s.id} className="flex justify-between border-b border-stone-100 py-2 text-sm last:border-0"><span>{s.name}</span><span className="font-bold">{money(s.revenue)}</span></div>)}
          <p className="mb-2 mt-5 font-bold">Recent orders</p>
          {d.recent_orders.map((o) => <div key={o.id} className="flex items-center justify-between border-b border-stone-100 py-2 text-sm last:border-0"><span>#{o.id} · {o.customer}</span><span className="flex items-center gap-2"><Badge status={o.status} />{money(o.total)}</span></div>)}
        </div>
      </div>
    </div>
  );
}
