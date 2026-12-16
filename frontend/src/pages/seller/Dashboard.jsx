import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmtDate, money } from '../../api';
import { Empty, PageHeader, Spinner, StatCard, useFetch } from '../../components/ui';

const TIP = { background: 'var(--color-white)', border: '1px solid var(--color-stone-200)', borderRadius: 12, boxShadow: '0 10px 30px rgba(0,0,0,.15)' };

export default function SellerDashboard() {
  const { data: d, loading } = useFetch('/seller/analytics');
  if (loading) return <Spinner />;
  const t = d.totals;
  const perf = d.performance;
  const trend = d.trend.map((x) => ({ day: fmtDate(x.day).replace(/, \d{4}/, ''), revenue: Number(x.revenue) }));
  const best = d.best_sellers.map((b) => ({ name: b.name.length > 18 ? b.name.slice(0, 17) + '…' : b.name, units: Number(b.units) }));

  return (
    <div>
      <PageHeader title="Seller intelligence" sub="Sales, stock and performance at a glance." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon="💰" label="Revenue" value={money(t.revenue)} hint={`Net after commission: ${money(t.net)}`} />
        <StatCard icon="🧾" label="Orders" value={t.orders} tone="sky" hint={`Avg ${money(t.avg_order)}`} />
        <StatCard icon="📦" label="Units sold" value={t.units} tone="emerald" />
        <StatCard icon="⭐" label="Performance score" value={perf.score ?? '—'} tone="amber" hint={perf.score !== null ? `Rating ${perf.avg_rating ?? 'n/a'} · fulfilment ${perf.fulfilment_rate ?? 'n/a'}${perf.fulfilment_rate !== null ? '%' : ''}` : 'Builds as you sell'} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <p className="mb-3 font-bold">Revenue (last 30 days)</p>
          {trend.length === 0 ? <p className="py-10 text-center text-sm text-stone-400">No sales yet.</p> : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={trend}><CartesianGrid strokeDasharray="3 3" stroke="#8d91b8" strokeOpacity={0.25} /><XAxis dataKey="day" fontSize={12} /><YAxis fontSize={12} /><Tooltip cursor={{ fill: 'rgba(138,99,251,0.12)' }} contentStyle={TIP} labelStyle={{ color: 'var(--color-stone-500)' }} itemStyle={{ color: 'var(--color-stone-800)' }} formatter={(v) => money(v)} /><Line type="monotone" dataKey="revenue" stroke="#7440f2" strokeWidth={3} dot={{ r: 4, fill: "#7440f2" }} /></LineChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="card p-5">
          <p className="mb-3 font-bold">Best sellers (units)</p>
          {best.length === 0 ? <p className="py-10 text-center text-sm text-stone-400">No sales yet.</p> : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={best}><defs><linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d946ef" /><stop offset="1" stopColor="#7440f2" /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="#8d91b8" strokeOpacity={0.25} /><XAxis dataKey="name" fontSize={11} /><YAxis allowDecimals={false} fontSize={12} /><Tooltip cursor={{ fill: 'rgba(138,99,251,0.12)' }} contentStyle={TIP} labelStyle={{ color: 'var(--color-stone-500)' }} itemStyle={{ color: 'var(--color-stone-800)' }} /><Bar dataKey="units" fill="url(#barGrad)" radius={[8, 8, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between"><p className="font-bold">Low-stock alerts</p><Link className="text-sm text-brand-700" to="/seller/inventory">Manage</Link></div>
          {d.low_stock.length === 0 ? <p className="text-sm text-emerald-600">All products are well stocked ✓</p> : d.low_stock.map((p) => (
            <div key={p.id} className="flex justify-between border-b border-stone-100 py-2 text-sm last:border-0"><span>{p.name}</span><span className="font-bold text-rose-600">{p.quantity} left</span></div>
          ))}
        </div>
        <div className="card p-5">
          <p className="mb-3 font-bold">Orders by status</p>
          {d.by_status.length === 0 ? <p className="text-sm text-stone-400">No orders yet.</p> : d.by_status.map((s) => (
            <div key={s.status} className="flex justify-between border-b border-stone-100 py-2 text-sm capitalize last:border-0"><span>{s.status}</span><span className="font-bold">{s.count}</span></div>
          ))}
          <p className="mt-3 text-xs text-stone-400">Platform commission paid so far: {money(t.commission)}</p>
        </div>
      </div>
    </div>
  );
}
