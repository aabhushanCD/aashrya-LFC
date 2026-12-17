import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { roleHome } from "@/shared/utils/format";
import type { UserRole } from "@/features/auth/types/auth";

interface ProtectedRouteProps {
  requiredRole?: UserRole;
  children: ReactNode;
}

const ProtectedRoute = ({ requiredRole, children }: ProtectedRouteProps) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-sm text-slate-500">
        <Loader2 className="animate-spin text-blue-600" size={26} />
        Loading your account...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to={roleHome(user?.role)} replace />;
  }

  return children;
};

export default ProtectedRoute;
