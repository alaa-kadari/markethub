import { useState } from 'react';
import api, { errMsg, money } from '../../api';
import { useToast } from '../../context/AppContext';
import { Badge, Empty, Field, Modal, PageHeader, Spinner, useFetch, SafeImg } from '../../components/ui';

const blank = { name: '', description: '', price: '', compare_at_price: '', category_id: '', image_url: '', stock: 0, low_stock_threshold: 5, status: 'published', specs: [] };

function ProductForm({ initial, categories, onSaved, onClose }) {
  const toast = useToast();
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setSpec = (i, k, v) => setF({ ...f, specs: f.specs.map((s, j) => (j === i ? { ...s, [k]: v } : s)) });

  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    const payload = { ...f, specs: Object.fromEntries(f.specs.filter((s) => s.key.trim()).map((s) => [s.key, s.value])) };
    try {
      f.id ? await api.put(`/seller/products/${f.id}`, payload) : await api.post('/seller/products', payload);
      toast.success('Product saved'); onSaved();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <Modal wide title={f.id ? 'Edit product' : 'New product'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name"><input required className="input" value={f.name} onChange={set('name')} /></Field>
        <Field label="Description"><textarea rows="3" className="input" value={f.description || ''} onChange={set('description')} /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Price"><input required type="number" step="0.01" min="0.01" className="input" value={f.price} onChange={set('price')} /></Field>
          <Field label="Was price (optional)"><input type="number" step="0.01" className="input" value={f.compare_at_price || ''} onChange={set('compare_at_price')} /></Field>
          <Field label="Category">
            <select required className="input" value={f.category_id} onChange={set('category_id')}>
              <option value="">Select…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Stock"><input type="number" min="0" className="input" value={f.stock} onChange={set('stock')} /></Field>
          <Field label="Low-stock alert at"><input type="number" min="0" className="input" value={f.low_stock_threshold} onChange={set('low_stock_threshold')} /></Field>
          <Field label="Status">
            <select className="input" value={f.status} onChange={set('status')}><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option></select>
          </Field>
        </div>
        <Field label="Image URL"><input type="url" className="input" placeholder="https://…" value={f.image_url || ''} onChange={set('image_url')} /></Field>
        <div>
          <span className="label">Specifications (used in product comparison)</span>
          {f.specs.map((s, i) => (
            <div key={i} className="mb-2 flex gap-2">
              <input className="input" placeholder="e.g. RAM" value={s.key} onChange={(e) => setSpec(i, 'key', e.target.value)} />
              <input className="input" placeholder="e.g. 16 GB" value={s.value} onChange={(e) => setSpec(i, 'value', e.target.value)} />
              <button type="button" className="btn-outline btn-sm" onClick={() => setF({ ...f, specs: f.specs.filter((_, j) => j !== i) })}>✕</button>
            </div>
          ))}
          <button type="button" className="btn-outline btn-sm" onClick={() => setF({ ...f, specs: [...f.specs, { key: '', value: '' }] })}>+ Add specification</button>
        </div>
        <div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button></div>
      </form>
    </Modal>
  );
}

export default function SellerProducts() {
  const { data, loading, reload } = useFetch('/seller/products');
  const cats = useFetch('/categories');
  const toast = useToast();
  const [editing, setEditing] = useState(null);

  if (loading || cats.loading) return <Spinner />;
  const edit = (p) => setEditing({ ...p, stock: p.stock, specs: Object.entries(p.specs || {}).map(([key, value]) => ({ key, value })) });
  const archive = async (p) => {
    if (!confirm(`Archive "${p.name}"? It will be hidden from customers.`)) return;
    try { await api.delete(`/seller/products/${p.id}`); toast.success('Archived'); reload(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div>
      <PageHeader title="Products" sub="Create, edit, publish and archive listings."><button className="btn-primary" onClick={() => setEditing({ ...blank })}>+ New product</button></PageHeader>
      {data.products.length === 0 ? <Empty title="No products yet" hint="Add your first listing to start selling." /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b bg-stone-50 text-xs uppercase text-stone-500"><tr><th className="p-3">Product</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {data.products.map((p) => (
                <tr key={p.id} className="border-b border-stone-100 last:border-0">
                  <td className="flex items-center gap-3 p-3"><SafeImg src={p.image_url} alt="" className="h-10 w-12 rounded object-cover" /><div><p className="font-semibold">{p.name}</p><p className="text-xs text-stone-500">{p.category_name}</p></div></td>
                  <td>{money(p.price)}</td>
                  <td className={Number(p.stock) <= p.low_stock_threshold ? 'font-bold text-rose-600' : ''}>{p.stock}</td>
                  <td><Badge status={p.status} /></td>
                  <td className="space-x-2 pr-3 text-right">
                    {p.status !== 'removed' && <button className="btn-outline btn-sm" onClick={() => edit(p)}>Edit</button>}
                    {p.status !== 'archived' && p.status !== 'removed' && <button className="btn-outline btn-sm" onClick={() => archive(p)}>Archive</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <ProductForm initial={editing} categories={cats.data.categories} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </div>
  );
}
