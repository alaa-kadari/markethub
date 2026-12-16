import { useState } from 'react';
import api, { errMsg } from '../../api';
import { useToast } from '../../context/AppContext';
import { Badge, Empty, PageHeader, Spinner, useFetch, SafeImg } from '../../components/ui';

function Row({ item, onSaved }) {
  const toast = useToast();
  const [qty, setQty] = useState(item.quantity);
  const [thr, setThr] = useState(item.low_stock_threshold);
  const dirty = Number(qty) !== item.quantity || Number(thr) !== item.low_stock_threshold;
  const save = async () => {
    try { await api.put(`/seller/inventory/${item.id}`, { quantity: Number(qty), low_stock_threshold: Number(thr) }); toast.success('Stock updated'); onSaved(); }
    catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <tr className="border-b border-stone-100 last:border-0">
      <td className="flex items-center gap-3 p-3"><SafeImg src={item.image_url} alt="" className="h-10 w-12 rounded object-cover" /><span className="font-semibold">{item.name}</span></td>
      <td><Badge status={item.status} /></td>
      <td><input type="number" min="0" className="input w-24" value={qty} onChange={(e) => setQty(e.target.value)} /></td>
      <td><input type="number" min="0" className="input w-20" value={thr} onChange={(e) => setThr(e.target.value)} /></td>
      <td>{item.quantity <= item.low_stock_threshold ? <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">{item.quantity === 0 ? 'Out of stock' : 'Low stock'}</span> : <span className="text-xs text-brand-600">OK</span>}</td>
      <td className="pr-3 text-right"><button className="btn-primary btn-sm" disabled={!dirty} onClick={save}>Save</button></td>
    </tr>
  );
}

export default function SellerInventory() {
  const { data, loading, reload } = useFetch('/seller/inventory');
  if (loading) return <Spinner />;
  return (
    <div>
      <PageHeader title="Inventory" sub="Low-stock items are listed first." />
      {data.inventory.length === 0 ? <Empty title="No inventory yet" /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b bg-stone-50 text-xs uppercase text-stone-500"><tr><th className="p-3">Product</th><th>Listing</th><th>Quantity</th><th>Alert at</th><th>Level</th><th></th></tr></thead>
            <tbody>{data.inventory.map((i) => <Row key={`${i.id}-${i.quantity}`} item={i} onSaved={reload} />)}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
