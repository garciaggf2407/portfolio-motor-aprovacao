import { Navigate, Outlet } from "react-router-dom";
import { getToken } from "../api";

export function ProtectedRoute() {
  const authenticated = Boolean(getToken());

  if (!authenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
