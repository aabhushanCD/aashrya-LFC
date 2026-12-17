import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Heart, Loader2, Lock, Phone } from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "@/features/auth/context/AuthContext";
import { getErrorCode, getErrorEmail, getErrorMessage } from "@/shared/utils/errors";
import { roleHome } from "@/shared/utils/format";

function SignInPage() {
  const { user, loading: authLoading, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ phone: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!authLoading && user) {
    return <Navigate to={roleHome(user.role)} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.phone.trim()) nextErrors.phone = "Phone number is required.";
    if (!form.password) nextErrors.password = "Password is required.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    try {
      const signedInUser = await login({ phone: form.phone.trim(), password: form.password });
      setUnverifiedEmail("");
      toast.success(`Welcome back, ${signedInUser.name.split(" ")[0]}!`);
      navigate(roleHome(signedInUser.role), { replace: true });
    } catch (error) {
      if (getErrorCode(error) === "email_not_verified") {
        setUnverifiedEmail(getErrorEmail(error) || "");
      } else {
        setUnverifiedEmail("");
      }
      setErrors({ form: getErrorMessage(error, "Sign in failed. Check your phone and password.") });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-blue-600 p-12 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-indigo-500/40" />
        <Link to="/" className="relative flex items-center gap-2.5 text-xl font-bold">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-blue-600">
            <Heart size={19} fill="currentColor" />
          </span>
          Aashrya
        </Link>
        <div className="relative">
          <h2 className="max-w-md text-4xl font-bold leading-tight">
            The right care starts with the right connection.
          </h2>
          <p className="mt-4 max-w-md text-blue-100">
            Sign in to manage your vacancies, applications, documents, and profile in one place.
          </p>
        </div>
        <p className="relative text-sm text-blue-200">Care marketplace for careseekers and caretakers.</p>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 inline-flex items-center gap-2 text-lg font-bold text-slate-900 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Heart size={17} fill="currentColor" />
            </span>
            Aashrya
          </Link>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-600">Sign in with the phone number you registered with.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
            {errors.form && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
                <p>{errors.form}</p>
                {unverifiedEmail !== "" || errors.form.toLowerCase().includes("verify your email") ? (
                  <Link
                    to={`/check-email${unverifiedEmail ? `?email=${encodeURIComponent(unverifiedEmail)}` : ""}`}
                    className="mt-2 inline-block text-xs font-semibold text-blue-700 hover:text-blue-800"
                  >
                    Resend verification email
                  </Link>
                ) : null}
              </div>
            )}

            <div>
              <label htmlFor="phone" className="label">Phone number</label>
              <div className="relative">
                <Phone size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="98XXXXXXXX"
                  className={`input pl-10 ${errors.phone ? "border-rose-400" : ""}`}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              {errors.phone && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.phone}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="label">Password</label>
                <Link
                  to="/forgot-password"
                  className="mb-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className={`input pl-10 pr-11 ${errors.password ? "border-rose-400" : ""}`}
                  value={form.password}
                  onChange={(e) => {
                    setForm({ ...form, password: e.target.value });
                    setUnverifiedEmail("");
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {errors.password && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.password}</p>}
            </div>

            <button type="submit" className="btn-primary h-11 w-full" disabled={submitting}>
              {submitting && <Loader2 size={17} className="animate-spin" />}
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-600">
            New to Aashrya?{" "}
            <Link to="/sign-up" className="font-semibold text-blue-600 hover:text-blue-700">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default SignInPage;
