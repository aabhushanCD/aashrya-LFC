import { Link } from "react-router-dom";
import { ArrowLeft, Heart } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { roleHome } from "@/shared/utils/format";

function NotFoundPage() {
  const { user, isAuthenticated } = useAuth();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <Link to="/" className="mb-8 flex items-center gap-2 text-lg font-bold text-slate-900">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
          <Heart size={17} fill="currentColor" />
        </span>
        Aashrya
      </Link>
      <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">This page doesn't exist</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        The link may be outdated, or the page may have moved. Head back to a familiar place.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-secondary"><ArrowLeft size={16} /> Back home</Link>
        {isAuthenticated && user && (
          <Link to={roleHome(user.role)} className="btn-primary">Go to dashboard</Link>
        )}
      </div>
    </div>
  );
}

export default NotFoundPage;
