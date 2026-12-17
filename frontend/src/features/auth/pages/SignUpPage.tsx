import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Heart,
  HeartHandshake,
  Loader2,
  Lock,
  Mail,
  Phone,
  User,
} from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "@/features/auth/context/AuthContext";
import { authService } from "@/features/auth/services/authService";
import { getErrorMessage, getFieldErrors } from "@/shared/utils/errors";
import { validatePassword, validatePhone } from "@/shared/utils/validators";
import { roleHome } from "@/shared/utils/format";
import type { RegisterPayload } from "@/features/auth/types/auth";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SignUpRole = RegisterPayload["role"];

interface SignUpForm {
  role: SignUpRole;
  name: string;
  phone: string;
  email: string;
  password: string;
}

function SignUpPage() {
  const { user, loading: authLoading, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole: SignUpRole = searchParams.get("role") === "caretaker" ? "caretaker" : "careseeker";

  const [form, setForm] = useState<SignUpForm>({
    role: initialRole,
    name: "",
    phone: "",
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!authLoading && user) {
    return <Navigate to={roleHome(user.role)} replace />;
  }

  const updateField = <K extends keyof SignUpForm>(name: K, value: SignUpForm[K]) => {
    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined, form: undefined }));
  };

  const validate = (): Record<string, string> => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Enter your full name.";
    const phoneError = validatePhone(form.phone);
    if (phoneError) next.phone = phoneError;
    if (!form.email.trim()) next.email = "Email is required.";
    else if (!emailPattern.test(form.email.trim())) next.email = "Enter a valid email address.";
    const passwordError = validatePassword(form.password);
    if (passwordError) next.password = passwordError;
    if (!form.role) next.role = "Choose how you want to use Aashrya.";
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    const credentials = { phone: form.phone.trim(), password: form.password };
    try {
      await authService.register({
        ...form,
        name: form.name.trim(),
        phone: credentials.phone,
        email: form.email.trim(),
      });
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      if (Object.keys(fieldErrors).length) {
        setErrors(fieldErrors);
      } else {
        setErrors({
          form: getErrorMessage(error, "Registration failed. Please try again."),
        });
      }
      setSubmitting(false);
      return;
    }

    try {
      const signedInUser = await login(credentials);
      toast.success("Your account is ready.");
      navigate(roleHome(signedInUser.role), { replace: true });
    } catch {
      toast.success("Account created. Please sign in to continue.");
      navigate("/sign-in", { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="relative hidden w-[40%] flex-col justify-between overflow-hidden bg-slate-900 p-12 text-white lg:flex">
        <div className="absolute -right-24 top-24 h-80 w-80 rounded-full bg-blue-600/30 blur-2xl" />
        <div className="absolute -bottom-24 -left-16 h-96 w-96 rounded-full bg-indigo-500/20 blur-2xl" />
        <Link to="/" className="relative flex items-center gap-2.5 text-xl font-bold">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Heart size={19} fill="currentColor" />
          </span>
          Aashrya
        </Link>
        <div className="relative">
          <h2 className="max-w-md text-4xl font-bold leading-tight">
            One account. A clearer path to care.
          </h2>
          <p className="mt-4 max-w-md text-slate-300">
            Whether you are looking for care or offering it, your dashboard is set up around what you need to do next.
          </p>
        </div>
        <p className="relative text-sm text-slate-400">Join as a careseeker or a caretaker.</p>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-lg">
          <Link to="/" className="mb-6 inline-flex items-center gap-2 text-lg font-bold text-slate-900 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Heart size={17} fill="currentColor" />
            </span>
            Aashrya
          </Link>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Create your account</h1>
          <p className="mt-2 text-sm text-slate-600">It only takes a minute. All fields are required.</p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            {errors.form && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
                {errors.form}
              </div>
            )}

            <div>
              <span className="label">I want to join as</span>
              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    value: "careseeker" as const,
                    title: "Careseeker",
                    text: "I'm looking for care",
                    icon: HeartHandshake,
                  },
                  {
                    value: "caretaker" as const,
                    title: "Caretaker",
                    text: "I provide care",
                    icon: User,
                  },
                ].map((option) => {
                  const Icon = option.icon;
                  const active = form.role === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => updateField("role", option.value)}
                      className={`rounded-xl border-2 p-4 text-left transition ${
                        active
                          ? "border-blue-600 bg-blue-50"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <Icon size={20} className={active ? "text-blue-600" : "text-slate-400"} />
                      <p className={`mt-2 text-sm font-semibold ${active ? "text-blue-800" : "text-slate-800"}`}>
                        {option.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">{option.text}</p>
                    </button>
                  );
                })}
              </div>
              {errors.role && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.role}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="label">Full name</label>
                <div className="relative">
                  <User size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Your full name"
                    className={`input pl-10 ${errors.name ? "border-rose-400" : ""}`}
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                  />
                </div>
                {errors.name && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="phone" className="label">Phone number</label>
                <div className="relative">
                  <Phone size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="98XXXXXXXX"
                    className={`input pl-10 ${errors.phone ? "border-rose-400" : ""}`}
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                  />
                </div>
                {errors.phone && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.phone}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="email" className="label">Email address</label>
              <div className="relative">
                <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={`input pl-10 ${errors.email ? "border-rose-400" : ""}`}
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                />
              </div>
              {errors.email && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="password" className="label">Password</label>
              <div className="relative">
                <Lock size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  className={`input pl-10 pr-11 ${errors.password ? "border-rose-400" : ""}`}
                  value={form.password}
                  onChange={(e) => updateField("password", e.target.value)}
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
              {errors.password ? (
                <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.password}</p>
              ) : (
                <p className="mt-1.5 text-xs text-slate-500">
                  Use 8+ characters with upper and lowercase letters and a number.
                </p>
              )}
            </div>

            <button type="submit" className="btn-primary h-11 w-full" disabled={submitting}>
              {submitting && <Loader2 size={17} className="animate-spin" />}
              {submitting ? "Creating your account..." : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link to="/sign-in" className="font-semibold text-blue-600 hover:text-blue-700">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default SignUpPage;
