import { useEffect, useState } from 'react';
import api, { errMsg } from '../../api';
import { useAuth, useToast } from '../../context/AppContext';
import { Badge, Field, PageHeader, Spinner, useFetch } from '../../components/ui';

export default function StoreSettings() {
  const { data, loading } = useFetch('/seller/store');
  const { refresh } = useAuth();
  const toast = useToast();
  const [f, setF] = useState(null);
  useEffect(() => { if (data) setF(data.store); }, [data]);
  if (loading || !f) return <Spinner />;

  const save = async (e) => {
    e.preventDefault();
    try { await api.put('/seller/store', f); await refresh(); toast.success('Store updated'); } catch (err) { toast.error(errMsg(err)); }
  };
  return (
    <div className="max-w-xl">
      <PageHeader title="Store profile" sub="How customers see your storefront." />
      <form onSubmit={save} className="card space-y-4 p-5">
        <div className="flex items-center gap-2 text-sm">Status: <Badge status={f.status} /></div>
        <Field label="Store name"><input required className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Description"><textarea rows="4" className="input" value={f.description || ''} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <Field label="Logo URL (optional)"><input className="input" value={f.logo_url || ''} onChange={(e) => setF({ ...f, logo_url: e.target.value })} /></Field>
        <button className="btn-primary">Save changes</button>
      </form>
    </div>
  );
}
