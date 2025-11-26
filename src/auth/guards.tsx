import { Navigate, Outlet, useLocation } from "react-router-dom";
import {  useAuth, type Role } from "./auth-context";

export default function RequireAuth() {
  const { session, loading } = useAuth();
  const loc = useLocation();
  if (loading) return null;
  return session ? <Outlet/> : <Navigate to="/login" replace state={{ from: loc }} />;
}

export function RequireRole({ roles }: { roles: Role[] }) {
  const { hasRole, loading } = useAuth();
  const loc = useLocation();
  if (loading) return null;
  return hasRole(...roles) ? <Outlet/> : <Navigate to="/forbidden" replace state={{ from: loc }} />;
}
