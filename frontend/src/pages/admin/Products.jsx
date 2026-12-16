import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg, fmtDateTime, money } from '../../api';
import { useToast } from '../../context/AppContext';
import { Badge, Empty, PageHeader, Spinner, useFetch } from '../../components/ui';

export default function AdminProducts() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const { data, loading, reload } = useFetch(`/admin/products?status=${status}&search=${encodeURIComponent(search)}`);
  const reports = useFetch('/admin/reports');
  const toast = useToast();

  const setProduct = async (id, s) => {
    if (s === 'removed' && !confirm('Remove this listing from the marketplace?')) return;
    try { await api.put(`/admin/products/${id}/status`, { status: s }); toast.success('Updated'); reload(); reports.reload(); } catch (e) { toast.error(errMsg(e)); }
  };
  const resolve = async (id) => { try { await api.put(`/admin/reports/${id}/resolve`); reports.reload(); reload(); } catch (e) { toast.error(errMsg(e)); } };
  const open = reports.data?.reports.filter((r) => r.status === 'open') || [];

  return (
    <div>
      <PageHeader title="Listings & moderation">
        <input className="input w-48" placeholder="Search product" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Live + archived + removed</option>{['published', 'archived', 'removed', 'draft'].map((s) => <option key={s}>{s}</option>)}</select>
      </PageHeader>

      {open.length > 0 && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4">
          <p className="mb-2 font-bold text-rose-800">Reported products ({open.length})</p>
          {open.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-rose-100 py-2 text-sm">
              <div><Link className="font-semibold text-brand-700" to={`/products/${r.product_id}`}>{r.product_name}</Link> — “{r.reason}” <span className="text-xs text-stone-500">by {r.reporter}, {fmtDateTime(r.created_at)}</span></div>
              <div className="flex gap-2"><button className="btn-outline btn-sm" onClick={() => resolve(r.id)}>Dismiss</button><button className="btn-danger btn-sm" onClick={() => setProduct(r.product_id, 'removed')}>Remove listing</button></div>
            </div>
          ))}
        </div>
      )}

      {loading ? <Spinner /> : data.products.length === 0 ? <Empty title="No listings match" /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b bg-stone-50 text-xs uppercase text-stone-500"><tr><th className="p-3">Product</th><th>Store</th><th>Price</th><th>Status</th><th></th></tr></thead>
            <tbody>{data.products.map((p) => (
              <tr key={p.id} className="border-b border-stone-100 last:border-0">
                <td className="p-3"><Link to={`/products/${p.id}`} className="font-semibold hover:text-brand-700">{p.name}</Link>{p.open_reports > 0 && <span className="ml-2 rounded bg-rose-100 px-1.5 text-xs font-bold text-rose-700">🚩 {p.open_reports}</span>}</td>
                <td>{p.store_name}</td><td>{money(p.price)}</td><td><Badge status={p.status} /></td>
                <td className="pr-3 text-right">{p.status === 'removed'
                  ? <button className="btn-outline btn-sm" onClick={() => setProduct(p.id, 'published')}>Restore</button>
                  : <button className="btn-outline btn-sm text-rose-600" onClick={() => setProduct(p.id, 'removed')}>Remove</button>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
