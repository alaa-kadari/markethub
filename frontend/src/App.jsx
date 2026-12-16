import { Link, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import { RequireRole } from './components/Guards';
import DashLayout from './components/DashLayout';
import { useAuth } from './context/AppContext';
import { Logo } from './components/Navbar';

import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Compare from './pages/Compare';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import Wishlist from './pages/Wishlist';
import Store from './pages/Store';
import { Login, Register } from './pages/AuthPages';

import SellerDashboard from './pages/seller/Dashboard';
import SellerProducts from './pages/seller/Products';
import SellerInventory from './pages/seller/Inventory';
import SellerOrders from './pages/seller/Orders';
import SellerPromotions from './pages/seller/Promotions';
import SellerStore from './pages/seller/StoreSettings';

import AdminDashboard from './pages/admin/Dashboard';
import AdminSellers from './pages/admin/Sellers';
import AdminUsers from './pages/admin/Users';
import AdminCategories from './pages/admin/Categories';
import AdminProducts from './pages/admin/Products';
import AdminOrders from './pages/admin/Orders';
import AdminSettings from './pages/admin/Settings';

const sellerLinks = [
  { to: '/seller', label: 'Dashboard', icon: '📊', end: true },
  { to: '/seller/products', label: 'Products', icon: '📦' },
  { to: '/seller/inventory', label: 'Inventory', icon: '🗃️' },
  { to: '/seller/orders', label: 'Orders', icon: '🧾' },
  { to: '/seller/promotions', label: 'Promotions', icon: '🏷️' },
  { to: '/seller/store', label: 'Store profile', icon: '🏪' },
];
const adminLinks = [
  { to: '/admin', label: 'Overview', icon: '📈', end: true },
  { to: '/admin/sellers', label: 'Sellers', icon: '🏪' },
  { to: '/admin/products', label: 'Listings', icon: '📦' },
  { to: '/admin/categories', label: 'Categories', icon: '🗂️' },
  { to: '/admin/users', label: 'Users', icon: '👥' },
  { to: '/admin/orders', label: 'Orders', icon: '🧾' },
  { to: '/admin/settings', label: 'Commission', icon: '💸' },
];

function SellerLayout() {
  const { user } = useAuth();
  const st = user?.store?.status;
  const banner = st && st !== 'approved' && (
    <div className={`mb-6 rounded-2xl border px-4 py-3 text-sm font-medium ${st === 'pending' ? 'border-amber-300/60 bg-amber-100 text-amber-800' : 'border-rose-300/60 bg-rose-100 text-rose-800'}`}>
      {st === 'pending'
        ? 'Your store is awaiting administrator approval. You can prepare your catalogue now — products go live once you are approved.'
        : 'Your store is suspended. Your products are hidden from customers.'}
    </div>
  );
  return <DashLayout title="Seller workspace" links={sellerLinks} banner={banner} />;
}

const NotFound = () => (
  <div className="py-24 text-center">
    <p className="text-5xl font-extrabold text-stone-300">404</p>
    <p className="mt-2 text-stone-600">We couldn't find that page.</p>
    <Link to="/" className="btn-primary mt-4">Back to home</Link>
  </div>
);

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/stores/:id" element={<Store />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<RequireRole roles={['customer']} />}>
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/orders/:id" element={<OrderDetail />} />
            <Route path="/wishlist" element={<Wishlist />} />
          </Route>

          <Route element={<RequireRole roles={['seller']} />}>
            <Route path="/seller" element={<SellerLayout />}>
              <Route index element={<SellerDashboard />} />
              <Route path="products" element={<SellerProducts />} />
              <Route path="inventory" element={<SellerInventory />} />
              <Route path="orders" element={<SellerOrders />} />
              <Route path="promotions" element={<SellerPromotions />} />
              <Route path="store" element={<SellerStore />} />
            </Route>
          </Route>

          <Route element={<RequireRole roles={['admin']} />}>
            <Route path="/admin" element={<DashLayout title="Administration" links={adminLinks} />}>
              <Route index element={<AdminDashboard />} />
              <Route path="sellers" element={<AdminSellers />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="categories" element={<AdminCategories />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      <footer className="mesh-dark mt-16 text-white/70">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo light />
            <p className="mt-4 max-w-xs text-sm leading-relaxed">One marketplace, many independent stores. Shop across sellers, pay once, track everything.</p>
          </div>
          {[
            ['Shop', [['All products', '/products'], ['Compare', '/compare']]],
            ['Sell', [['Open a store', '/register?role=seller'], ['Seller login', '/login']]],
            ['Account', [['Log in', '/login'], ['Create account', '/register']]],
          ].map(([h, items]) => (
            <div key={h}>
              <p className="mb-3 text-xs font-bold uppercase tracking-widest text-white">{h}</p>
              <ul className="space-y-2 text-sm">{items.map(([t, to]) => <li key={t}><Link to={to} className="transition hover:text-white">{t}</Link></li>)}</ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-white/40">© {new Date().getFullYear()} MarketHub · One marketplace, Many stores — payments are simulated.</div>
      </footer>
    </div>
  );
}
