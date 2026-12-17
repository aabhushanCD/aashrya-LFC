import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { CheckCircle2, CreditCard, Loader2, RefreshCw, Wallet } from "lucide-react";
import {
  ErrorState,
  LoadingState,
  Modal,
  StatusBadge,
} from "@/shared/components/ui";
import { paymentService } from "@/features/payments/services/paymentService";
import { formatCurrency, formatDateTime } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";
import type { AgreementStatus } from "@/features/agreements/types/agreement";
import type { NumericValue } from "@/shared/types/api";
import type { Payment } from "@/features/payments/types/payment";

interface AgreementPaymentSectionProps {
  agreementId: string;
  agreedPrice: NumericValue;
  isCareseeker: boolean;
  isAdmin?: boolean;
  agreementStatus: AgreementStatus;
}

function AgreementPaymentSection({
  agreementId,
  agreedPrice,
  isCareseeker,
  isAdmin = false,
  agreementStatus,
}: AgreementPaymentSectionProps) {
  const queryClient = useQueryClient();
  const [gatewayCode, setGatewayCode] = useState("");
  const [methodCode, setMethodCode] = useState("");
  const [processing, setProcessing] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [releaseTarget, setReleaseTarget] = useState<Payment | null>(null);
  const [releasing, setReleasing] = useState(false);

  const overviewQuery = useQuery({
    queryKey: ["agreement-payments", agreementId],
    queryFn: () => paymentService.overview(agreementId),
  });
  const gatewaysQuery = useQuery({
    queryKey: ["payment-gateways"],
    queryFn: paymentService.gateways,
    enabled: isCareseeker,
  });

  const gateways = gatewaysQuery.data || [];
  const configuredGateways = gateways.filter((gateway) => gateway.configured);

  useEffect(() => {
    if (gatewayCode) return;
    const gateway = configuredGateways[0];
    if (!gateway) return;
    setGatewayCode(gateway.code);
    setMethodCode(gateway.methods[0]?.code || "");
  }, [configuredGateways, gatewayCode]);

  const selectedGateway = gateways.find((gateway) => gateway.code === gatewayCode);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["agreement-payments", agreementId] }),
      queryClient.invalidateQueries({ queryKey: ["notifications-unread-count"] }),
    ]);

  const handleGatewayChange = (code: string) => {
    setGatewayCode(code);
    const gateway = gateways.find((item) => item.code === code);
    setMethodCode(gateway?.methods[0]?.code || "");
    setError("");
  };

  const handlePay = async () => {
    setError("");
    if (!gatewayCode || !methodCode) {
      setError("Choose a payment provider and method first.");
      return;
    }
    setProcessing(true);
    try {
      const response = await paymentService.initiate({
        agreement_id: agreementId,
        gateway: gatewayCode,
        method: methodCode,
        return_url: `${window.location.origin}/payments/result`,
        cancel_url: window.location.href,
      });

      if (response.redirect_url) {
        window.location.assign(response.redirect_url);
        return;
      }

      if (response.form_url && response.form_fields && Object.keys(response.form_fields).length) {
        const form = document.createElement("form");
        form.method = "POST";
        form.action = response.form_url;
        form.style.display = "none";
        for (const [name, value] of Object.entries(response.form_fields)) {
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = name;
          input.value = String(value);
          form.appendChild(input);
        }
        document.body.appendChild(form);
        form.submit();
        return;
      }

      setError("The payment provider did not return a checkout destination.");
    } catch (requestError) {
      const message = getErrorMessage(requestError, "Could not start the payment.");
      setError(message);
      toast.error(message);
    } finally {
      setProcessing(false);
    }
  };

  const handleVerify = async (payment: Payment) => {
    setVerifyingId(payment.payment_id);
    try {
      const updated = await paymentService.verify(payment.payment_id);
      await refresh();
      if (updated.status === "completed") {
        toast.success("Payment completed.");
      } else if (updated.status === "pending") {
        toast.info("Payment is still pending at the provider.");
      } else {
        toast.error(updated.failure_reason || "Payment was not completed.");
      }
    } catch (verifyError) {
      toast.error(getErrorMessage(verifyError, "Could not verify the payment."));
    } finally {
      setVerifyingId(null);
    }
  };

  const handleRelease = async () => {
    if (!releaseTarget) return;
    setReleasing(true);
    try {
      await paymentService.release(releaseTarget.payment_id);
      await refresh();
      toast.success("Payment released to the caretaker.");
      setReleaseTarget(null);
    } catch (releaseError) {
      toast.error(getErrorMessage(releaseError, "Could not release the payment."));
    } finally {
      setReleasing(false);
    }
  };

  if (overviewQuery.isLoading) {
    return (
      <section className="card p-6">
        <h2 className="font-semibold text-slate-900">Payment &amp; escrow</h2>
        <div className="mt-4">
          <LoadingState label="Loading payment details..." />
        </div>
      </section>
    );
  }

  if (overviewQuery.isError) {
    return (
      <section className="card p-5">
        <h2 className="font-semibold text-slate-900">Payment &amp; escrow</h2>
        <div className="mt-4">
          <ErrorState
            message={getErrorMessage(overviewQuery.error, "Payment details could not be loaded.")}
            onRetry={overviewQuery.refetch}
          />
        </div>
      </section>
    );
  }

  const overview = overviewQuery.data;
  const escrow = overview?.escrow || null;
  const payments = overview?.payments || [];
  const completedPayment = payments.find((payment) => payment.status === "completed") || null;
  const pendingPayment =
    payments.find((payment) => payment.status === "pending" || payment.status === "initiated") ||
    null;
  const canInitiate =
    isCareseeker &&
    !completedPayment &&
    agreementStatus === "awaiting_payment";
  const allConfiguredGatewayCodes = new Set(configuredGateways.map((gateway) => gateway.code));

  return (
    <section className="card p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <Wallet size={19} />
        </span>
        <div>
          <h2 className="font-semibold text-slate-900">Payment &amp; escrow</h2>
          <p className="mt-1 text-sm text-slate-500">
            Payments are held in escrow until the careseeker confirms the work is complete.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-slate-50 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Agreement price</p>
          <p className="mt-1 font-semibold text-slate-800">{formatCurrency(agreedPrice)}</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Escrow status</p>
          <div className="mt-1">
            {escrow ? (
              <StatusBadge status={escrow.escrow_status} />
            ) : (
              <span className="text-sm text-slate-500">Not funded yet</span>
            )}
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Platform fee</p>
          <p className="mt-1 font-semibold text-slate-800">
            {escrow ? formatCurrency(escrow.platform_fee) : "—"}
          </p>
        </div>
      </div>

      {completedPayment && (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800">
              <CheckCircle2 size={17} /> Payment completed via {completedPayment.gateway}
            </p>
            <StatusBadge status={completedPayment.status} />
          </div>
          <p className="mt-1 text-sm text-emerald-800/80">
            {formatCurrency(completedPayment.amount)}
            {completedPayment.paid_at ? ` · Paid ${formatDateTime(completedPayment.paid_at)}` : ""}
          </p>
          {completedPayment.release_date && (
            <p className="mt-1 text-xs text-emerald-700">
              Released to caretaker on {formatDateTime(completedPayment.release_date)}.
            </p>
          )}
          {isCareseeker && agreementStatus === "completed" && escrow?.escrow_status === "held" && (
            <button
              type="button"
              className="btn-success mt-3"
              onClick={() => setReleaseTarget(completedPayment)}
            >
              Release payment to caretaker
            </button>
          )}
          {isCareseeker && escrow?.escrow_status === "held" && agreementStatus !== "completed" && (
            <p className="mt-2 text-xs text-emerald-800/80">
              Escrow can be released to the caretaker after the agreement is marked completed.
            </p>
          )}
        </div>
      )}

      {pendingPayment && (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-amber-900">
              <CreditCard size={17} /> Payment pending via {pendingPayment.gateway}
            </p>
            <StatusBadge status={pendingPayment.status} />
          </div>
          <p className="mt-1 text-sm text-amber-900/80">
            {formatCurrency(pendingPayment.amount)} · Started {formatDateTime(pendingPayment.created_at)}
          </p>
          {pendingPayment.failure_reason && (
            <p className="mt-1 text-xs text-rose-700">{pendingPayment.failure_reason}</p>
          )}
          <button
            type="button"
            className="btn-secondary mt-3 h-9 px-3 text-xs"
            onClick={() => handleVerify(pendingPayment)}
            disabled={verifyingId === pendingPayment.payment_id}
          >
            {verifyingId === pendingPayment.payment_id ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <RefreshCw size={15} />
            )}
            {verifyingId === pendingPayment.payment_id ? "Checking..." : "Refresh payment status"}
          </button>
        </div>
      )}

      {canInitiate && (
        <div className="mt-5 rounded-xl border border-slate-200 p-4">
          <h3 className="font-semibold text-slate-900">
            {pendingPayment ? "Start a new payment attempt" : "Pay into escrow"}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Choose a payment provider. You will be redirected to complete the payment securely.
          </p>

          {gatewaysQuery.isLoading ? (
            <div className="mt-3">
              <LoadingState label="Loading payment providers..." />
            </div>
          ) : gatewaysQuery.isError ? (
            <div className="mt-3">
              <ErrorState
                message={getErrorMessage(gatewaysQuery.error, "Payment providers could not be loaded.")}
                onRetry={gatewaysQuery.refetch}
              />
            </div>
          ) : gateways.length === 0 ? (
            <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-3 text-sm text-slate-500">
              No payment providers are enabled on the server.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700">
                  {error}
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="payment-gateway" className="label">Payment provider</label>
                  <select
                    id="payment-gateway"
                    className="select"
                    value={gatewayCode}
                    onChange={(event) => handleGatewayChange(event.target.value)}
                    disabled={processing}
                  >
                    {gateways.map((gateway) => (
                      <option
                        key={gateway.code}
                        value={gateway.code}
                        disabled={!allConfiguredGatewayCodes.has(gateway.code)}
                      >
                        {gateway.name}{gateway.configured ? "" : " (not configured)"}
                      </option>
                    ))}
                  </select>
                  {selectedGateway && !selectedGateway.configured && (
                    <p className="mt-1.5 text-xs text-amber-700">
                      {selectedGateway.name} is listed but its credentials are not configured on the server.
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="payment-method" className="label">Payment method</label>
                  <select
                    id="payment-method"
                    className="select"
                    value={methodCode}
                    onChange={(event) => setMethodCode(event.target.value)}
                    disabled={processing || !selectedGateway}
                  >
                    {(selectedGateway?.methods || []).map((method) => (
                      <option key={method.code} value={method.code}>
                        {method.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={handlePay}
                disabled={!selectedGateway?.configured || !methodCode || processing}
              >
                {processing ? <Loader2 size={16} className="animate-spin" /> : <CreditCard size={16} />}
                {processing ? "Starting checkout..." : `Pay ${formatCurrency(agreedPrice)} with ${selectedGateway?.name || "provider"}`}
              </button>
            </div>
          )}
        </div>
      )}

      {isCareseeker && agreementStatus === "pending" && !completedPayment && !pendingPayment && (
        <p className="mt-5 rounded-xl bg-slate-50 px-3.5 py-3 text-sm text-slate-500">
          Escrow funding opens once the caretaker accepts the agreement.
        </p>
      )}

      {!isCareseeker && !isAdmin && !completedPayment && !pendingPayment && (
        <p className="mt-5 rounded-xl bg-slate-50 px-3.5 py-3 text-sm text-slate-500">
          {agreementStatus === "awaiting_payment"
            ? "Waiting for the careseeker to fund escrow. You can start work once funding is confirmed."
            : "No payment has been made yet. The careseeker will fund the escrow for this agreement."}
        </p>
      )}

      {payments.length > 0 && (
        <div className="mt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Payment attempts
          </h3>
          <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
            {payments.map((payment) => (
              <div
                key={payment.payment_id}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-800">
                    {payment.gateway} · {payment.payment_method} · {formatCurrency(payment.amount)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDateTime(payment.created_at)}
                    {payment.failure_reason ? ` · ${payment.failure_reason}` : ""}
                  </p>
                </div>
                <StatusBadge status={payment.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        open={Boolean(releaseTarget)}
        onClose={() => !releasing && setReleaseTarget(null)}
        title="Release this payment?"
        description="The escrow amount will be marked as released to the caretaker. This cannot be undone."
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setReleaseTarget(null)}
              disabled={releasing}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-success"
              onClick={handleRelease}
              disabled={releasing}
            >
              {releasing ? "Releasing..." : "Release payment"}
            </button>
          </>
        }
      />
    </section>
  );
}

export default AgreementPaymentSection;
