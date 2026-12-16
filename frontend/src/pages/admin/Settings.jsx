import { useEffect, useState } from 'react';
import api, { errMsg } from '../../api';
import { useToast } from '../../context/AppContext';
import { Field, PageHeader, Spinner, useFetch } from '../../components/ui';

export default function AdminSettings() {
  const { data, loading } = useFetch('/admin/settings');
  const toast = useToast();
  const [rate, setRate] = useState('');
  useEffect(() => { if (data) setRate(data.default_commission); }, [data]);
  if (loading) return <Spinner />;
  const save = async (e) => {
    e.preventDefault();
    try { await api.put('/admin/settings', { default_commission: Number(rate) }); toast.success('Default commission updated'); } catch (err) { toast.error(errMsg(err)); }
  };
  return (
    <div className="max-w-md">
      <PageHeader title="Commission" sub="Applies to new orders. Sellers can have their own rate on the Sellers page." />
      <form onSubmit={save} className="card space-y-4 p-5">
        <Field label="Default commission (%)"><input type="number" step="0.5" min="0" max="50" required className="input" value={rate} onChange={(e) => setRate(e.target.value)} /></Field>
        <button className="btn-primary">Save</button>
      </form>
    </div>
  );
}
