import { useState } from 'react';
import api, { errMsg, fmtDate } from '../../api';
import { useAuth, useToast } from '../../context/AppContext';
import { Badge, PageHeader, Spinner, useFetch } from '../../components/ui';

export default function AdminUsers() {
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const { data, loading, reload } = useFetch(`/admin/users?role=${role}&search=${encodeURIComponent(search)}`);
  const { user: me } = useAuth();
  const toast = useToast();

  const toggle = async (u) => {
    try { await api.put(`/admin/users/${u.id}`, { status: u.status === 'active' ? 'suspended' : 'active' }); reload(); }
    catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div>
      <PageHeader title="Users">
        <input className="input w-48" placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input w-auto" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option><option>customer</option><option>seller</option><option>admin</option></select>
      </PageHeader>
      {loading ? <Spinner /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b bg-stone-50 text-xs uppercase text-stone-500"><tr><th className="p-3">Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Status</th><th></th></tr></thead>
            <tbody>{data.users.map((u) => (
              <tr key={u.id} className="border-b border-stone-100 last:border-0">
                <td className="p-3 font-semibold">{u.name}</td><td>{u.email}</td><td className="capitalize">{u.role}</td><td>{fmtDate(u.created_at)}</td><td><Badge status={u.status} /></td>
                <td className="pr-3 text-right">{u.id !== me.id && <button className="btn-outline btn-sm" onClick={() => toggle(u)}>{u.status === 'active' ? 'Suspend' : 'Reactivate'}</button>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
