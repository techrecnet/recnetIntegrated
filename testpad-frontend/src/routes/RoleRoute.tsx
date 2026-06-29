import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../app/hooks";
import type { UserRole } from "../app/store";

interface RoleRouteProps {
  allowed: UserRole[];
  redirectTo?: string;
}

export const RoleRoute = ({ allowed, redirectTo = "/auth-redirect" }: RoleRouteProps) => {
  const { role, isAuthenticated } = useAuth();

  // Don't render anything while authentication is still being determined
  if (isAuthenticated === undefined || role === undefined) {
    return null;
  }

  if (!isAuthenticated || !role || !allowed.includes(role)) {
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
};
