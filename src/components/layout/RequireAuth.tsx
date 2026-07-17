import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getStoredSession } from "@/hooks/use-dashboard-auth";

const RequireAuth = () => {
  const location = useLocation();
  const session = getStoredSession();

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
};

export default RequireAuth;
