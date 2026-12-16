import { useState } from 'react';
import api, { errMsg, fmtDate } from '../../api';
import { useToast } from '../../context/AppContext';
import { Badge, Empty, Field, PageHeader, Spinner, useFetch } from '../../components/ui';

export default function SellerPromotions() {
  const { data, loading, reload } = useFetch('/seller/promotions');
  const toast = useToast();
  const [f, setF] = useState({ code: '', discount_percent: 10, starts_at: '', ends_at: '' });

  const create = async (e) => {
    e.preventDefault();
    try { await api.post('/seller/promotions', f); toast.success('Promotion created'); setF({ code: '', discount_percent: 10, starts_at: '', ends_at: '' }); reload(); }
    catch (err) { toast.error(errMsg(err)); }
  };
  const act = async (fn) => { try { await fn(); reload(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <div>
      <PageHeader title="Promotions" sub="Customers enter your code at checkout to get a discount on your items." />
      <form onSubmit={create} className="card mb-6 grid gap-4 p-5 sm:grid-cols-5">
        <Field label="Code"><input required className="input uppercase" placeholder="SUMMER10" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} /></Field>
        <Field label="Discount %"><input required type="number" min="1" max="90" className="input" value={f.discount_percent} onChange={(e) => setF({ ...f, discount_percent: e.target.value })} /></Field>
        <Field label="Starts"><input type="date" className="input" value={f.starts_at} onChange={(e) => setF({ ...f, starts_at: e.target.value })} /></Field>
        <Field label="Ends"><input type="date" className="input" value={f.ends_at} onChange={(e) => setF({ ...f, ends_at: e.target.value })} /></Field>
        <div className="flex items-end"><button className="btn-primary w-full">Create</button></div>
      </form>
      {loading ? <Spinner /> : data.promotions.length === 0 ? <Empty title="No promotions yet" /> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-stone-50 text-xs uppercase text-stone-500"><tr><th className="p-3">Code</th><th>Discount</th><th>Window</th><th>Status</th><th></th></tr></thead>
            <tbody>{data.promotions.map((p) => (
              <tr key={p.id} className="border-b border-stone-100 last:border-0">
                <td className="p-3 font-mono font-bold">{p.code}</td><td>{Number(p.discount_percent)}%</td>
                <td className="text-stone-500">{p.starts_at ? fmtDate(p.starts_at) : 'Any time'} → {p.ends_at ? fmtDate(p.ends_at) : 'No end'}</td>
                <td><Badge status={Number(p.active) ? 'active' : 'suspended'} /></td>
                <td className="space-x-2 pr-3 text-right">
                  <button className="btn-outline btn-sm" onClick={() => act(() => api.put(`/seller/promotions/${p.id}/toggle`))}>{Number(p.active) ? 'Pause' : 'Activate'}</button>
                  <button className="btn-outline btn-sm text-rose-600" onClick={() => confirm('Delete this code?') && act(() => api.delete(`/seller/promotions/${p.id}`))}>Delete</button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
