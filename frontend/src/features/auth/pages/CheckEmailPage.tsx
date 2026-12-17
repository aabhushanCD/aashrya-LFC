import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2, Mail } from "lucide-react";
import AuthPageShell from "@/features/auth/components/AuthPageShell";
import { authService } from "@/features/auth/services/authService";
import { getErrorMessage } from "@/shared/utils/errors";

function CheckEmailPage() {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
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
      const response = await authService.resendVerification(email.trim());
      setSent(true);
      setMessage(
        response.message ||
          "If an unverified account exists for that email, a verification link has been sent.",
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not resend the verification email."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthPageShell
      title="Check your email"
      description="We sent you a verification link. Click the link in the email to activate your account."
    >
      <div className="mb-5 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900">
        <Mail size={19} className="mt-0.5 shrink-0 text-blue-600" />
        <p>
          {sent
            ? message
            : "Didn't receive the email? Check spam or resend it using the form below."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}
        <div>
          <label htmlFor="check-email-address" className="label">Email address</label>
          <input
            id="check-email-address"
            type="email"
            autoComplete="email"
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setSent(false);
            }}
          />
        </div>
        <button type="submit" className="btn-primary h-11 w-full" disabled={submitting}>
          {submitting && <Loader2 size={17} className="animate-spin" />}
          {submitting ? "Sending..." : "Resend verification email"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already verified?{" "}
        <Link to="/sign-in" className="font-semibold text-blue-600 hover:text-blue-700">
          Sign in
        </Link>
      </p>
    </AuthPageShell>
  );
}

export default CheckEmailPage;
