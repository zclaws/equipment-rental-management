import {
  Navigate,
  Outlet,
  useLocation
} from "react-router-dom";

import useAuth from "../../hooks/useAuth";

function PublicRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="auth-loading" role="status">
        Checking session...
      </div>
    );
  }

  if (isAuthenticated) {
    const from = location.state?.from;

    const destination =
      from?.pathname?.startsWith("/") &&
      !from.pathname.startsWith("//") &&
      from.pathname !== "/login"
        ? {
            pathname: from.pathname,
            search: from.search || "",
            hash: from.hash || ""
          }
        : "/";

    return (
      <Navigate
        to={destination}
        replace
      />
    );
  }

  return <Outlet />;
}

export default PublicRoute;