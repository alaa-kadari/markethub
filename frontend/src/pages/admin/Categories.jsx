import { useState } from 'react';
import api, { errMsg } from '../../api';
import { useToast } from '../../context/AppContext';
import { PageHeader, Spinner, useFetch } from '../../components/ui';

export default function AdminCategories() {
  const { data, loading, reload } = useFetch('/categories');
  const toast = useToast();
  const [name, setName] = useState('');
  const [edit, setEdit] = useState(null);
  if (loading) return <Spinner />;
  const act = async (fn, msg) => { try { await fn(); if (msg) toast.success(msg); reload(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <div className="max-w-xl">
      <PageHeader title="Categories" />
      <form className="mb-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); act(async () => { await api.post('/admin/categories', { name }); setName(''); }, 'Category added'); }}>
        <input required className="input" placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} /><button className="btn-primary">Add</button>
      </form>
      <div className="card divide-y divide-stone-100">
        {data.categories.map((c) => (
          <div key={c.id} className="flex items-center justify-between gap-2 p-3">
            {edit?.id === c.id ? (
              <input autoFocus className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            ) : <span className="font-semibold">{c.name} <span className="text-xs font-normal text-stone-400">({c.product_count} live)</span></span>}
            <div className="flex gap-2">
              {edit?.id === c.id
                ? <button className="btn-primary btn-sm" onClick={() => act(async () => { await api.put(`/admin/categories/${c.id}`, { name: edit.name }); setEdit(null); }, 'Saved')}>Save</button>
                : <button className="btn-outline btn-sm" onClick={() => setEdit({ id: c.id, name: c.name })}>Rename</button>}
              <button className="btn-outline btn-sm text-rose-600" onClick={() => confirm(`Delete ${c.name}?`) && act(() => api.delete(`/admin/categories/${c.id}`), 'Deleted')}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
