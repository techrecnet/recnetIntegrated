import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../app/hooks";
import type { UserRole } from "../app/store";

interface RoleRouteProps {
  allowed: UserRole[];
  redirectTo?: string;
}

export const RoleRoute = ({ allowed, redirectTo = "/auth-redirect" }: RoleRouteProps) => {
  const { role } = useAuth();

  if (!role || !allowed.includes(role)) {
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
};
