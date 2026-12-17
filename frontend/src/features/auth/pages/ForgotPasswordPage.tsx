import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Loader2 } from "lucide-react";
import AuthPageShell from "@/features/auth/components/AuthPageShell";
import { authService } from "@/features/auth/services/authService";
import { getErrorMessage } from "@/shared/utils/errors";

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!email.trim()) {
      setError("Enter your email address.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await authService.requestPasswordReset(email.trim());
      setSubmitted(true);
      setMessage(
        response.message ||
          "If an account exists for that email, a password reset link has been sent.",
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not send the reset email."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthPageShell
      title="Forgot your password?"
      description="Enter the email linked to your account and we will send you a password reset link."
    >
      {submitted ? (
        <div className="text-center">
          <CheckCircle2 className="mx-auto text-emerald-500" size={36} />
          <p className="mt-3 text-sm font-medium text-slate-700">{message}</p>
          <Link to="/sign-in" className="btn-secondary mt-5 w-full">
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="forgot-email" className="label">Email address</label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              className="input"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary h-11 w-full" disabled={submitting}>
            {submitting && <Loader2 size={17} className="animate-spin" />}
            {submitting ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-slate-600">
        Remembered your password?{" "}
        <Link to="/sign-in" className="font-semibold text-blue-600 hover:text-blue-700">
          Sign in
        </Link>
      </p>
    </AuthPageShell>
  );
}

export default ForgotPasswordPage;
