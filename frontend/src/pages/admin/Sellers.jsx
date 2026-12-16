import { useState } from 'react';
import api, { errMsg, fmtDate } from '../../api';
import { useToast } from '../../context/AppContext';
import { Badge, Empty, PageHeader, Spinner, useFetch } from '../../components/ui';

export default function AdminSellers() {
  const { data, loading, reload } = useFetch('/admin/stores');
  const toast = useToast();
  const [rates, setRates] = useState({});
  if (loading) return <Spinner />;

  const patch = async (id, body, msg) => { try { await api.put(`/admin/stores/${id}`, body); toast.success(msg); reload(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <div>
      <PageHeader title="Sellers" sub={`Review applications and manage stores. Default commission: ${data.default_commission}%`} />
      {data.stores.length === 0 ? <Empty title="No stores yet" /> : (
        <div className="space-y-3">
          {data.stores.map((s) => (
            <div key={s.id} className="card flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <p className="font-bold">{s.name} <Badge status={s.status} /></p>
                <p className="text-sm text-stone-500">{s.seller_name} · {s.seller_email} · joined {fmtDate(s.created_at)} · {s.products} live products</p>
                {s.description && <p className="mt-1 text-sm text-stone-600">{s.description}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input className="input w-24" type="number" min="0" max="50" step="0.5" placeholder={`${data.default_commission}%`} value={rates[s.id] ?? s.commission_rate ?? ''} onChange={(e) => setRates({ ...rates, [s.id]: e.target.value })} title="Custom commission % (blank = default)" />
                <button className="btn-outline btn-sm" onClick={() => patch(s.id, { commission_rate: rates[s.id] === '' || rates[s.id] === undefined ? (s.commission_rate ?? null) : Number(rates[s.id]) }, 'Commission saved')}>Set rate</button>
                {s.status !== 'approved' && <button className="btn-primary btn-sm" onClick={() => patch(s.id, { status: 'approved' }, 'Store approved')}>Approve</button>}
                {s.status === 'approved' && <button className="btn-outline btn-sm text-rose-600" onClick={() => patch(s.id, { status: 'suspended' }, 'Store suspended')}>Suspend</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
