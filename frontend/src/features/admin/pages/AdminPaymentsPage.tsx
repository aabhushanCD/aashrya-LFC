import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Search,
  Undo2,
  Wallet,
} from "lucide-react";
import {
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
} from "@/shared/components/ui";
import { paymentService } from "@/features/payments/services/paymentService";
import { formatCurrency, formatDate, formatDateTime } from "@/shared/utils/format";
import { getErrorMessage } from "@/shared/utils/errors";
import type {
  AdminEscrowRow,
  AdminPaymentFilters,
  Payment,
} from "@/features/payments/types/payment";

interface PendingPaymentAction {
  type: "release" | "refund";
  row: AdminEscrowRow;
  payment: Payment;
}

function AdminPaymentsPage() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<AdminPaymentFilters>({});
  const [searchDraft, setSearchDraft] = useState("");
  const [actionTarget, setActionTarget] = useState<PendingPaymentAction | null>(null);
  const [processing, setProcessing] = useState(false);
  const [reason, setReason] = useState("");

  const overviewQuery = useQuery({
    queryKey: ["admin-payment-overview", filters],
    queryFn: () => paymentService.adminOverview(filters),
  });

  const updateFilter = (key: keyof AdminPaymentFilters, value: string) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFilters((previous) => ({ ...previous, search: searchDraft.trim() }));
  };

  const handleAction = async () => {
    if (!actionTarget) return;
    if (actionTarget.type === "refund" && reason.trim().length < 3) {
      toast.error("Give a short reason for the refund.");
      return;
    }

    setProcessing(true);
    try {
      if (actionTarget.type === "release") {
        await paymentService.release(actionTarget.payment.payment_id);
        toast.success("Payment released to the caretaker.");
      } else {
        await paymentService.refund(actionTarget.payment.payment_id, reason.trim());
        toast.success("Payment refunded.");
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-payment-overview"] }),
        queryClient.invalidateQueries({ queryKey: ["agreement-payments", actionTarget.row.agreement_id] }),
        queryClient.invalidateQueries({ queryKey: ["agreement", actionTarget.row.agreement_id] }),
        queryClient.invalidateQueries({ queryKey: ["agreements"] }),
        queryClient.invalidateQueries({ queryKey: ["notifications-unread-count"] }),
      ]);
      setActionTarget(null);
      setReason("");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update this payment."));
    } finally {
      setProcessing(false);
    }
  };

  if (overviewQuery.isLoading) {
    return <LoadingState label="Loading payments and escrow overview..." />;
  }
  if (overviewQuery.isError) {
    return (
      <ErrorState
        message={getErrorMessage(overviewQuery.error, "Payments and escrow could not be loaded.")}
        onRetry={overviewQuery.refetch}
      />
    );
  }

  const overview = overviewQuery.data;
  const summary = overview?.summary;
  const rows = overview?.escrows || [];
  const held = summary?.escrow_totals.held;
  const released = summary?.escrow_totals.released;
  const refunded = summary?.escrow_totals.refunded;
  const pendingEscrows = summary?.escrow_totals.pending;
  const failedPayments =
    (summary?.payment_status_counts.failed || 0) +
    (summary?.payment_status_counts.initiated || 0);
  const pendingPayments =
    (summary?.payment_status_counts.pending || 0) +
    (summary?.payment_status_counts.initiated || 0);

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Payments &amp; escrow"
        description="Monitor agreement funding, escrow balances, payment attempts, and settle escrow when needed."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Held in escrow"
          value={formatCurrency(held?.total || 0)}
          hint={`${held?.count ?? 0} funded agreement${held?.count === 1 ? "" : "s"}`}
          icon={Wallet}
          tone="blue"
        />
        <StatCard
          label="Released"
          value={formatCurrency(released?.total || 0)}
          hint={`${released?.count ?? 0} payout${released?.count === 1 ? "" : "s"}`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Refunded"
          value={formatCurrency(refunded?.total || 0)}
          hint={`${refunded?.count ?? 0} refund${refunded?.count === 1 ? "" : "s"}`}
          icon={Undo2}
          tone="rose"
        />
        <StatCard
          label="Awaiting funding"
          value={summary?.awaiting_funding_agreements ?? 0}
          hint={`${pendingEscrows?.count ?? 0} pending escrow${pendingEscrows?.count === 1 ? "" : "s"}`}
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Pending payments"
          value={pendingPayments}
          hint={`${failedPayments} pending / failed attempt${failedPayments === 1 ? "" : "s"}`}
          icon={ArrowRight}
          tone="violet"
        />
      </div>

      <form onSubmit={handleSearch} className="card my-6 grid gap-3 p-4 md:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
        <div className="relative">
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-10"
            placeholder="Search vacancy, careseeker, or caretaker"
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
            aria-label="Search escrow records"
          />
        </div>
        <select
          className="select"
          value={filters.escrow_status || ""}
          onChange={(event) => updateFilter("escrow_status", event.target.value)}
          aria-label="Filter by escrow status"
        >
          <option value="">All escrow statuses</option>
          <option value="pending">Awaiting funding</option>
          <option value="held">Held</option>
          <option value="released">Released</option>
          <option value="refunded">Refunded</option>
          <option value="disputed">Disputed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select
          className="select"
          value={filters.agreement_status || ""}
          onChange={(event) => updateFilter("agreement_status", event.target.value)}
          aria-label="Filter by agreement status"
        >
          <option value="">All agreement statuses</option>
          <option value="pending">Pending acceptance</option>
          <option value="awaiting_payment">Awaiting funding</option>
          <option value="active">Active</option>
          <option value="completion_requested">Completion requested</option>
          <option value="completed">Completed</option>
          <option value="terminated">Terminated</option>
        </select>
        <select
          className="select"
          value={filters.gateway || ""}
          onChange={(event) => updateFilter("gateway", event.target.value)}
          aria-label="Filter by payment gateway"
        >
          <option value="">All gateways</option>
          <option value="sandbox">Sandbox</option>
          <option value="khalti">Khalti</option>
          <option value="esewa">eSewa</option>
          <option value="stripe">Stripe</option>
        </select>
        <button type="submit" className="btn-primary">
          <Search size={16} /> Search
        </button>
      </form>

      {rows.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No escrow records match these filters"
          description="Escrow records appear once a caretaker accepts an agreement and it moves to awaiting payment."
        />
      ) : (
        <div className="space-y-4">
          {rows.map((row) => {
            const completedPayment = row.payments.find((payment) => payment.status === "completed");
            const canRelease =
              Boolean(completedPayment) &&
              row.escrow.escrow_status === "held" &&
              ["completed", "terminated"].includes(row.agreement_status);
            const canRefund =
              Boolean(completedPayment) &&
              ["held", "disputed"].includes(row.escrow.escrow_status);

            return (
              <article key={row.escrow.escrow_id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-slate-900">{row.vacancy_title}</h2>
                      <StatusBadge status={row.agreement_status} label={row.agreement_status_label} />
                      <StatusBadge status={row.escrow.escrow_status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Careseeker: {row.careseeker_name} · Caretaker: {row.caretaker_name}
                    </p>
                  </div>
                  <Link
                    to={`/agreements/${row.agreement_id}`}
                    className="btn-secondary h-9 px-3 text-xs"
                  >
                    View agreement <ArrowRight size={14} />
                  </Link>
                </div>

                <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Agreement price</p>
                    <p className="mt-1 font-semibold text-slate-800">{formatCurrency(row.escrow.total_amount)}</p>
                    <p className="mt-0.5 text-xs text-slate-500">Fee: {formatCurrency(row.escrow.platform_fee)}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Created</p>
                    <p className="mt-1 font-medium text-slate-800">{formatDate(row.agreement_created_at)}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Latest payment</p>
                    {row.latest_payment ? (
                      <>
                        <p className="mt-1 font-medium capitalize text-slate-800">
                          {row.latest_payment.gateway} · {row.latest_payment.payment_method.replace(/_/g, " ")}
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                          <StatusBadge status={row.latest_payment.status} />
                        </div>
                      </>
                    ) : (
                      <p className="mt-1 text-slate-500">No attempts yet</p>
                    )}
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Attempts</p>
                    <p className="mt-1 font-semibold text-slate-800">{row.payments.length}</p>
                  </div>
                </div>

                {(canRelease || canRefund) && completedPayment && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                    {canRelease && (
                      <button
                        type="button"
                        className="btn-success h-9 px-3 text-xs"
                        onClick={() =>
                          setActionTarget({
                            type: "release",
                            row,
                            payment: completedPayment,
                          })
                        }
                      >
                        <CheckCircle2 size={15} /> Release payment
                      </button>
                    )}
                    {canRefund && (
                      <button
                        type="button"
                        className="btn-secondary h-9 px-3 text-xs text-rose-600 hover:bg-rose-50"
                        onClick={() =>
                          setActionTarget({
                            type: "refund",
                            row,
                            payment: completedPayment,
                          })
                        }
                      >
                        <Undo2 size={15} /> Refund payment
                      </button>
                    )}
                  </div>
                )}

                {row.payments.length > 0 && (
                  <details className="mt-4">
                    <summary className="cursor-pointer text-sm font-semibold text-blue-600 hover:text-blue-700">
                      View payment attempts ({row.payments.length})
                    </summary>
                    <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {row.payments.map((payment) => (
                        <div key={payment.payment_id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 text-sm">
                          <div className="min-w-0">
                            <p className="font-medium text-slate-800">
                              {payment.gateway} · {payment.payment_method.replace(/_/g, " ")} · {formatCurrency(payment.amount)}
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
                  </details>
                )}
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(actionTarget)}
        onClose={() => !processing && setActionTarget(null)}
        title={
          actionTarget?.type === "release"
            ? "Release escrow payment?"
            : "Refund escrow payment?"
        }
        description={
          actionTarget?.type === "release"
            ? `Release ${formatCurrency(actionTarget?.payment.amount)} to ${actionTarget?.row.caretaker_name}? This cannot be undone.`
            : `Refund ${formatCurrency(actionTarget?.payment.amount || 0)} to ${actionTarget?.row.careseeker_name}? This cannot be undone.`
        }
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setActionTarget(null)}
              disabled={processing}
            >
              Cancel
            </button>
            <button
              type="button"
              className={actionTarget?.type === "release" ? "btn-success" : "btn-danger"}
              onClick={handleAction}
              disabled={processing}
            >
              {processing
                ? "Processing..."
                : actionTarget?.type === "release"
                  ? "Release payment"
                  : "Refund payment"}
            </button>
          </>
        }
      >
        {actionTarget?.type === "refund" && (
          <Field label="Reason for refund" htmlFor="admin-refund-reason" required>
            <textarea
              id="admin-refund-reason"
              rows={3}
              className="textarea"
              placeholder="Explain why this payment is being refunded..."
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </Field>
        )}
      </Modal>
    </div>
  );
}

export default AdminPaymentsPage;
