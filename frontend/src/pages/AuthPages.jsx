import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { errMsg } from '../api';
import { useAuth } from '../context/AppContext';
import { Logo } from '../components/Navbar';

const home = (u, from) => from || (u.role === 'admin' ? '/admin' : u.role === 'seller' ? '/seller' : '/');

function AuthShell({ children, heading, sub }) {
  return (
    <div className="mx-auto grid min-h-[calc(100vh-130px)] max-w-6xl items-stretch gap-0 px-4 py-8 lg:grid-cols-2">
      <div className="mesh-dark relative hidden flex-col justify-between overflow-hidden rounded-l-3xl p-10 text-white lg:flex">
        <div className="grid-lines absolute inset-0" />
        <div className="relative"><Logo light /></div>
        <div className="relative">
          <h2 className="text-4xl font-extrabold leading-tight">{heading}</h2>
          <p className="mt-3 max-w-sm text-white/70">{sub}</p>
          <div className="mt-8 space-y-3">
            {[['🛍️', 'One cart across every store'], ['📍', 'Track each seller separately'], ['⚖️', 'Compare products side by side']].map(([i, t]) => (
              <div key={t} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm font-medium backdrop-blur"><span className="text-xl">{i}</span>{t}</div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-white/40">© {new Date().getFullYear()} MarketHub</p>
      </div>
      <div className="card flex animate-rise flex-col justify-center rounded-3xl p-6 shadow-xl sm:p-10 lg:rounded-l-none">{children}</div>
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const { state } = useLocation();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { nav(home(await login(f.email, f.password), state?.from), { replace: true }); }
    catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  const demo = (email, password) => setF({ email, password });

  return (
    <AuthShell heading={<>Welcome back to <span className="gradient-text">MarketHub</span></>} sub="Pick up where you left off — your cart, orders and store are waiting.">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <h1 className="text-3xl font-extrabold">Log in</h1>
          <p className="mt-1 text-sm text-stone-500">Enter your details to continue.</p>
        </div>
        {err && <p className="rounded-xl bg-rose-100 p-3 text-sm font-medium text-rose-800">{err}</p>}
        <label className="block"><span className="label">Email</span><input type="email" required className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label className="block"><span className="label">Password</span><input type="password" required className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Signing in…' : 'Log in'}</button>
        <p className="text-center text-sm text-stone-500">New here? <Link className="font-bold text-brand-700" to="/register">Create an account</Link></p>
      </form>
      {import.meta.env.DEV && (
        <div className="mt-6 rounded-2xl border border-dashed border-stone-300 p-4 text-xs text-stone-500">
          <p className="mb-2 font-semibold">Demo accounts (click to fill):</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-outline btn-sm" onClick={() => demo('customer@markethub.test', 'Customer123!')}>🛍️ Customer</button>
            <button type="button" className="btn-outline btn-sm" onClick={() => demo('seller1@markethub.test', 'Seller123!')}>🏪 Seller</button>
            <button type="button" className="btn-outline btn-sm" onClick={() => demo('admin@markethub.test', 'Admin123!')}>🛡️ Admin</button>
          </div>
        </div>
      )}
    </AuthShell>
  );
}

export function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [f, setF] = useState({ name: '', email: '', password: '', role: sp.get('role') === 'seller' ? 'seller' : 'customer', store_name: '', store_description: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { nav(home(await register(f)), { replace: true }); }
    catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };

  return (
    <AuthShell heading={<>Join the marketplace that <span className="gradient-text">works for everyone</span></>} sub="Shop from independent sellers — or open a store of your own.">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <h1 className="text-3xl font-extrabold">Create account</h1>
          <p className="mt-1 text-sm text-stone-500">It takes less than a minute.</p>
        </div>
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-stone-100 p-1 text-sm font-semibold">
          {[['customer', '🛍️ I want to shop'], ['seller', '🏪 I want to sell']].map(([v, l]) => (
            <button type="button" key={v} onClick={() => setF({ ...f, role: v })} className={`rounded-lg py-2.5 transition ${f.role === v ? 'bg-white text-brand-700 shadow' : 'text-stone-500'}`}>{l}</button>
          ))}
        </div>
        {err && <p className="rounded-xl bg-rose-100 p-3 text-sm font-medium text-rose-800">{err}</p>}
        <label className="block"><span className="label">Your name</span><input required className="input" value={f.name} onChange={set('name')} /></label>
        <label className="block"><span className="label">Email</span><input required type="email" className="input" value={f.email} onChange={set('email')} /></label>
        <label className="block"><span className="label">Password (min 8 characters)</span><input required type="password" minLength={8} className="input" value={f.password} onChange={set('password')} /></label>
        {f.role === 'seller' && (
          <>
            <label className="block"><span className="label">Store name</span><input required className="input" value={f.store_name} onChange={set('store_name')} /></label>
            <label className="block"><span className="label">About your store</span><textarea rows="2" className="input" value={f.store_description} onChange={set('store_description')} /></label>
            <p className="text-xs text-stone-500">New stores are reviewed by an administrator before products go live.</p>
          </>
        )}
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
        <p className="text-center text-sm text-stone-500">Already registered? <Link className="font-bold text-brand-700" to="/login">Log in</Link></p>
      </form>
    </AuthShell>
  );
}
