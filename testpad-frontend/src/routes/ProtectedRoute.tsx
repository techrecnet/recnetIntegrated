import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../app/hooks";

export const ProtectedRoute = () => {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/auth-redirect" replace />;
  }

  return <Outlet />;
};
