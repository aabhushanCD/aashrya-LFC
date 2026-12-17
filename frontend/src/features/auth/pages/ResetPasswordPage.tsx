import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Loader2 } from "lucide-react";
import AuthPageShell from "@/features/auth/components/AuthPageShell";
import { authService } from "@/features/auth/services/authService";
import { getErrorMessage, getFieldErrors } from "@/shared/utils/errors";
import { validatePassword } from "@/shared/utils/validators";

function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const uid = searchParams.get("uid") || "";
  const token = searchParams.get("token") || "";
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const linkValid = Boolean(uid && token);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string | undefined> = {};
    const passwordError = validatePassword(form.password);
    if (passwordError) nextErrors.password = passwordError;
    if (form.confirm !== form.password) nextErrors.confirm = "Passwords do not match.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    try {
      await authService.confirmPasswordReset({
        uid,
        token,
        new_password: form.password,
      });
      setSuccess(true);
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      if (Object.keys(fieldErrors).length) {
        setErrors({
          password: fieldErrors.password,
          form: fieldErrors.error || fieldErrors.detail,
        });
      } else {
        setErrors({ form: getErrorMessage(error, "Could not reset your password.") });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthPageShell
      title="Set a new password"
      description="Choose a strong password you haven't used before."
    >
      {!linkValid ? (
        <div className="text-center">
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
            This password reset link is invalid or incomplete.
          </p>
          <Link to="/forgot-password" className="btn-primary mt-5 w-full">
            Request a new link
          </Link>
        </div>
      ) : success ? (
        <div className="text-center">
          <CheckCircle2 className="mx-auto text-emerald-500" size={36} />
          <p className="mt-3 text-sm font-medium text-emerald-800">
            Your password has been reset. You can now sign in.
          </p>
          <Link to="/sign-in" className="btn-primary mt-5 w-full">
            Sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {errors.form && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
              {errors.form}
            </div>
          )}
          <div>
            <label htmlFor="reset-password" className="label">New password</label>
            <input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              className={`input ${errors.password ? "border-rose-400" : ""}`}
              placeholder="At least 8 characters"
              value={form.password}
              onChange={(event) => {
                setForm({ ...form, password: event.target.value });
                setErrors({ ...errors, password: undefined, form: undefined });
              }}
            />
            {errors.password ? (
              <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.password}</p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-500">
                Use 8+ characters with upper and lowercase letters and a number.
              </p>
            )}
          </div>
          <div>
            <label htmlFor="reset-confirm" className="label">Confirm new password</label>
            <input
              id="reset-confirm"
              type="password"
              autoComplete="new-password"
              className={`input ${errors.confirm ? "border-rose-400" : ""}`}
              value={form.confirm}
              onChange={(event) => {
                setForm({ ...form, confirm: event.target.value });
                setErrors({ ...errors, confirm: undefined, form: undefined });
              }}
            />
            {errors.confirm && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.confirm}</p>
            )}
          </div>
          <button type="submit" className="btn-primary h-11 w-full" disabled={submitting}>
            {submitting && <Loader2 size={17} className="animate-spin" />}
            {submitting ? "Updating password..." : "Reset password"}
          </button>
        </form>
      )}
    </AuthPageShell>
  );
}

export default ResetPasswordPage;
