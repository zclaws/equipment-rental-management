import { Navigate, Outlet } from "react-router-dom";
import useAuth from "../../hooks/useAuth";

function AdminRoute() {
  const { isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="auth-loading" role="status">
        Checking permissions...
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default AdminRoute;