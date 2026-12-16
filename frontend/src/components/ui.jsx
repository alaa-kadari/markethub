import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api';

export const Spinner = () => (
  <div className="flex justify-center py-20">
    <div className="relative h-11 w-11">
      <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-violet-500 via-fuchsia-500 to-orange-400 opacity-25 blur-md" />
      <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-brand-200 border-t-brand-600" />
    </div>
  </div>
);

/** Shimmering placeholder grid shown while products load */
export const GridSkeleton = ({ count = 8, cols = 'sm:grid-cols-2 lg:grid-cols-4' }) => (
  <div className={`grid grid-cols-1 gap-5 ${cols}`}>
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="card overflow-hidden">
        <div className="skeleton aspect-[4/3] rounded-none" />
        <div className="space-y-2 p-4">
          <div className="skeleton h-3 w-1/3" />
          <div className="skeleton h-4 w-4/5" />
          <div className="skeleton h-5 w-1/4" />
        </div>
      </div>
    ))}
  </div>
);

export const Empty = ({ title, hint, action, icon = '✨' }) => (
  <div className="card px-6 py-16 text-center">
    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-100 to-fuchsia-100 text-3xl">{icon}</div>
    <p className="font-display text-lg font-bold text-stone-800">{title}</p>
    {hint && <p className="mx-auto mt-1 max-w-sm text-sm text-stone-500">{hint}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const Stars = ({ value, count }) => {
  const v = Number(value || 0);
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className="tracking-tight text-amber-400">{'★'.repeat(Math.round(v))}<span className="text-stone-300">{'★'.repeat(5 - Math.round(v))}</span></span>
      {count !== undefined && <span className="text-xs text-stone-500">{v ? v.toFixed(1) : 'New'}{count ? ` (${count})` : ''}</span>}
    </span>
  );
};

const COLORS = {
  pending: 'bg-amber-100 text-amber-800', placed: 'bg-amber-100 text-amber-800', draft: 'bg-stone-100 text-stone-600',
  confirmed: 'bg-sky-100 text-sky-800', processing: 'bg-sky-100 text-sky-800', shipped: 'bg-violet-100 text-violet-800',
  delivered: 'bg-emerald-100 text-emerald-800', published: 'bg-emerald-100 text-emerald-800', approved: 'bg-emerald-100 text-emerald-800',
  active: 'bg-emerald-100 text-emerald-800', paid: 'bg-emerald-100 text-emerald-800', resolved: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-rose-100 text-rose-800', suspended: 'bg-rose-100 text-rose-800', removed: 'bg-rose-100 text-rose-800', open: 'bg-rose-100 text-rose-800',
  archived: 'bg-stone-200 text-stone-600',
};
export const Badge = ({ status }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${COLORS[status] || 'bg-stone-100 text-stone-700'}`}>
    <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
    {String(status).replaceAll('_', ' ')}
  </span>
);

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-stone-950/60 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div className={`card mt-10 w-full animate-rise ${wide ? 'max-w-2xl' : 'max-w-md'} p-6 shadow-2xl`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full text-xl leading-none text-stone-400 hover:bg-stone-100 hover:text-stone-700" aria-label="Close">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const PageHeader = ({ title, sub, children }) => (
  <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="font-display text-2xl font-extrabold tracking-tight md:text-3xl">{title}</h1>
      {sub && <p className="mt-1 text-sm text-stone-500">{sub}</p>}
    </div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);

const TONES = {
  brand: ['from-violet-500 to-fuchsia-500', 'text-brand-700'],
  emerald: ['from-emerald-400 to-teal-500', 'text-emerald-600'],
  amber: ['from-amber-400 to-orange-500', 'text-amber-600'],
  rose: ['from-rose-400 to-pink-500', 'text-rose-600'],
  sky: ['from-sky-400 to-blue-500', 'text-sky-600'],
};
export const StatCard = ({ label, value, hint, tone = 'brand', icon }) => {
  const [grad, text] = TONES[tone] || TONES.brand;
  return (
    <div className="card group relative overflow-hidden p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${grad}`} />
      <div className="flex items-start justify-between">
        <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">{label}</p>
        {icon && <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${grad} text-base shadow-md`}>{icon}</span>}
      </div>
      <p className={`mt-3 font-display text-2xl font-extrabold md:text-3xl ${text}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
};

export const Field = ({ label, children }) => (
  <label className="block">
    <span className="label">{label}</span>
    {children}
  </label>
);

export const BackLink = ({ to, children }) => (
  <Link to={to} className="mb-5 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 transition hover:gap-2">← {children}</Link>
);

/** Page-level data hook */
export function useFetch(url, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    if (!url) { setLoading(false); return; }
    setLoading(true);
    try { setData((await api.get(url)).data); setError(''); }
    catch (e) { setError(errMsg(e)); }
    finally { setLoading(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, ...deps]);
  useEffect(() => { load(); }, [load]);
  return { data, error, loading, reload: load };
}

const FALLBACK = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ede9fe"/><stop offset=".55" stop-color="#fae8ff"/><stop offset="1" stop-color="#ffedd5"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><g fill="none" stroke="#a78bfa" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".8"><path d="M270 270v-70l50 50 50-50v70"/></g></svg>'
);
export const SafeImg = ({ src, alt = '', ...rest }) => (
  <img src={src || FALLBACK} alt={alt} onError={(e) => { if (e.currentTarget.src !== FALLBACK) e.currentTarget.src = FALLBACK; }} {...rest} />
);

/** Category emoji + gradient used on the home page and filters */
export const CATEGORY_STYLE = {
  Electronics: { icon: '⚡', grad: 'from-violet-500 to-indigo-500' },
  Fashion: { icon: '👟', grad: 'from-fuchsia-500 to-pink-500' },
  'Home & Living': { icon: '🛋️', grad: 'from-orange-400 to-rose-500' },
  Sports: { icon: '🏅', grad: 'from-emerald-400 to-teal-500' },
  Books: { icon: '📚', grad: 'from-sky-400 to-blue-600' },
};
export const catStyle = (name) => CATEGORY_STYLE[name] || { icon: '✨', grad: 'from-brand-500 to-fuchsia-500' };
