import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { errMsg } from '../api';

/* ---------------- Toasts ---------------- */
const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);

function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setItems((x) => [...x, { id, message, type }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 3500);
  }, []);
  const toast = { success: (m) => push(m, 'success'), error: (m) => push(m, 'error') };
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2">
        {items.map((t) => (
          <div key={t.id} className={`rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${t.type === 'error' ? 'bg-rose-600' : 'bg-stone-900'}`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------------- Auth ---------------- */
const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('mh_token'));

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      localStorage.removeItem('mh_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (localStorage.getItem('mh_token')) refresh(); }, [refresh]);

  const finish = (data) => {
    localStorage.setItem('mh_token', data.token);
    setUser(data.user);
    return data.user;
  };
  const login = async (email, password) => finish((await api.post('/auth/login', { email, password })).data);
  const register = async (payload) => finish((await api.post('/auth/register', payload)).data);
  const logout = () => { localStorage.removeItem('mh_token'); setUser(null); };

  return <AuthCtx.Provider value={{ user, loading, login, register, logout, refresh }}>{children}</AuthCtx.Provider>;
}

/* ---------------- Cart ---------------- */
const CartCtx = createContext(null);
export const useCart = () => useContext(CartCtx);

function CartProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [cart, setCart] = useState({ items: [], subtotal: 0, count: 0 });

  const load = useCallback(async () => {
    if (user?.role !== 'customer') { setCart({ items: [], subtotal: 0, count: 0 }); return; }
    try { setCart((await api.get('/cart')).data); } catch { /* ignore */ }
  }, [user]);
  useEffect(() => { load(); }, [load]);

  const run = async (fn, okMsg) => {
    try {
      const { data } = await fn();
      setCart(data);
      if (okMsg) toast.success(okMsg);
      return true;
    } catch (e) { toast.error(errMsg(e)); return false; }
  };
  const add = (product_id, quantity = 1) => run(() => api.post('/cart', { product_id, quantity }), 'Added to cart');
  const update = (id, quantity) => run(() => api.put(`/cart/items/${id}`, { quantity }));
  const remove = (id) => run(() => api.delete(`/cart/items/${id}`));

  return <CartCtx.Provider value={{ cart, add, update, remove, reload: load }}>{children}</CartCtx.Provider>;
}

/* ---------------- Compare list (stored in the browser) ---------------- */
const CompareCtx = createContext(null);
export const useCompare = () => useContext(CompareCtx);

function CompareProvider({ children }) {
  const toast = useToast();
  const [ids, setIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('mh_compare') || '[]'); } catch { return []; }
  });
  useEffect(() => { localStorage.setItem('mh_compare', JSON.stringify(ids)); }, [ids]);

  const toggle = (id) => {
    if (ids.includes(id)) return setIds(ids.filter((x) => x !== id));
    if (ids.length >= 4) return toast.error('You can compare up to 4 products');
    setIds([...ids, id]);
  };
  return <CompareCtx.Provider value={{ ids, toggle, clear: () => setIds([]), has: (id) => ids.includes(id) }}>{children}</CompareCtx.Provider>;
}

export function AppProviders({ children }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          <CompareProvider>{children}</CompareProvider>
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
