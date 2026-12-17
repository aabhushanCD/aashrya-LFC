import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, Loader2, RefreshCw, XCircle } from "lucide-react";
import { ErrorState, PageHeader } from "@/shared/components/ui";
import { paymentService } from "@/features/payments/services/paymentService";
import { formatCurrency } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";
import type { Payment } from "@/features/payments/types/payment";

function PaymentResultPage() {
  const { paymentId } = useParams<{ paymentId: string }>();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [verifying, setVerifying] = useState(true);
  const [error, setError] = useState("");
  const startedRef = useRef(false);

  const verify = useCallback(async () => {
    if (!paymentId) return;
    setVerifying(true);
    setError("");
    try {
      const params = Object.fromEntries(new URLSearchParams(location.search).entries());
      const result = await paymentService.verify(paymentId, params);
      setPayment(result);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["agreement-payments", result.agreement_id] }),
        queryClient.invalidateQueries({ queryKey: ["agreement", result.agreement_id] }),
        queryClient.invalidateQueries({ queryKey: ["agreements"] }),
        queryClient.invalidateQueries({ queryKey: ["notifications-unread-count"] }),
      ]);
    } catch (verifyError) {
      setError(getErrorMessage(verifyError, "Could not verify your payment."));
    } finally {
      setVerifying(false);
    }
  }, [location.search, paymentId, queryClient]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void verify();
  }, [verify]);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        eyebrow="Payments"
        title="Payment status"
        description="We are confirming your payment with the provider."
      />

      <section className="card p-6">
        {verifying ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Loader2 className="animate-spin text-blue-600" size={34} />
            <p className="mt-4 font-semibold text-slate-800">Verifying your payment...</p>
            <p className="mt-1 text-sm text-slate-500">
              Please wait while we confirm the transaction with the payment provider.
            </p>
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={verify} />
        ) : payment ? (
          <div className="text-center">
            {payment.status === "completed" ? (
              <CheckCircle2 className="mx-auto text-emerald-500" size={42} />
            ) : payment.status === "pending" || payment.status === "initiated" ? (
              <Clock className="mx-auto text-amber-500" size={42} />
            ) : (
              <XCircle className="mx-auto text-rose-500" size={42} />
            )}

            <h2 className="mt-3 text-xl font-bold text-slate-900">
              {payment.status === "completed"
                ? "Payment completed"
                : payment.status === "pending" || payment.status === "initiated"
                  ? "Payment still pending"
                  : "Payment not completed"}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {formatCurrency(payment.amount)} via {payment.gateway}
              {payment.failure_reason ? ` — ${payment.failure_reason}` : ""}
            </p>
            {payment.status === "completed" && (
              <p className="mt-2 text-sm text-emerald-700">
                Funds are held in escrow. The caretaker can now start work.
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {(payment.status === "pending" || payment.status === "initiated") && (
                <button type="button" className="btn-primary" onClick={verify}>
                  <RefreshCw size={16} /> Check again
                </button>
              )}
              <Link to={`/agreements/${payment.agreement_id}`} className="btn-secondary">
                Back to agreement
              </Link>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}

export default PaymentResultPage;
