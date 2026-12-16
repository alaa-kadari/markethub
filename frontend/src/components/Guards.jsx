import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AppContext';
import { Spinner } from './ui';

export function RequireRole({ roles }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (!roles.includes(user.role)) return <Navigate to="/" replace />;
  return <Outlet />;
}
