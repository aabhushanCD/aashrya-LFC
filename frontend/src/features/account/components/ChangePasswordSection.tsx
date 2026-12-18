import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Field } from "@/shared/components/ui";
import { useAuth } from "@/features/auth/context/AuthContext";
import { authService } from "@/features/auth/services/authService";
import { getErrorMessage, getFieldErrors } from "@/shared/utils/errors";
import { validatePassword } from "@/shared/utils/validators";

interface PasswordFormState {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

const EMPTY_FORM: PasswordFormState = {
  current_password: "",
  new_password: "",
  confirm_password: "",
};

function ChangePasswordSection() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<PasswordFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string | undefined> = {};
    if (!form.current_password) nextErrors.current_password = "Enter your current password.";
    const passwordError = validatePassword(form.new_password);
    if (passwordError) nextErrors.new_password = passwordError;
    else if (form.new_password === form.current_password) {
      nextErrors.new_password = "New password must be different from your current password.";
    }
    if (form.confirm_password !== form.new_password) {
      nextErrors.confirm_password = "Passwords do not match.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    try {
      await authService.changePassword({
        current_password: form.current_password,
        new_password: form.new_password,
      });
      toast.success("Password changed. Please sign in again.");
      await logout();
      navigate("/sign-in", { replace: true });
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      setErrors({
        form: getErrorMessage(error, "Could not change your password."),
        new_password: fieldErrors.password,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card p-6">
      <h2 className="font-semibold text-foreground">Change password</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Changing your password signs you out of all devices.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 max-w-lg space-y-4" noValidate>
        {errors.form && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/20 dark:text-rose-200">
            {errors.form}
          </div>
        )}

        <Field label="Current password" htmlFor="current-password" error={errors.current_password} required>
          <input
            id="current-password"
            type="password"
            autoComplete="current-password"
            className={`input ${errors.current_password ? "border-rose-400" : ""}`}
            value={form.current_password}
            onChange={(event) => {
              setForm({ ...form, current_password: event.target.value });
              setErrors({ ...errors, current_password: undefined, form: undefined });
            }}
          />
        </Field>

        <Field label="New password" htmlFor="new-password" error={errors.new_password} hint="Use 8+ characters with upper and lowercase letters and a number." required>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            className={`input ${errors.new_password ? "border-rose-400" : ""}`}
            value={form.new_password}
            onChange={(event) => {
              setForm({ ...form, new_password: event.target.value });
              setErrors({ ...errors, new_password: undefined, form: undefined });
            }}
          />
        </Field>

        <Field label="Confirm new password" htmlFor="confirm-password" error={errors.confirm_password} required>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            className={`input ${errors.confirm_password ? "border-rose-400" : ""}`}
            value={form.confirm_password}
            onChange={(event) => {
              setForm({ ...form, confirm_password: event.target.value });
              setErrors({ ...errors, confirm_password: undefined, form: undefined });
            }}
          />
        </Field>

        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? "Changing password..." : "Change password"}
        </button>
      </form>
    </section>
  );
}

export default ChangePasswordSection;
