import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import AuthPageShell from "@/features/auth/components/AuthPageShell";
import { authService } from "@/features/auth/services/authService";
import { getErrorMessage } from "@/shared/utils/errors";

type VerifyState = "verifying" | "success" | "error";

function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [state, setState] = useState<VerifyState>("verifying");
  const [message, setMessage] = useState("");
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    if (!token) {
      setState("error");
      setMessage("This verification link is missing a token. Request a new email.");
      return;
    }

    authService
      .verifyEmail(token)
      .then((response) => {
        setState("success");
        setMessage(response.message || "Email verified. You can now sign in.");
      })
      .catch((error) => {
        setState("error");
        setMessage(getErrorMessage(error, "We could not verify your email."));
      });
  }, [token]);

  return (
    <AuthPageShell
      title="Verify your email"
      description="Confirming your email address keeps your Aashrya account secure."
    >
      {state === "verifying" ? (
        <div className="flex flex-col items-center py-6 text-center">
          <Loader2 className="animate-spin text-blue-600" size={30} />
          <p className="mt-3 text-sm font-medium text-slate-700">Verifying your email...</p>
        </div>
      ) : state === "success" ? (
        <div className="text-center">
          <CheckCircle2 className="mx-auto text-emerald-500" size={36} />
          <p className="mt-3 text-sm font-medium text-emerald-800">{message}</p>
          <Link to="/sign-in" className="btn-primary mt-5 w-full">
            Sign in
          </Link>
        </div>
      ) : (
        <div className="text-center">
          <AlertCircle className="mx-auto text-rose-500" size={36} />
          <p className="mt-3 text-sm font-medium text-rose-800">{message}</p>
          <div className="mt-5 flex flex-col gap-2">
            <Link to="/check-email" className="btn-primary w-full">
              Resend verification email
            </Link>
            <Link to="/sign-in" className="btn-secondary w-full">
              Back to sign in
            </Link>
          </div>
        </div>
      )}
    </AuthPageShell>
  );
}

export default VerifyEmailPage;
