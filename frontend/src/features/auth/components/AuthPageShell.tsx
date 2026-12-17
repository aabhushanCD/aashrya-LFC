import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";

interface AuthPageShellProps {
  title: string;
  description?: string;
  children: ReactNode;
}

function AuthPageShell({ title, description, children }: AuthPageShellProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 inline-flex items-center gap-2 text-lg font-bold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Heart size={17} fill="currentColor" />
          </span>
          Aashrya
        </Link>
        <div className="card p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          {description && <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}

export default AuthPageShell;
